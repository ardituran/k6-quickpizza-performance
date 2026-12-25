# Performance Testing dan k6: Panduan Pemula

Panduan ini untuk pembaca yang baru mengenal performance testing (uji performa). Isinya menjelaskan idenya, jenis-jenis uji yang umum, apa itu k6, dan gambaran pekerjaan ini di proyek nyata. Tidak perlu latar belakang khusus untuk membaca.

English version: [docs/performance-testing-guide.md](performance-testing-guide.md).

## Apa itu performance testing?

Fungsional test bertanya satu hal: apakah fiturnya berjalan? Performance test bertanya hal lain: apakah fitur itu tetap berjalan baik saat banyak orang memakainya bersamaan?

Tiga pertanyaan nyata yang bisa dijawab performance testing:

- Seberapa cepat halaman login merespons kalau 200 pengguna membukanya bersamaan?
- Pada volume trafik berapa checkout mulai mengembalikan error?
- Apakah aplikasi tetap sehat setelah berjalan 8 jam, atau pemakaian memori terus naik?

Kecepatan diukur dalam waktu respons, biasanya dilaporkan sebagai persentil seperti p95. Keandalan diukur dalam persentase error. Dua angka itu bersama-sama menunjukkan apakah sistem sanggup menahan trafik nyata.

## Jenis performance test yang utama

| Jenis | Pertanyaan yang dijawab | Bentuknya |
| --- | --- | --- |
| Smoke | Apakah skripnya jalan sama sekali pada beban sangat kecil? | 1 VU, satu kali jalan singkat |
| Load | Apakah aplikasi memenuhi target pada trafik yang diharapkan? | Naik ke puncak normal, ditahan, lalu turun |
| Stress | Di mana aplikasi mulai rusak? | Dorong lewat puncak normal sampai muncul error atau timeout |
| Soak | Apakah aplikasi menurun kualitasnya seiring waktu? | Trafik normal ditahan berjam-jam |

Repo ini punya dua skenario: `tests/smoke.js` untuk smoke dan `tests/load-quotes.js` untuk load.

## Apa itu k6?

k6 adalah alat uji beban sumber terbuka (open source) buatan Grafana. Anda menulis gambaran trafiknya dalam berkas JavaScript, lalu k6 menjalankannya dari command line atau CI dan mencetak ringkasan hasil.

k6 mengirim request HTTP langsung, tanpa membuka browser sungguhan. Karena itu k6 cukup ringan untuk mensimulasikan banyak pengguna dari satu mesin. k6 melengkapi otomasi browser (seperti Playwright), bukan menggantikannya: alat browser memeriksa apa yang tampil di layar, k6 memeriksa bagaimana server berperilaku di bawah beban.

Lima istilah yang perlu diketahui:

- **VU (virtual user)**: satu pekerja terprogram yang mengulang skenario Anda. 5 VU berarti 5 putaran berjalan bersamaan.
- **Iterasi**: satu putaran lengkap skrip oleh satu VU.
- **Scenario**: pengaturan jumlah VU dan waktunya, misalnya naik dari 0 ke 5 VU dalam 15 detik.
- **Check**: asersi kecil, misalnya "status 200". k6 melaporkan berapa check yang lulus.
- **Threshold**: aturan lulus atau gagal, misalnya "p95 di bawah 1500 ms". Kalau threshold gagal, k6 keluar dengan kode non-nol, dan itulah yang membuat CI bisa menggagalkan build.

## Contoh kasus nyata

Pola di bawah ini umum terjadi di industri dan ditulis tanpa data dari perusahaan mana pun.

