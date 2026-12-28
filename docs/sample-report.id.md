# Report uji performa: smoke QuickPizza dan load endpoint quotes publik

| Isian | Nilai |
| --- | --- |
| Tanggal dan jam | 2026-12-28 14.00 sampai 14.01 WIB |
| Penulis | Idris Ardi |
| Tool | k6 v2.4.0 |
| Target | https://quickpizza.grafana.com |
| Build atau versi | data tidak tersedia (demo publik bersama) |
| Lokasi | Jakarta |

## 1. Tujuan dan threshold

Memastikan alur utama API bekerja dari awal sampai akhir, dan melihat perilaku endpoint quotes publik dengan 5 virtual user. Threshold ditetapkan sebelum run.

| Metrik | Threshold | Kenapa batas ini |
| --- | --- | --- |
| `http_req_failed` | smoke `rate==0`, load `rate<0.01` | Smoke tidak boleh ada request gagal; load mengizinkan 1% untuk noise internet |
| `http_req_duration` | load `p(95)<1500` | 95% request harus menjawab di bawah 1,5 detik dari Jakarta ke host demo publik |
| `checks` | smoke `rate==1`, load `rate>0.99` | Semua check smoke harus lulus; lebih dari 99% check load harus lulus |

## 2. Cakupan dan desain uji

- Jenis uji: smoke dan load.
- Cakupan: `GET /healthz`, `GET /api/quotes`, `POST /api/users/token/login`, `POST /api/pizza` dengan dan tanpa token, `POST /api/ratings`.
- Di luar cakupan: UI browser, endpoint lain, database, CPU dan memori server.
- Bentuk beban: 0 ke 5 VU dalam 10 detik, tahan 5 VU selama 20 detik, turun ke 0 dalam 5 detik (total 35 detik).
- Think time: 1 detik per iterasi di uji load.
- Data uji: akun demo publik yang dipublikasikan Grafana (`default`).

## 3. Hasil

| Metrik | Threshold | Angka nyata | Putusan |
| --- | --- | --- | --- |
| `checks` (smoke) | `rate==1` | 12/12 lulus (100%) | PASS |
| `http_req_failed` (smoke) | `rate==0` | 0,00% gagal | PASS |
| `http_req_duration` (smoke) | - | avg 278,60 ms, med 271,88 ms, p95 317,23 ms, max 330,30 ms | - |
| `checks` (load) | `rate>0.99` | 108/108 lulus (100%) | PASS |
| `http_req_failed` (load) | `rate<0.01` | 0,00% gagal | PASS |
| `http_req_duration` (load) | `p(95)<1500` | avg 273,64 ms, med 264,82 ms, p95 317,81 ms, max 432,83 ms | PASS |
| Request terkirim (load) | - | 108 request, 3,04 per detik | - |
| Puncak virtual user (load) | - | 5 | - |

Catatan: run smoke mengirim 6 request karena satu langkah adalah 401 tanpa token yang memang diharapkan. 401 itu didaftarkan sebagai status yang diharapkan dan tidak dihitung sebagai request gagal.

## 4. Pembacaan

Kedua skenario lulus semua threshold. p95 load 317,81 ms terhadap batas 1500 ms, sekitar seperlima batas, dan tidak ada request gagal dari 108. Max 432,83 ms, lebih tinggi dari p95 tetapi masih di bawah setengah detik, jadi tidak ada satu request yang menonjol buruk. Durasi smoke hanya berasal dari 6 request, jadi p95-nya dekat dengan max dan bukan hasil performa. Sampel load 108 request cukup untuk menunjukkan endpoint menjawab bersih di 5 VU, belum cukup untuk membuktikan perilaku di beban lebih tinggi.

## 5. Temuan dan risiko

- FACT: 12 check smoke dan 108 check load lulus semua, 0% request gagal di kedua run.
- OBSERVATION: p95 load 317,81 ms jauh di bawah threshold, dengan max 432,83 ms.
- Risiko: target adalah demo publik bersama, jadi latensi berubah mengikuti kondisi internet dan uji pengguna lain.
- Celah: hanya `GET /api/quotes` yang diuji di bawah beban; login, pizza, dan rating hanya dicek sekali di smoke.

## 6. Rekomendasi

Siap dengan catatan, untuk keperluan repo ini (latihan dan bukti portofolio).

Alasan: semua threshold lulus dan p95 terukur jauh di bawah batas. Hasil ini menunjukkan endpoint demo melayani 5 VU dengan bersih pada run ini.

Risiko tersisa: run ini belum mencakup endpoint bertoken di bawah beban, alur browser, atau sisi server. Jangan sajikan sebagai hasil kapasitas produksi.

## 7. Bukti

- Skrip: `tests/smoke.js` dan `tests/load-quotes.js`
- Run CI: https://github.com/ardituran/k6-quickpizza-performance/actions/workflows/k6.yml
- Artefak ringkasan: `smoke-summary`, `load-summary` di tiap run CI
- JSON ringkasan mentah: dihasilkan oleh `--summary-export`, misal `summary/load.json`
