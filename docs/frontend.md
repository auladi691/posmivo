# Frontend Posmivo (mobile & tablet)

- Shell: `apps/web/app/page.tsx`; aturan tujuan di `workspace-navigation.ts`. Lihat [kontrak navigasi](../design-system/navigation.md).
- `AllFeatures` merender isi bottom sheet Semua menu di ponsel dan halaman Kelola toko. Menu Akun membuka profil inline di ponsel; `AccountControl` tetap memakai dialog di tablet dan desktop.
- Token tier: `--tier-pro-*`, `--tier-free-*` di `tokens.css` (hanya Light).
- Android: `apps/pos` adalah shell Expo + WebView yang memuat web app; UI mobile/tablet = web responsif.
- Tes: `app/all-features.test.tsx` (fitur terkunci, coach mark per pengguna).
