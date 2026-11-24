"""Generate a scoped, audited SQL transaction for the reviewed Posmivo area list.

Default output is a dry run; --apply requires an authorized actor UUID.
Database backup and execution are separate operator steps.
"""
import argparse
import json
from pathlib import Path
from uuid import UUID

parser = argparse.ArgumentParser()
parser.add_argument('--organization', required=True, type=UUID)
parser.add_argument('--actor', type=UUID)
parser.add_argument('--apply', action='store_true')
args = parser.parse_args()
if args.apply and not args.actor:
    parser.error('--apply requires --actor')
plan = json.loads((Path(__file__).parent / 'data/posmivo-ingredient-areas-2026-10-29.json').read_text())['ingredients']
assert len({row['name'] for row in plan}) == len(plan)
assert all(row['area'] in ('bar', 'kitchen') for row in plan)
def literal(value):
    return "'" + str(value).replace("'", "''") + "'"
values = ',\n'.join('('+','.join(literal(row[key]) for key in ('name','area','reason'))+')' for row in plan)
org = literal(args.organization)
print(f'''BEGIN;
SELECT pg_advisory_xact_lock(hashtextextended({org},0));
CREATE TEMP TABLE reviewed_areas (name text PRIMARY KEY,area text NOT NULL,reason text NOT NULL) ON COMMIT DROP;
INSERT INTO reviewed_areas VALUES {values};
DO $$ BEGIN
 IF EXISTS (SELECT p.name FROM reviewed_areas p LEFT JOIN ingredients i ON i.organization_id={org}::uuid AND i.name=p.name GROUP BY p.name HAVING count(i.id)<>1) THEN
  RAISE EXCEPTION 'Reviewed names do not uniquely match this organization';
 END IF;
 IF EXISTS (SELECT 1 FROM reviewed_areas p JOIN ingredients i ON i.name=p.name AND i.organization_id={org}::uuid WHERE i.preparation_area IN ('bar','kitchen') AND i.preparation_area<>p.area) THEN
  RAISE EXCEPTION 'Area changed since review; inspect before overwriting';
 END IF;
END $$;
CREATE TEMP TABLE area_changes ON COMMIT DROP AS SELECT i.id,i.name,i.preparation_area AS old_area,p.area,p.reason FROM ingredients i JOIN reviewed_areas p ON p.name=i.name WHERE i.organization_id={org}::uuid AND i.preparation_area<>p.area;
SELECT area,count(*) AS reviewed_count FROM reviewed_areas GROUP BY area ORDER BY area;
''')
if args.apply:
    actor = literal(args.actor)
    print(f'''DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM memberships m JOIN roles r ON r.id=m.role_id JOIN role_permissions rp ON rp.role_id=r.id JOIN users u ON u.id=m.user_id WHERE m.user_id={actor}::uuid AND m.organization_id={org}::uuid AND m.active AND u.active AND rp.permission_key='inventory.manage') THEN
  RAISE EXCEPTION 'Actor cannot manage this organization inventory';
 END IF;
END $$;
UPDATE ingredients i SET preparation_area=p.area,updated_at=now() FROM area_changes p WHERE i.id=p.id AND i.organization_id={org}::uuid;
INSERT INTO audit_logs (organization_id,actor_user_id,action,entity_type,entity_id,metadata)
 SELECT {org}::uuid,{actor}::uuid,'inventory.areas_reviewed','ingredient',id,jsonb_build_object('oldArea',old_area,'newArea',area,'reason',reason,'reviewedOn','2026-10-29','source','reviewed_ingredient_area_plan') FROM area_changes;
SELECT count(*) AS updated_count FROM area_changes;
COMMIT;''')
else:
    print('SELECT name,old_area,area,reason FROM area_changes ORDER BY name;\nROLLBACK;')
