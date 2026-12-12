# Frontend Posmivo (mobile & tablet)

- Shell: `apps/web/app/page.tsx` (tab = entri `nav`). Tab baru: `features` (Semua fitur) dan `profile` (Profil toko), izin kosong, disembunyikan dari pelayan kecuali Profil/Bantuan dan tidak pernah mengisi dock.
- Komponen: `apps/web/app/all-features.tsx` (`AllFeatures`, `UpgradePrompt`, `HomeCoachMarks`, `StoreProfile`, `FeatureIcon`) + `all-features.module.css`.
- Daftar fitur: `useFeatureGroups()` di `page.tsx` — izin peran menyaring, paket hanya mengunci.
- Token tier: `--tier-pro-*`, `--tier-free-*` di `tokens.css` (Light, Dark, System-dark).
- Android: `apps/pos` adalah shell Expo + WebView yang memuat web app; UI mobile/tablet = web responsif.
- Tes: `app/all-features.test.tsx` (fitur terkunci, coach mark per pengguna).