1. **Login melambat saat jam sibuk pagi.** Satu pengguna tester mendapat respons 300 ms, jadi semua terlihat baik. Di bawah beban, query database di belakang login mulai mengantre, dan p95 naik sampai beberapa detik padahal persentase error masih nol. Load test dengan tahap naik bisa menangkap ini sebelum pengguna mengeluh.
2. **Trafik promo memicu error.** Kampanye mulai dan aplikasi mengembalikan 500. Stress test menjawab pertanyaan yang lebih tajam: pada trafik berapa error pertama muncul? Angka itu menjadi target kapasitas untuk tim.
3. **Satu dependensi lambat menyeret halaman.** Halaman baik-baik saja sampai layanan pihak ketiga melambat. Tanpa timeout, halaman menggantung selama dependensinya menggantung. Load test menunjukkan dependensi itu sebagai titik sempit.
4. **Kebocoran yang baru terlihat setelah berjam-jam.** Semua lulus dalam uji 5 menit, tetapi layanan mati setelah beberapa jam dengan trafik tetap. Soak test menjalankan beban normal cukup lama sampai kenaikan pemakaian memori atau disk terlihat.

## Pertanyaan yang sering muncul

**Apakah k6 sama dengan Selenium atau Playwright?**
Tidak. Selenium dan Playwright mengendalikan browser dan memeriksa apa yang dilihat pengguna. k6 mengirim request langsung dan memeriksa waktu respons serta error server di bawah beban.

**Kenapa melaporkan p95, bukan rata-rata?**
Rata-rata menyembunyikan ekor yang lambat. Kalau 95% request butuh 300 ms dan 5% butuh 5 detik, rata-ratanya masih terlihat wajar padahal banyak pengguna menunggu. p95 menunjukkan pengalaman kelompok paling lambat yang Anda pedulikan.

**Apakah satu VU sama dengan satu pengguna nyata?**
Tidak persis. Pengguna nyata berpikir dan membaca di antara klik; VU menjalankan skrip secepat mungkin kalau Anda tidak menambah jeda. k6 menyediakan `sleep()` untuk jeda berpikir.

**Kenapa pakai threshold, bukan sekadar membaca angkanya?**
Threshold membuat uji lulus atau gagal dengan sendirinya. Dengan begitu CI bisa menghentikan perubahan saat performa turun, tanpa menunggu seseorang membaca laporan.

**Berapa VU yang saya butuhkan?**
Mulai dari trafik yang diperkirakan dihadapi aplikasi pada puncak, lalu buktikan asumsinya. Jangan pernah mengarahkan beban ke situs milik orang lain tanpa izin. Repo ini memakai QuickPizza, aplikasi demo Grafana yang dibuat untuk latihan load testing.

**Apakah aplikasi kecil perlu performance testing?**
Kalau respons lambat atau error merugikan waktu atau uang pengguna, minimal smoke dan load test pada alur utama layak dilakukan.

## Bahan bacaan

Sumber resmi dan rujukan yang bisa dibuka:

- Dokumentasi resmi k6 oleh Grafana: https://grafana.com/docs/k6/latest/
- Jenis-jenis performance test di dokumentasi k6: https://grafana.com/docs/k6/latest/testing-guides/test-types/
- Threshold, cara membuat uji lulus atau gagal otomatis: https://grafana.com/docs/k6/latest/using-k6/thresholds/
- Scenario, cara mengatur VU dan waktu: https://grafana.com/docs/k6/latest/using-k6/scenarios/
- Metrik yang dilaporkan k6: https://grafana.com/docs/k6/latest/using-k6/metrics/
- Contoh skrip resmi k6: https://grafana.com/docs/k6/latest/examples/
- Repo k6 di GitHub: https://github.com/grafana/k6
- Aplikasi demo QuickPizza yang dipakai repo ini: https://github.com/grafana/quickpizza
- Nicole van der Hoeven, yang bergabung ke k6.io pada 2020 sebagai Developer Advocate khusus performance testing dan kini di Grafana Labs. Profil dan riwayat kerjanya: https://nicolevanderhoeven.com/work/ dan kanal YouTube-nya: https://www.youtube.com/@nicolevdh

## Langkah berikutnya

Baca berkas skenario di `tests/`, jalankan secara lokal seperti di [README](../README.md), lalu ubah threshold-nya untuk melihat bagaimana aturan yang gagal terlihat.
