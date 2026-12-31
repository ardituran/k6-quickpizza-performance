# Install k6

Halaman ini membahas semua cara umum memasang k6: package manager untuk Linux, macOS, dan Windows, Docker, serta binary mandiri. Pilih satu cara, cek dengan `k6 version`, lalu jalankan tes seperti di [README](../README.md).

English version: [docs/install-k6.md](install-k6.md).

Sumber resmi: https://grafana.com/docs/k6/latest/set-up/install-k6/

## Pilih cara install

| Mesin Anda | Cara yang disarankan |
| --- | --- |
| Debian atau Ubuntu | Repositori paket `apt` |
| Fedora atau CentOS | Repositori `dnf` |
| macOS | Homebrew |
| Windows | `winget`, Chocolatey, atau installer MSI |
| Sistem apa pun dengan Docker | Image Docker `grafana/k6` |
| Tanpa package manager | Binary mandiri dari GitHub Releases |

## Linux

### Debian dan Ubuntu

```bash
curl -fsSL https://dl.k6.io/key.gpg | sudo gpg --dearmor -o /usr/share/keyrings/k6-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

### Fedora dan CentOS

Pakai `dnf`, atau `yum` di versi lama:

```bash
sudo dnf install https://dl.k6.io/rpm/repo.rpm
sudo dnf install k6
```

## macOS

Pakai Homebrew:

```bash
brew install k6
```

## Windows

Pilih salah satu. `winget` dan installer MSI resmi; paket Chocolatey dikelola komunitas.

```powershell
winget install k6 --source winget
```

```powershell
choco install k6
```

Atau unduh dan jalankan installer MSI resmi terbaru: https://dl.k6.io/msi/k6-latest-amd64.msi

## Docker

Docker tidak perlu memasang k6 di mesin lokal. Tarik image-nya:

```bash
docker pull grafana/k6
```

Jalankan tes dari repo ini dengan folder saat ini dipasang ke dalam kontainer:

```bash
docker run --rm -v "$PWD:/scripts" -w /scripts grafana/k6 run tests/smoke.js
docker run --rm -v "$PWD:/scripts" -w /scripts grafana/k6 run tests/load-quotes.js
```

Di Windows PowerShell, ganti `$PWD` dengan `${PWD}`.

Ada juga image dengan Chromium untuk uji browser, `grafana/k6:master-with-browser`. Repo ini hanya menguji API HTTP, jadi image biasa sudah cukup.

## Binary mandiri

1. Buka halaman GitHub Releases: https://github.com/grafana/k6/releases
2. Unduh arsip untuk platform Anda.
3. Ekstrak, lalu taruh binary `k6` atau `k6.exe` di folder yang ada di `PATH`.
4. Buka terminal baru dan jalankan `k6 version`.

Kalau Anda memakai extension k6, binary biasa tidak menyertakannya. Bangun binary khusus dengan extension yang Anda butuhkan.

## Cek hasil install

```bash
k6 version
```

Kalau berhasil, baris versi akan tercetak. Repo ini dijalankan dengan k6 v2.4.0.

## Cara upgrade k6

| Cara install | Perintah |
| --- | --- |
| Debian atau Ubuntu | `sudo apt-get update && sudo apt-get install k6` |
| Fedora atau CentOS | `sudo dnf upgrade k6` |
| macOS | `brew upgrade k6` |
| Windows dengan winget | `winget upgrade k6` |
| Windows dengan Chocolatey | `choco upgrade k6` |
| Docker | `docker pull grafana/k6:latest` |
| Binary mandiri | Unduh rilis terbaru dan ganti binary lama |

## Kalau install gagal

Baca daftar masalah install umum: https://grafana.com/docs/k6/latest/set-up/install-k6/troubleshooting/

Kalau masalahnya belum ada di daftar, buka issue di repo k6: https://github.com/grafana/k6/issues

## Langkah berikutnya

- Jalankan tes di repo ini: lihat [README](../README.md).
- Pelajari cara menulis dan menjalankan skrip k6: https://grafana.com/docs/k6/latest/get-started/running-k6/
- Dukungan editor dan autocomplete (opsional): https://grafana.com/docs/k6/latest/set-up/configure-k6-intellisense/
- Baru mengenal performance testing? Baca panduan: [Bahasa Indonesia](performance-testing-guide-id.md) atau [English](performance-testing-guide.md).
