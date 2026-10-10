import { createDatabase } from '@pos/database';

try {
  process.loadEnvFile(new URL('../../../.env', import.meta.url));
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

const databaseUrl = process.env.DATABASE_URL;
const sourceUrl = process.env.GOFOOD_URL;
const organizationId = process.env.TARGET_ORGANIZATION_ID;
if (!databaseUrl || !sourceUrl || !organizationId)
  throw new Error(
    'DATABASE_URL, GOFOOD_URL, and TARGET_ORGANIZATION_ID are required.',
  );

const url = new URL(sourceUrl);
if (url.protocol !== 'https:' || url.hostname !== 'gofood.co.id')
  throw new Error('GOFOOD_URL must be an official https://gofood.co.id page.');

const response = await fetch(url, {
  headers: { 'user-agent': 'CoffeePOS local catalog importer/1.0' },
});
if (!response.ok)
  throw new Error('GoFood returned HTTP ' + response.status + '.');
const html = await response.text();
const match = html.match(
  /<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/s,
);
if (!match?.[1]) throw new Error('Structured GoFood catalog was not found.');

type GoFoodItem = {
  uid: string;
  displayName: string;
  status: number;
  imageUrl?: string;
  price: { units: number };
};
type GoFoodSection = {
  type: number;
  displayName: string;
  items?: GoFoodItem[];
};
const nextData = JSON.parse(match[1]);
const outlet = nextData.props?.pageProps?.outlet;
const sections = (outlet?.catalog?.sections ?? []) as GoFoodSection[];
const catalogSections = sections.filter(
  (section) =>
    section.type === 1 && section.displayName && section.items?.length,
);
if (!outlet?.core?.displayName || !catalogSections.length)
  throw new Error('GoFood outlet has no importable catalog.');

const database = createDatabase(databaseUrl);
try {
  await database.client.begin(async (sql) => {
    const organizations = await sql.unsafe(
      'select id,name from organizations where id=$1',
      [organizationId],
    );
    const organization = organizations[0];
    if (!organization)
      throw new Error('Target organization was not found in DATABASE_URL.');

    let categoryCount = 0;
    let productCount = 0;
    let photoCount = 0;
    for (const [sortOrder, section] of catalogSections.entries()) {
      const existingCategories = await sql.unsafe(
        'select id from categories where organization_id=$1 and lower(name)=lower($2) order by created_at limit 1',
        [organizationId, section.displayName],
      );
      let category = existingCategories[0];
      if (!category) {
        const created = await sql.unsafe(
          'insert into categories (organization_id,name,sort_order) values ($1,$2,$3) returning id',
          [organizationId, section.displayName, sortOrder],
        );
        category = created[0];
      } else {
        await sql.unsafe(
          'update categories set sort_order=$1,active=true,updated_at=now() where id=$2',
          [sortOrder, category.id],
        );
      }
      if (!category) throw new Error('Failed to create catalog category.');
      categoryCount += 1;

      for (const item of section.items ?? []) {
        const sku =
          'GF-' + item.uid.replaceAll('-', '').slice(0, 12).toUpperCase();
        const imageUrl = item.imageUrl
          ? item.imageUrl + '?auto=format&fit=crop&w=600&h=450'
          : '';
        await sql.unsafe(
          'insert into products (organization_id,category_id,sku,name,image_url,price,active) values ($1,$2,$3,$4,$5,$6,$7) on conflict (organization_id,sku) do update set category_id=excluded.category_id,name=excluded.name,image_url=excluded.image_url,price=excluded.price,active=excluded.active,updated_at=now()',
          [
            organizationId,
            category.id,
            sku,
            item.displayName,
            imageUrl,
            item.price.units,
            item.status === 1,
          ],
        );
        productCount += 1;
        if (imageUrl) photoCount += 1;
      }
    }

    const owners = await sql.unsafe(
      "select m.user_id from memberships m join roles r on r.id=m.role_id where m.organization_id=$1 and r.key='owner' and m.active order by m.created_at limit 1",
      [organizationId],
    );
    const outlets = await sql.unsafe(
      'select id from outlets where organization_id=$1 and active order by created_at limit 1',
      [organizationId],
    );
    await sql.unsafe(
      "insert into audit_logs (organization_id,outlet_id,actor_user_id,action,entity_type,entity_id,metadata) values ($1,$2,$3,'catalog.gofood_imported','organization',$1::uuid::text,$4::jsonb)",
      [
        organizationId,
        outlets[0]?.id ?? null,
        owners[0]?.user_id ?? null,
        JSON.stringify({
          source: sourceUrl,
          sourceOutlet: outlet.core.displayName,
          categories: categoryCount,
          products: productCount,
          photos: photoCount,
        }),
      ],
    );

    console.log(
      JSON.stringify({
        organization: organization.name,
        sourceOutlet: outlet.core.displayName,
        categories: categoryCount,
        products: productCount,
        photos: photoCount,
        withoutPhotos: productCount - photoCount,
      }),
    );
  });
} finally {
  await database.close();
}
