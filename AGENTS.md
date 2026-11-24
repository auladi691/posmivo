# Posmivo POS — aturan tetap pengerjaan

Preferensi pemilik, 14 November 2026: foundation dan skill UI/UX yang relevan wajib diterapkan pada setiap pekerjaan UI/UX, bukan hanya ketika disebut ulang. Baca aturan ini pada awal sesi. Keberadaan skill bukan bukti bahwa pemeriksaannya sudah dilakukan.

## Foundation dan skill wajib

- Baca `docs/design-system.md`, `docs/design-direction.md`, checkpoint terbaru, serta enam referensi utama di `docs/references/posmivo-primary-ui/`. Ikuti instruksi visual terbaru pemilik jika catatan lama bertentangan. Jangan menggunakan eBay Evo.
- Apple HIG melalui `.agents/skills/apple-design/SKILL.md`: terapkan prinsip keterbacaan, aksesibilitas, adaptivitas, dan interaksi; jangan memaksakan konvensi aplikasi native Apple ke web/Android.
- Astryx adalah acuan sistem desain pada implementasi saat ini; jangan mengklaim paketnya digunakan jika tidak terpasang. Gunakan token/komponen Posmivo yang ada. Lucide untuk ikon, Recharts untuk grafik yang ada, Motion hanya bila perlu dan menghormati reduced motion.
- Untuk audit menyeluruh gunakan `.agents/skills/better-interface/SKILL.md` dan selalu baca keenam pemilik bidang: `better-accessibility`, `better-layout`, `better-writing`, `better-typography`, `better-colors`, `better-ui` di `.agents/skills/`. Satukan temuan berdasarkan akar masalah dengan bukti file/baris dan hasil runtime.
- Untuk implementasi UI, terapkan pemeriksaan keenam bidang tersebut pada komponen yang disentuh beserta pemakainya. Gunakan `build-design` ketika merekonstruksi referensi. Skill khusus `interface-review`, `state-machine`, `variant`, `break`, `afk`, dan lainnya mengikuti lingkup serta syarat pemanggilannya; jangan memaksakan pekerjaan atau perubahan perilaku yang tidak diminta.
- Anti Slop wajib selama pengerjaan (`during`, preferensi tetap proyek). Baca core `/Users/definiteuxd/.codex/skills/antislop/SKILL.md` dan skill UI/human/layoutmobile; gunakan copywriting saat menulis teks. Preferensi ini berlaku untuk proyek Posmivo, tidak mengubah preferensi global pengguna. Filter kualitas tidak menggantikan desain pemilik.

## Prioritas perangkat dan bukti

Tablet dan smartphone adalah prioritas operasional; desktop tetap wajib diperiksa. Minimum matriks UI: ponsel 360/390px dan stress 320px, tablet portrait 768×1024 atau 834×1194, tablet landscape 1024×768 atau 1194×834, desktop 1440×900. Periksa 200% zoom/text resize, keyboard/fokus, target sentuh, overflow internal vs halaman, safe area, dialog/dropdown, teks panjang dan state yang sudah ada. Tandai ukuran/state yang belum diperiksa secara jujur.

Ukur kontras dari foreground/background aktual. Bedakan minimum WCAG AA target 24px beserta pengecualian dari sasaran kenyamanan sentuh Posmivo 44px. Jangan menganggap semua kontrol kecil otomatis melanggar AA. Bedakan temuan terverifikasi, rekomendasi, dan hal belum diuji; jangan menyatakan PASS hanya karena build lulus.

Browser: gunakan skill BrowserOS neo jika tersedia, tab audit milik sendiri, dan pertahankan tab/draft pengguna. Jangan membuat transaksi, menyimpan setting, menutup shift, atau mencetak fisik hanya untuk audit. Minta pengguna login jika sesi audit belum terautentikasi; jangan mengambil PIN/password dari database.

## Batas pekerjaan

- Audit tidak memberikan izin otomatis memperbaiki UI. Laporkan temuan dan tunggu instruksi implementasi; aturan tetap skill ini juga tidak memberikan izin otomatis mengubah fitur.
- Pertahankan API/database/auth/routing/state, kalkulasi, workflow, bridge Android dan sistem printer kecuali pengguna secara eksplisit menyetujui perubahan terkait. Laporkan perubahan di luar presentation layer sebagai scope tersendiri.
- Semua perubahan lokal. Tanpa izin eksplisit, jangan git add/commit/push, membuat PR, merge, deploy, atau mengubah remote. Pertahankan seluruh pekerjaan lokal; jangan reset/clean/stash/checkout untuk audit.
- Setelah perubahan yang disetujui: jalankan pemeriksaan relevan TypeScript/lint/test/build dan browser. Catat tes yang skipped, batas cakupan, serta hasil gagal; jangan mengubah tes sekadar agar lulus.
- Jangan memasang dependency atau membuat aset baru yang belum diizinkan. Jangan memasukkan credential/data operasional ke laporan. Baca juga instruksi Next.js di `apps/web/AGENTS.md` sebelum perubahan kode.
