# Forms browser QA — 2026-12-12

## Follow-up: four remaining checks — PASS

Same Neo tab 288, local standalone :3248 and fixture :4218. No external payment or printer used.

- **Native upload:** Neo upload on visible `Unggah` control selected `/tmp/forms-local-qa.png` (`uploaded: 1`); control changed to `Ganti` with `Hapus berkas`. Browser file selection verified, not OS dialog appearance.
- **Phone scroll:** at 390×844, scrolled `Kirim laporan` into view; top/bottom 714.5/760.5 CSS px, center hit-test matched button. Click produced disabled `Menyimpan…`, then success.
- **Ticket persistence:** ticket `00ad4296-f395-48e7-844f-ac3a78aa852b` created. After full page navigation back to app root and reopening Bantuan, list contained `QA fixture 288 scroll upload Terkirim`.
- **Cash checkout:** opened local shift with Rp 0, added one Kopi Susu, chose `Bawa pulang`, `Tunai`, Rp 18.000. Registered fixture device `QA fixture browser 288` when prompted. Checkout showed `Pembayaran tercatat. Kembalian Rp 0.` and reset cart to 0 items. No receipt print requested. Local shift left open.

## First standalone pass (historical gaps closed above)

Existing POS tab 288, Neo session `0b2667ce`, `http://forms-test.localhost:3248/`, synthetic owner and fixture `:4218`. No production actions.

- **PASS — login recovery:** empty form opened `Isian belum lengkap`; dismissed, entered fixture identifier and incorrect password, pressed Enter. Submit disabled as `Sedang masuk…`, then re-enabled with alert `Nomor HP, email, atau kata sandi salah.` Identifier retained. Corrected only password and pressed Enter: owner session opened, Kasir available.
- **PASS — responsive login and support dialog:** at 390×844, 820×1180 and 1440×900 document width exactly matched viewport. Login form widths 350, 396.8 and 374 CSS px. Support draft title and visible textarea focus survived resizing. Phone screenshot does not show submit above fold; scroll-to-submit not verified.
- **PASS — support controls:** Tab moved from title to description textarea. Selecting synthetic `qa.txt` via file-input change produced alert; replacing with generated PNG removed alert and exposed `Ganti` and `Hapus berkas`. Native picker and server-side ticket creation not verified.
- **PASS — Kasir catalog input:** search `Teh` reduced three fixture menu cards to `Teh Tarik`. Empty order had disabled `Proses pesanan`. Payment form and completed order not verified.

Neo screenshot IDs, ordered phone / tablet / desktop (temporary, also inline in session):

- Login: `00fe4e01-a425-455f-bd9a-c613e7b4ebaf`, `7fe9bffc-d614-412a-9c0c-3f52d5f1a752`, `302016f7-f238-470b-b154-978bf089d195`.
- Support: `58bae729-6163-4527-9587-fc3430b560c4`, `4bc353a9-d0c1-4a8d-b64e-01c39a42810a`, `12c5f731-ff88-4dba-bf0d-c0f8daac5801`.

## Historical baseline

Baseline only. BrowserOS Neo session `a895d9c9`, existing agent tab 281 in group `EB2861E9BED517C2AD9F8A42F5AB6F9A`. Local preview `http://forms-qa.localhost:3226/`; fixture `127.0.0.1:4218` already listening (PID 70593), not restarted. No credentials submitted.

Desktop captures (1438 × 679; Neo output IDs, temporary):

- Splash: `b8365921-551f-47b2-81a8-5a74eac7a12a`.
- Login after dismissing onboarding with **Lewati**: `4138d217-f2f6-4551-8c62-e077bc019510`. Both labeled fields, password visibility control, Masuk, Daftar Free and Lupa kata sandi? visible without scrolling.

NOT TESTED: source-to-preview sync, changed forms at phone/tablet/desktop sizes, keyboard focus and submission, client/server login failure and recovery, Kasir, store admin.

## Final pass attempt — BLOCKED

Copied 15 runtime files from `apps/web` to `/private/tmp/posmivo-states.DIqGR5/repo/apps/web`, including shared controls, styles, login, payment, settings and support. All 15 copies compared byte-for-byte equal immediately after sync. Same Neo tab 281: navigation to the preview and subsequent accessibility snapshot each timed out after 60 seconds. Independent loopback GET `/` on port 3226 returned no HTTP response in 5 seconds (curl exit 28). Preview log: `/private/tmp/posmivo-states.DIqGR5/compact-dev.log`; last observed message was Fast Refresh requiring a full reload. No fixture restart. No post-sync captures or login submissions; no pass/fail inference for forms.

## Standalone retry

Standalone build completed from synced source in writable copy. GET `http://127.0.0.1:3248/` returned HTTP 200. API target: `http://127.0.0.1:4218`; fixture not restarted. Build/server logs: `/tmp/forms-standalone-build.log`, `/tmp/forms-standalone-server.log`. BrowserOS Neo returned `Unknown page 281`; tab listing showed neither 281 nor any page in required group. No new tab opened. Post-sync browser checks remain NOT TESTED; HTTP 200 does not establish form rendering.
