export const halmitBrand = {
  name: 'Halmit Coffee & Resto',
  outletName: 'Halmit Signature Cibadak',
  accentColor: '#2c72f7',
  logoUrl: '/images/halmit-logo.png',
  loginImage: '/images/login-coffee.webp?v=52zdoe8-kF0',
  address:
    'Jl. Perintis Kemerdekaan, Cibadak, Kec. Cibadak, Kabupaten Sukabumi, Jawa Barat 43351',
  mapsUrl: 'https://share.google/2R2ssGG001D4lqy0Z',
} as const;

// posmivo brand defaults; business settings remain editable per organization.
export const posmivoBrand = {
  name: 'posmivo',
  outletName: 'Outlet Utama',
  accentColor: '#fa5f05',
  logoUrl: '/images/posmivo-logo.png',
  loginImage: '/images/login-coffee.webp?v=52zdoe8-kF0',
  address: '',
  mapsUrl: '',
} as const;

function isHttpsImageUrl(value: string) {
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
  if (isImageDataUrl(value, 2_000_000)) return true;
  return isHttpsImageUrl(value);
}
