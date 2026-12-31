# Performance Testing dan k6: Panduan untuk Semua Level QA

Panduan ini menjelaskan performance testing (uji performa) dari nol, lalu membahas apa yang dilakukan repo ini dan cara menjalankannya. Ditulis untuk QA engineer segala level: junior, middle, dan senior. Tidak perlu latar belakang performance testing.

English version: [docs/performance-testing-guide.md](performance-testing-guide.md).

## Cara membaca panduan ini

| Kalau Anda | Baca | Setelah membaca, Anda bisa |
| --- | --- | --- |
| Junior | Bagian 1 sampai 6 | Menjelaskan apa itu performance testing dan membaca hasil k6 |
| Middle | Bagian 1 sampai 8 | Memilih jenis uji, menyusun threshold, dan mendesain skenario kecil |
| Senior | Semua bagian, terutama 7 sampai 10 | Meninjau skenario, menilai risiko, dan membimbing orang lain |

Tiap bagian diakhiri tautan sumber, supaya Anda bisa mencocokkan penjelasannya dengan dokumen aslinya.

## 1. Apa itu performance testing?

Fungsional test bertanya satu hal: apakah fiturnya berjalan? Performance test bertanya hal lain: apakah fitur itu tetap berjalan baik saat banyak orang memakainya bersamaan?

Tiga pertanyaan yang dijawab performance testing:

- Seberapa cepat halaman login merespons kalau 200 pengguna membukanya bersamaan?
- Pada trafik berapa checkout mulai mengembalikan error?
- Apakah aplikasi tetap sehat setelah berjalan 8 jam, atau memori terus naik?

Kecepatan diukur sebagai waktu respons, biasanya dilaporkan dalam persentil seperti p95. Keandalan diukur sebagai persentase error. Dua angka itu bersama-sama menunjukkan apakah sistem sanggup menahan trafik nyata.

Kenapa penting: bug yang paling menyakitkan di produksi jarang berupa "tombolnya tidak berfungsi". Lebih sering berupa "tombolnya berfungsi, tapi butuh 8 detik jam 9 pagi" atau "berfungsi sampai 500 orang menekannya".

