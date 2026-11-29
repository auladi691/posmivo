// HalmitPOS brand defaults (code namespace stays posmivo); business settings remain editable per organization.
export const posmivoBrand = {
  name: 'HalmitPOS',
  outletName: 'Outlet Utama',
  accentColor: '#9dbf3a',
  logoUrl: '/images/posmivo-logo.png',
  loginImage: '/images/login-coffee.webp?v=52zdoe8-kF0',
  address: '',
  mapsUrl: '',
} as const;

export function isHttpsImageUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function isImageDataUrl(value: string, maxBase64Length = 5_000_000) {
  if (!value.startsWith('data:image/') || !value.includes(';base64,')) {
    return false;
  }
  const parts = value.split(';base64,');
  if (parts.length !== 2) return false;
  const [header, base64] = parts;
  if (
    !header ||
    !base64 ||
    ![
      'data:image/png',
      'data:image/jpeg',
      'data:image/jpg',
      'data:image/webp',
    ].includes(header)
  ) {
    return false;
  }
  if (base64.length > maxBase64Length) return false;
  return /^[A-Za-z0-9+/=\r\n]+$/.test(base64);
}

export function isBrandLogoUrl(value: string) {
  if (
    value === posmivoBrand.logoUrl ||
    /^\/images\/[a-z0-9._-]+-logo\.png$/.test(value)
  ) {
    return true;
  }
  if (isImageDataUrl(value, 2_000_000)) return true;
  return isHttpsImageUrl(value);
}

export function isQrisImageUrl(value: string) {
  if (value === '' || value === '/images/qris.png') return true;
  if (isImageDataUrl(value, 5_000_000)) return true;
  return isHttpsImageUrl(value);
}

export function isProductImageUrl(value: string) {
  if (value === '') return true;
  // Bundled catalog photos are stored as site-relative paths.
  if (/^\/images\/(products|menu-book)\/[A-Za-z0-9._-]+\.(webp|png|jpe?g)$/.test(value))
    return true;
  if (isImageDataUrl(value, 2_000_000)) return true;
  return isHttpsImageUrl(value);
}
