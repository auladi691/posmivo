# Bukti UAT tablet

Laporan dan batas kelulusan: [audit 28 Oktober 2026](../UAT_TABLET_AUDIT_2026-10-28.md).

Bukti berasal dari APK v0.2.1 pada emulator Android 35. Folder mengikuti tanggal awal audit. Screenshot WebP mempertahankan resolusi asli; XML berasal dari accessibility tree dan bukan pengganti penilaian clipping visual. Angka PIN, token dan password tidak disimpan.

| Bukti utama                   | Berkas                                                                                                                             |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Login dan brand               | [Login](103-login-switch.webp)                                                                                                     |
| Dashboard                     | [Ringkasan Pemilik](06-owner-login-result.webp)                                                                                    |
| Notifikasi terpotong          | [Pemilik](16-owner-notifications.webp)                                                                                             |
| Notifikasi lintas peran       | [Staf menerima order](45-staff-uat-notification.webp), [Pelayan menerima status siap](119-sound-before.webp)                       |
| Shift                         | [Form penutupan tanpa menutup](09-close-shift-form.webp), [rekonsiliasi tergulir](24-reconciliation-scrolled.webp)                 |
| Laporan                       | [Mingguan](11-reports-week.webp)                                                                                                   |
| Pilih meja                    | [Picker](34-table-picker.webp)                                                                                                     |
| Jumlah item salah format      | [Tagihan aktif](48-cashier-active-tabs.webp)                                                                                       |
| Pembayaran                    | [Ringkasan berulang](49-split-checkout-top.webp), [CTA terpotong](57-current.webp)                                                 |
| Split item/EDC/campuran       | [Tunai sebagian](60-payment-settled.webp), [EDC sebagian](70-edc-partial-result.webp), [nilai campuran](76-mixed-values.webp)      |
| Struk/tiket                   | [Pembayaran meja](83-receipt-payments.webp), [tiket tanpa harga](84-staff-ticket.webp)                                             |
| Keranjang panjang             | [Delapan item](87-long-cart-top.webp), [scroll](88-long-cart-scrolled.webp), [bagian akhir](97-cart-last-items.webp)               |
| Pemulihan draft               | [Sebelum recreation](98-cart-minus.webp), [sesudah](100-font-scale-settled.webp)                                                   |
| Tablet lebih sempit           | [Pesanan](115-tablet-1024-settled.webp), [keranjang](117-small-cart.webp)                                                          |
| Takeaway + diskon + bagi rata | [Quote](132-takeaway-quote.webp), [setengah dibayar](134-takeaway-half-paid.webp), [struk akhir](139-takeaway-receipt-totals.webp) |
| Toggle suara                  | [Aktif secara visual](137-sound-toggled.webp); bunyi/background belum dinyatakan lulus                                             |
| PostgreSQL uji                | [30 tes, 0 gagal](integration-results.xml)                                                                                         |

Screenshot dan XML mentah tambahan dipindahkan ke arsip lokal di
`/Users/definiteuxd/.codex/artifacts/posmivo-uat-2026-10-28/raw/` agar repository tidak memuat puluhan megabyte hasil sementara. Arsip tersebut juga berisi percobaan yang belum settle; hanya bukti yang dinilai dalam laporan yang menjadi dasar kesimpulan.

Tidak ada printer fisik tersambung. Job cetak berstatus antre tidak membuktikan kertas sudah dicetak. Transaksi diberi label UAT dan dijelaskan pada laporan; jangan digunakan sebagai omzet operasional.
