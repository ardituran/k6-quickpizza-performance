# Report uji performa: <judul>

| Isian | Nilai |
| --- | --- |
| Tanggal dan jam | <YYYY-MM-DD HH.MM WIB> |
| Penulis | <nama> |
| Tool | k6 <versi> |
| Target | <URL> |
| Build atau versi | <build, commit, atau "data tidak tersedia"> |
| Lokasi | <kota atau jaringan, misal Jakarta> |

## 1. Tujuan dan threshold

<Satu atau dua kalimat: kenapa uji ini ada dan keputusan apa yang dibantunya.>

| Metrik | Threshold | Kenapa batas ini |
| --- | --- | --- |
| `http_req_failed` | <misal rate<0.01> | <alasan> |
| `http_req_duration` | <misal p(95)<1500> | <alasan> |
| `checks` | <misal rate>0.99> | <alasan> |

## 2. Cakupan dan desain uji

- Jenis uji: <smoke, load, stress, spike, soak>
- Cakupan: <endpoint atau alur>
- Di luar cakupan: <yang tidak diuji>
- Bentuk beban: <stages, VU, durasi>
- Think time: <jeda antar request>
- Data uji: <akun, fixture, atau "data demo publik">

## 3. Hasil

| Metrik | Threshold | Angka nyata | Putusan |
| --- | --- | --- | --- |
| `checks` | <threshold> | <lulus/total, persen> | <PASS atau FAIL> |
| `http_req_failed` | <threshold> | <persen> | <PASS atau FAIL> |
| `http_req_duration` | <threshold> | <avg, med, p95, max> | <PASS atau FAIL> |
| Request terkirim | - | <jumlah dan laju> | - |
| Puncak virtual user | - | <jumlah> | - |

Catatan untuk check yang gagal atau dilewati: <nama check, group, dan apa yang terjadi>.

## 4. Pembacaan

<Tiga sampai enam kalimat. Sebut angka terkuat dan terlemah. Jelaskan arti p95 dan max untuk run ini. Sebut kalau sampelnya kecil.>

## 5. Temuan dan risiko

- <Temuan berupa fakta dengan angka>
- <Celah atau risiko yang tersisa>
- <Yang tidak dicakup uji>

## 6. Rekomendasi

<Putusan: siap / siap dengan catatan / belum siap.>

Alasan: <satu atau dua kalimat yang terkait angka dan threshold.>

Risiko tersisa: <apa yang masih bisa meleset setelah run ini.>

## 7. Bukti

- Skrip: <tautan atau path>
- Run CI: <tautan>
- Artefak ringkasan: <tautan atau nama>
- JSON ringkasan mentah: <tautan atau path>
