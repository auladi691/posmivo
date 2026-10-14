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
