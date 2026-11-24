// Receipt snapshots reuse the same logos/photos many times. Store each data
// URL once so a long shift does not fill SQLite with duplicate image bytes.
const assetFields = new Set([
  'image_url',
  'imageUrl',
  'logoUrl',
  'qrisImageUrl',
]);
export function encodeOfflineDocument(value: unknown) {
  const assets: string[] = [],
    indexes = new Map<string, number>();
  const payload = JSON.stringify(value, (key, item) => {
    if (
      assetFields.has(key) &&
      typeof item === 'string' &&
      item.startsWith('data:image/')
    ) {
      let index = indexes.get(item);
      if (index === undefined) {
        index = assets.length;
        assets.push(item);
        indexes.set(item, index);
      }
      return `posmivo:asset:${index}`;
    }
    return item;
  });
  return `{"codec":1,"assets":${JSON.stringify(assets)},"data":${payload}}`;
}
export function decodeOfflineDocument<T>(raw: string): T {
  const document = JSON.parse(raw);
  if (document.codec !== 1) return document as T;
  if (!Array.isArray(document.assets))
    throw Error(
      'Daftar aset offline tidak dapat dibaca. Jangan hapus data tablet.',
    );
  const restore = (value: any): any => {
    if (!value || typeof value !== 'object') return value;
    for (const key of Object.keys(value)) {
      const item = value[key];
      if (
        assetFields.has(key) &&
        typeof item === 'string' &&
        /^posmivo:asset:\d+$/.test(item)
      ) {
        const image = document.assets[Number(item.split(':').at(-1))];
        if (typeof image !== 'string' || !image.startsWith('data:image/'))
          throw Error('Aset offline tidak lengkap. Jangan hapus data tablet.');
        value[key] = image;
      } else restore(item);
    }
    return value;
  };
  return restore(document.data) as T;
}
