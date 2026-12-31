# Membaca hasil k6 dan menulis report performa

Run k6 mencetak banyak angka di akhir. Panduan ini menunjukkan angka mana yang penting, apa artinya, dan cara mengubahnya jadi report pendek yang bisa ditindaklanjuti.

English version: [docs/reporting-guide.md](reporting-guide.md). Templat siap isi ada di [report-template-id.md](report-template-id.md), contoh terisi ada di [sample-report-id.md](sample-report-id.md).

Referensi resmi: [Ringkasan akhir uji](https://grafana.com/docs/k6/latest/results-output/end-of-test/), [Threshold](https://grafana.com/docs/k6/latest/using-k6/thresholds/), [Metrik](https://grafana.com/docs/k6/latest/using-k6/metrics/).

## 1. Dari mana hasilnya dibaca

Ada tiga tempat membaca hasil run:

- **Terminal.** k6 mencetak ringkasan akhir uji setiap kali run lokal.
- **Halaman job GitHub Actions.** Di repo ini, tiap job menulis angka penting sebagai tabel Markdown dan mengunggah JSON mentah sebagai artefak (`smoke-summary`, `load-summary`).
- **Berkas JSON.** Berkas `--summary-export` berisi angka yang sama dalam bentuk yang bisa dibaca mesin, berguna untuk grafik atau riwayat nanti.

Ketiganya menampilkan data yang sama. Terminal dan halaman job sudah cukup untuk report harian.

## 2. Cara membaca ringkasan

### Mulai dari threshold

Blok `THRESHOLDS` adalah putusan run. Tiap baris menunjukkan aturan, angka nyata, dan tanda: `✓` berarti aturan lulus, `✗` berarti gagal. Kalau ada aturan yang gagal, k6 keluar dengan kode bukan nol, jadi job CI jadi merah.

Run hijau hanya berarti angkanya masih di dalam batas yang Anda pilih. Itu belum membuktikan layanan cepat untuk semua pengguna.

### Lalu metrik utama

| Baris | Artinya | Cara membacanya |
| --- | --- | --- |
| `checks` | Check kebenaran di dalam skrip | Harus mendekati 100%. Di repo ini smoke harus tepat 100%, load di atas 99% |
| `http_req_failed` | Persentase request yang gagal, menurut kode status yang diharapkan | 0% ideal. 1% berarti satu request buruk dari seratus |
| `http_req_duration` | Waktu dari mengirim request sampai membaca seluruh respons | Lihat `p(95)`, bukan hanya `avg`. Bandingkan dengan threshold |
| `http_reqs` | Jumlah request yang dikirim dan lajunya per detik | Pastikan run mengirim beban sesuai rencana |
| `iterations` | Berapa kali isi skrip dijalankan | Satu iterasi bisa berisi lebih dari satu request |
| `vus` dan `vus_max` | Virtual user aktif dan puncak yang diizinkan | Harus sesuai stages yang Anda tulis |
| `data_received` dan `data_sent` | Volume jaringan | Berguna untuk melihat respons yang sangat besar |

### Persentil dalam bahasa sehari-hari

`p(95)=317ms` berarti 95% request selesai dalam 317 ms atau lebih cepat. Lima persen sisanya lebih lambat. `avg` adalah rata-rata semua request, jadi beberapa respons yang sangat lambat bisa tersembunyi di dalam rata-rata yang rendah. Karena itu report performa memakai p95 sebagai angka utama dan tetap menampilkan max.

Satu peringatan: persentil butuh cukup banyak request agar stabil. Dengan 6 request, p95 hampir sama dengan max dan belum banyak bicara. Dengan 100 request atau lebih, p95 mulai berguna.

### Bentuk baris durasi

```text
http_req_duration: avg=273.64ms min=250.72ms med=264.82ms max=432.83ms p(90)=299.91ms p(95)=317.81ms
```

- `avg`: rata-rata semua request.
- `min`: request tercepat.
- `med`: median, separuh request lebih cepat, separuh lebih lambat.
- `max`: request terlambat. Max tinggi di samping p95 rendah menandakan ada beberapa outlier.
- `p(90)` dan `p(95)`: nilai yang dilalui 90% dan 95% request.

### Lihat group saat ada yang gagal

Kalau ada check yang gagal, ringkasan menampilkan check dengan tanda `✗`. Di repo ini tiap langkah alur adalah group, jadi group yang gagal menunjukkan langkah mana yang rusak: health, quotes, login, pizza, rating, atau kasus negatif. Itu titik awal untuk defect, bukan angka persentase lulusnya.

## 3. Kesalahan membaca yang umum

| Kesalahan | Kenapa menyesatkan | Lakukan ini |
| --- | --- | --- |
| Hanya melaporkan rata-rata | Respons lambat hilang di dalam rata-rata | Laporkan p95 dan max di samping threshold |
| Membandingkan run dengan target, build, atau waktu berbeda | Latensi internet berubah antar run dan wilayah | Tulis target, tanggal, jam, dan versi tool di report |
| Membaca p95 dari segelintir request | Dengan 6 request, p95 sama dengan max | Sebut sampelnya kecil, atau jangan klaim durasi untuk smoke |
| Menetapkan threshold setelah melihat hasil | Uji tidak bisa gagal lagi | Tulis threshold sebelum run |
| Menganggap 0% gagal sebagai bukti sehat | Skrip hanya memanggil beberapa endpoint | Sebut apa yang diuji dan tidak diuji |
| Lupa 401 yang memang diharapkan | Kasus negatif terlihat seperti request rusak | Daftarkan status yang diharapkan, atau jelaskan di report |

## 4. Format report yang bagus

Report yang bagus menjawab empat pertanyaan dalam satu halaman: apa yang diuji, bagaimana caranya, apa yang terjadi, dan apa langkah berikutnya. Detailnya taruh di tabel, bukti cukup ditautkan.

1. **Kepala.** Judul, tanggal dan jam WIB, penulis, versi tool.
2. **Tujuan dan threshold.** Kenapa uji ini ada dan apa yang dihitung lulus, ditulis sebelum run.
3. **Cakupan dan lingkungan.** URL target, build atau versi kalau ada, lokasi penguji, jenis uji, bentuk beban dan durasi, data yang dipakai.
4. **Tabel hasil.** Satu baris per metrik: metrik, threshold, angka nyata, PASS atau FAIL. Sertakan checks, request gagal, p95, max, jumlah request.
5. **Pembacaan.** Tiga sampai enam kalimat tentang arti angkanya. Sebut angka terkuat dan terlemah.
6. **Temuan dan risiko.** Apa yang belum diketahui, apa yang mendekati batas, apa yang tidak dicakup uji.
7. **Rekomendasi.** Salah satu: `siap`, `siap dengan catatan`, `belum siap`. Sertakan alasan dan risiko yang tersisa.
8. **Bukti.** Tautan ke skrip, run CI, dan artefak ringkasan.

Pembacaan dan temuan ditulis dalam kalimat utuh. Tabel tanpa pembacaan membuat pembaca menebak.

## 5. Contoh terisi

Lihat [sample-report-id.md](sample-report-id.md). Isinya memakai templat dengan hasil nyata kedua skenario di repo ini. Angka di sana berasal dari satu run; run baru akan menghasilkan angka sedikit berbeda, dan itu wajar di internet publik.

## 6. Apa yang bisa dan tidak bisa dilaporkan repo ini

- Repo ini melaporkan demo publik QuickPizza, yang dipakai bersama pengguna lain. Hasilnya mengandung noise dari internet dan dari uji orang lain.
- Cakupannya 12 test case smoke lewat API dan satu uji load pada `GET /api/quotes`. Belum mencakup UI browser, isi database, atau endpoint lain di bawah beban.
- Repo ini melaporkan lulus atau gagal fungsional per check, dan perilaku beban untuk satu endpoint. Repo ini tidak menghasilkan data CPU atau memori sisi server karena demo tidak menyediakannya.
