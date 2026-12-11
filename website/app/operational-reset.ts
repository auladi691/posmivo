type StorageAccess = Pick<
  Storage,
  'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'
>;

/** Clear pre-reset orders once, while retaining terminal and printer settings. */
export function applyOperationalReset(
  context: {
    operationalResetAt?: unknown;
    organization?: { id?: string };
    outlets?: { id: string }[];
  },
  local: StorageAccess,
  session: StorageAccess,
) {
  const revision = context.operationalResetAt;
  const organizationId = context.organization?.id;
  if (
    !organizationId ||
    typeof revision !== 'string' ||
    !Number.isFinite(Date.parse(revision))
  )
    return false;
  const marker = `posmivo:operational-reset:${organizationId}`;
  if (local.getItem(marker) === revision) return false;
  const outlets = context.outlets?.map((outlet) => outlet.id) ?? [];
  if (!outlets.length) return false;
  const prefixes = [
    'pos-cart-',
    'pos-draft-',
    'pos-pending-',
    'pos-offline-open-orders-',
  ];
  for (const storage of [local, session]) {
    for (let i = storage.length - 1; i >= 0; i--) {
      const key = storage.key(i);
      if (
        key &&
        (key.startsWith('posmivo:data:v1:') ||
          (prefixes.some((prefix) => key.startsWith(prefix)) &&
            outlets.some((id) => key.endsWith(`-${id}`))))
      ) {
        storage.removeItem(key);
      }
    }
  }
  local.setItem(marker, revision);
  return true;
}