Sumber: [Dokumentasi resmi k6](https://grafana.com/docs/k6/latest/).

## 2. Jenis performance test yang utama

| Jenis | Pertanyaan yang dijawab | Bentuknya |
| --- | --- | --- |
| Smoke | Apakah skripnya jalan sama sekali pada beban sangat kecil? | 1 VU, satu kali jalan singkat |
| Load | Apakah aplikasi memenuhi target pada puncak trafik yang diharapkan? | Naik, ditahan, lalu turun |
| Stress | Di mana aplikasi mulai rusak? | Dorong lewat puncak normal sampai muncul error |
| Spike | Apakah aplikasi tahan lonjakan singkat? | Langsung ke trafik sangat tinggi, lalu turun |
| Soak | Apakah kualitasnya menurun seiring waktu? | Trafik normal ditahan berjam-jam |
| Breakpoint | Pada beban berapa performa runtuh? | Naikkan trafik bertahap sampai gagal |

Untuk uji pertama, mulai dari smoke, lalu load. Baru pindah ke stress atau soak setelah dasar-dasarnya stabil.

Repo ini punya satu skenario smoke dan satu skenario load:

- `tests/smoke.js` memeriksa API pada 1 VU, 1 iterasi.
- `tests/load-quotes.js` naik ke 5 VU selama 35 detik pada satu endpoint.
- `tests/load-pizza-flow.js` naik ke 5 VU selama 35 detik pada alur bertoken: login, pizza, rating.
- `tests/stress-quotes.js` menaikkan beban bertahap ke 15 VU selama 60 detik; `tests/spike-quotes.js` melompat dari 2 ke 15 VU lalu kembali selama 50 detik.
- `tests/soak-quotes.js` menahan 5 VU tetap stabil untuk run panjang, 5 menit secara bawaan dan bisa diubah dengan `SOAK_DURATION`.

Sumber: [Jenis performance test di dokumentasi k6](https://grafana.com/docs/k6/latest/testing-guides/test-types/). Halaman per jenis: [smoke](https://grafana.com/docs/k6/latest/testing-guides/test-types/smoke-testing/), [load](https://grafana.com/docs/k6/latest/testing-guides/test-types/load-testing/), [stress](https://grafana.com/docs/k6/latest/testing-guides/test-types/stress-testing/), [spike](https://grafana.com/docs/k6/latest/testing-guides/test-types/spike-testing/), [soak](https://grafana.com/docs/k6/latest/testing-guides/test-types/soak-testing/), [breakpoint](https://grafana.com/docs/k6/latest/testing-guides/test-types/breakpoint-testing/).

## 3. Apa itu k6?

k6 adalah alat uji beban sumber terbuka (open source) buatan Grafana. Anda menulis gambaran trafik dalam berkas JavaScript, lalu k6 menjalankannya dari command line atau CI dan mencetak ringkasan hasil.

k6 mengirim request HTTP langsung, tanpa membuka browser. Karena itu k6 cukup ringan untuk mensimulasikan banyak pengguna dari satu mesin. k6 melengkapi otomasi browser seperti Playwright, bukan menggantikannya: alat browser memeriksa apa yang dilihat pengguna, k6 memeriksa bagaimana server berperilaku di bawah beban.

Skrip k6 paling sederhana:

```js
import http from "k6/http";
import { check } from "k6";

export const options = {
  vus: 2,
  duration: "10s",
};

export default function () {
  const res = http.get("https://quickpizza.grafana.com/api/quotes");
  check(res, { "status 200": (r) => r.status === 200 });
}
```

`options` mengatur cara uji berjalan. Fungsi `default` adalah kode yang diulang setiap virtual user.

Sumber: [Dokumentasi resmi k6](https://grafana.com/docs/k6/latest/) dan [contoh skrip resmi](https://grafana.com/docs/k6/latest/examples/).

## 4. Istilah inti yang akan sering muncul

- **VU (virtual user)**: satu pekerja terprogram yang mengulang fungsi `default`. 5 VU berarti 5 putaran berjalan bersamaan.
- **Iterasi**: satu putaran lengkap skrip oleh satu VU.
- **Scenario**: pengaturan jumlah VU dan waktunya, misalnya naik dari 0 ke 5 VU dalam 10 detik. Array `stages` di `load-quotes.js` adalah sebuah scenario.
- **Executor**: mesin di balik scenario, misalnya VU tetap atau laju kedatangan request tetap. Repo ini hanya memakai executor bawaan untuk VU yang naik-turun.
- **Check**: asersi kecil, misalnya "status 200". k6 melaporkan berapa check yang lulus.
- **Threshold**: aturan lulus atau gagal, misalnya "p95 di bawah 1500 ms". Kalau threshold gagal, k6 keluar dengan kode non-nol, dan itu yang membuat CI bisa menggagalkan build.
- **Metric**: angka yang dikumpulkan k6, misalnya waktu respons atau jumlah request.

Sumber: [Scenario](https://grafana.com/docs/k6/latest/using-k6/scenarios/), [Threshold](https://grafana.com/docs/k6/latest/using-k6/thresholds/), [Metrik](https://grafana.com/docs/k6/latest/using-k6/metrics/).

## 5. Membaca hasil k6

Setelah uji selesai, k6 mencetak ringkasan. Bagi pemula, empat baris ini yang paling penting:

| Metrik | Artinya | Tanda sehat |
| --- | --- | --- |
| `checks` | Persentase asersi yang lulus, misalnya "status 200" | 100%, atau di atas threshold |
| `http_req_failed` | Persentase request yang mengembalikan error atau status buruk | Di bawah 1% |
| `http_req_duration` | Waktu respons; p95 artinya 95% request sama cepat atau lebih cepat dari angka itu | Di bawah batas yang disepakati |
| `iterations` | Berapa putaran lengkap skrip yang selesai | Sesuai perkiraan untuk durasi itu |

Kenapa p95, bukan rata-rata: rata-rata menyembunyikan ekor yang lambat. Kalau 95% request butuh 300 ms dan 5% butuh 5 detik, rata-ratanya masih terlihat baik padahal banyak pengguna menunggu. p95 menunjukkan kelompok paling lambat yang Anda pedulikan.

Persentil dan rasio ini dihitung k6 dari metrik bawaannya, jadi tidak perlu dihitung manual.

Sumber: [Metrik di dokumentasi k6](https://grafana.com/docs/k6/latest/using-k6/metrics/) dan [Threshold](https://grafana.com/docs/k6/latest/using-k6/thresholds/).

## 6. Menelusuri repo ini

`tests/load-quotes.js` adalah contoh lengkap paling sederhana. Ada tiga bagian:

1. `options.stages` naik ke 5 VU dalam 10 detik, ditahan 20 detik, lalu turun ke 0 dalam 5 detik.
2. `options.thresholds` memasang tiga aturan: rate `http_req_failed` di bawah 0.01, p95 `http_req_duration` di bawah 1500 ms, dan rate `checks` di atas 0.99.
3. Fungsi `default` mengirim `GET /api/quotes`, memeriksa status 200, lalu `sleep(1)` sebelum mengulang. Jeda ini berperan sebagai waktu berpikir, seperti pengguna nyata yang berhenti sejenak di antara aksi.

`tests/smoke.js` memeriksa lebih banyak bagian API: health check, quotes publik, login, rekomendasi pizza, rating, dan satu kasus negatif tanpa token. Dua hal yang perlu dicatat:

- `http.setResponseCallback(http.expectedStatuses(200, 201, 400, 401))` menandai 400 dan 401 sebagai status yang diharapkan, jadi kasus negatif itu tidak dihitung sebagai request gagal.
- Threshold-nya ketat: rate `checks` harus 1 dan rate `http_req_failed` harus 0.

Hasil jalan pertama, 22 Desember 2026, 13.47 sampai 13.51 WIB, k6 v2.4.0, dari Jakarta:

| Skenario | Hasil |
| --- | --- |
| `tests/smoke.js` | 12/12 check lulus, 0% request gagal, p95 338 ms |
| `tests/load-quotes.js` | 108 request, 0% gagal, p95 297 ms, maks 589 ms |

Jalankan keduanya secara lokal seperti di [README](../README.md).

### Kenapa pakai opsi itu?

**Kenapa bentuk stages seperti itu.** Tiga tahap itu adalah puncak kecil: pengguna datang, bertahan, lalu pulang. Tahap naik 10 detik mencegah lonjakan mendadak di detik nol. Tahap tahan 20 detik memberi cukup request untuk membaca p95. Tahap turun 5 detik menutup uji dengan rapi. Angkanya sengaja kecil: seluruh uji hanya 35 detik, cukup singkat untuk CI dan untuk target demo publik.

**Kenapa threshold-nya begitu.** Nilainya cocok untuk demo publik, bukan untuk service level produksi. Toleransi gagal 1% menampung gangguan jaringan sesekali di internet publik. Target p95 1500 ms memberi ruang untuk latensi normal ke host. Target check 99% mengizinkan paling banyak beberapa check gagal dari sekitar seratus request. Di proyek nyata, threshold harus berasal dari target bisnis, misalnya "pencarian harus menjawab di bawah 1 detik untuk 95% pengguna".

**Kenapa executor ini, bukan yang lain.** `stages` memakai executor `ramping-vus`: k6 menjaga virtual user tetap aktif dan masing-masing mengulang skrip. Itu bentuk paling sederhana untuk naik, tahan, dan turun. `smoke.js` memakai `vus: 1` dan `iterations: 1`, yang berperilaku seperti executor `shared-iterations`: satu putaran skrip, lalu berhenti. `soak-quotes.js` memakai executor `constant-vus` dengan sengaja: soak butuh beban datar dan panjang, bukan ramp.

Executor k6 lain dan kenapa tidak dipakai di sini:

| Executor | Fungsinya | Kenapa tidak dipakai di sini |
| --- | --- | --- |
| `constant-vus` | Jumlah VU tetap selama durasi | Dipakai `soak-quotes.js`; uji load butuh bentuk ramp, jadi memakai `ramping-vus` |
| `per-vu-iterations` | Tiap VU menjalankan sejumlah iterasi tetap | Cocok untuk smoke, tetapi tidak mengukur perilaku sepanjang waktu |
| `constant-arrival-rate` | Request per detik tetap | Lebih dekat ke target trafik nyata, tetapi butuh laju target yang diketahui plus `preAllocatedVUs` dan `maxVUs` |
| `ramping-arrival-rate` | Laju request berubah menurut waktu | Setelan tambahannya sama, berlebihan untuk demo ini |
| `externally-controlled` | Proses lain mengatur skala VU saat berjalan | Butuh antarmuka kontrol, berlebihan untuk repo portofolio |

Stress, soak, spike, dan breakpoint adalah jenis uji (bagian 2), bukan executor. Semuanya memakai executor yang sama dengan bentuk berbeda.

## 7. Contoh kasus nyata

Pola di bawah ini umum terjadi di industri dan ditulis tanpa data dari perusahaan mana pun. Tiap kasus menyebut jenis uji dan metrik yang biasanya mengungkapkannya.

1. **Login melambat saat jam sibuk pagi.** Satu pengguna tester mendapat 300 ms, jadi semua terlihat baik. Di bawah beban, query database di belakang login mengantre, dan p95 naik sampai beberapa detik padahal persentase error nol. Load test dengan tahap naik bisa menangkap ini sebelum pengguna mengeluh. Pantau: p95 `http_req_duration`.
2. **Trafik promo memicu error.** Kampanye mulai dan aplikasi mengembalikan 500. Stress test menjawab pertanyaan lebih tajam: pada trafik berapa error pertama muncul? Angka itu menjadi target kapasitas. Pantau: `http_req_failed` dan respons error.
3. **Satu dependensi lambat menyeret halaman.** Halaman baik-baik saja sampai layanan pihak ketiga melambat. Tanpa timeout, halaman menggantung selama dependensinya menggantung. Load test menunjukkan dependensi itu sebagai titik sempit. Pantau: waktu respons per endpoint.
4. **Kebocoran yang baru terlihat setelah berjam-jam.** Semua lulus dalam uji 5 menit, tetapi layanan mati setelah berjam-jam dengan trafik tetap. Soak test menjalankan beban normal cukup lama sampai kenaikan memori atau disk terlihat. Pantau: kestabilan jangka panjang, bukan cuma p95.
5. **Flash sale atau pengumuman mendadak.** Trafik naik sepuluh kali lipat selama dua menit. Spike test memeriksa apakah sistem tahan lonjakan dan pulih kembali. Pantau: error saat lonjakan dan waktu pemulihan.

## 8. Pertanyaan yang sering muncul

**Apakah k6 sama dengan Selenium atau Playwright?**
Tidak. Selenium dan Playwright mengendalikan browser dan memeriksa apa yang dilihat pengguna. k6 mengirim request langsung dan memeriksa waktu respons serta error server di bawah beban.

**Apakah satu VU sama dengan satu pengguna nyata?**
Tidak persis. Pengguna nyata berpikir di antara klik; VU menjalankan skrip secepat mungkin kalau tidak ada `sleep()`. Waktu berpikir penting: tanpa itu, trafik yang dikirim jauh lebih besar daripada perilaku pengguna nyata.

**Kenapa pakai threshold, bukan sekadar membaca angkanya?**
Threshold membuat uji lulus atau gagal dengan sendirinya. Dengan begitu CI bisa menghentikan perubahan saat performa turun, tanpa menunggu seseorang membaca laporan.

**Berapa VU yang saya butuhkan?**
Mulai dari trafik yang diperkirakan dihadapi aplikasi pada puncak, lalu buktikan asumsinya. Jangan pernah mengarahkan beban ke situs milik orang lain tanpa izin. Repo ini memakai QuickPizza, aplikasi demo Grafana yang dibuat untuk latihan load testing.

**Apakah aplikasi kecil perlu performance testing?**
Kalau respons lambat atau error merugikan waktu atau uang pengguna, minimal smoke dan load test pada alur utama layak dilakukan.

## 9. Latihan berikutnya per level

| Level | Latihan | Tujuan |
| --- | --- | --- |
| Junior | Jalankan kedua skrip, ubah satu threshold sampai gagal, baca ringkasannya | Bisa membaca hasil k6 tanpa dibantu |
| Middle | Tambah satu endpoint ke `load-quotes.js`, tentukan threshold dari target bisnis | Bisa mendesain skenario load kecil |
| Senior | Tinjau skenario orang lain: apakah tahap naiknya realistis, ada waktu berpikir, threshold terkait target, targetnya boleh dibebani | Bisa menilai risiko dan membimbing |

## 10. Aturan dasar sebelum menguji apa pun

- Kirim beban hanya ke situs milik sendiri atau yang ada izin tertulis. Untuk latihan, pakai QuickPizza atau target demo lain.
- Mulai kecil. Smoke test dulu memastikan skripnya jalan sebelum beban datang.
- Tulis threshold sebelum uji jalan, bukan sesudah. Memilih batas setelah melihat angka bukan uji.
- Catat target dan angkanya di laporan supaya orang lain bisa mengulang.

## Langkah berikutnya

Pasang k6 dulu kalau belum: [docs/install-k6-id.md](install-k6-id.md). Lalu baca berkas skenario di `tests/`, jalankan secara lokal seperti di [README](../README.md), dan ubah threshold-nya untuk melihat bagaimana aturan yang gagal terlihat.

## Referensi

1. Dokumentasi resmi k6 Grafana: https://grafana.com/docs/k6/latest/
2. Jenis performance test: https://grafana.com/docs/k6/latest/testing-guides/test-types/
3. Threshold: https://grafana.com/docs/k6/latest/using-k6/thresholds/
4. Scenario: https://grafana.com/docs/k6/latest/using-k6/scenarios/
5. Metrik: https://grafana.com/docs/k6/latest/using-k6/metrics/
6. Contoh skrip resmi: https://grafana.com/docs/k6/latest/examples/
7. Repo k6: https://github.com/grafana/k6 dan repo demo QuickPizza: https://github.com/grafana/quickpizza
8. Nicole van der Hoeven, bergabung ke k6.io pada 2020 sebagai Developer Advocate khusus performance testing, kini di Grafana Labs. Riwayat kerja: https://nicolevanderhoeven.com/work/ dan kanal YouTube: https://www.youtube.com/@nicolevdh
