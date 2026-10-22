// Halmit assets supplied by the owner; business settings remain editable.
export const halmitBrand = {
  name: 'Halmit Coffee & Resto',
  outletName: 'Halmit Signature Cibadak',
  accentColor: '#294b38',
  logoUrl: '/images/halmit-logo.png',
  loginImage: '/images/login-coffee.webp',
  address:
    'Jl. Perintis Kemerdekaan, Cibadak, Kec. Cibadak, Kabupaten Sukabumi, Jawa Barat 43351',
  mapsUrl: 'https://share.google/2R2ssGG001D4lqy0Z',
} as const;

export function isBrandLogoUrl(value: string) {
  if (value === halmitBrand.logoUrl) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function isQrisImageUrl(value: string) {
  if (value === '' || value === '/images/qris.png') return true;
  if (value.startsWith('data:image/') && value.includes(';base64,')) {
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
    if (base64.length > 5_000_000) return false;
    return /^[A-Za-z0-9+/=\r\n]+$/.test(base64);
  }
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}
