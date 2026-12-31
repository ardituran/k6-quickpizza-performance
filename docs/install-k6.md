# Install k6

This page covers every common way to install k6: package managers for Linux, macOS, and Windows, Docker, and the standalone binary. Pick one method, verify with `k6 version`, then run the tests as shown in the [README](../README.md).

Bahasa Indonesia: [docs/install-k6-id.md](install-k6-id.md).

Official source: https://grafana.com/docs/k6/latest/set-up/install-k6/

## Pick a method

| Your machine | Recommended method |
| --- | --- |
| Debian or Ubuntu | `apt` package repository |
| Fedora or CentOS | `dnf` repository |
| macOS | Homebrew |
| Windows | `winget`, Chocolatey, or the MSI installer |
| Any system with Docker | Docker image `grafana/k6` |
| No package manager | Standalone binary from GitHub Releases |

## Linux

### Debian and Ubuntu

```bash
curl -fsSL https://dl.k6.io/key.gpg | sudo gpg --dearmor -o /usr/share/keyrings/k6-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

### Fedora and CentOS

Using `dnf`, or `yum` on older versions:

```bash
sudo dnf install https://dl.k6.io/rpm/repo.rpm
sudo dnf install k6
```

## macOS

Using Homebrew:

```bash
brew install k6
```

## Windows

Pick one of these. `winget` and the MSI installer are official; the Chocolatey package is community maintained.

```powershell
winget install k6 --source winget
```

```powershell
choco install k6
```

Or download and run the latest official MSI installer: https://dl.k6.io/msi/k6-latest-amd64.msi

## Docker

Docker needs no local install of k6. Pull the image:

```bash
docker pull grafana/k6
```

Run the tests from this repository with the current folder mounted into the container:

```bash
docker run --rm -v "$PWD:/scripts" -w /scripts grafana/k6 run tests/smoke.js
docker run --rm -v "$PWD:/scripts" -w /scripts grafana/k6 run tests/load-quotes.js
```

On Windows PowerShell, replace `$PWD` with `${PWD}`.

There is also an image with Chromium for browser tests, `grafana/k6:master-with-browser`. This repository only tests the HTTP API, so the plain image is enough.

## Standalone binary

1. Open the GitHub Releases page: https://github.com/grafana/k6/releases
2. Download the archive for your platform.
3. Extract it and put the `k6` or `k6.exe` binary in a folder on your `PATH`.
4. Open a new terminal and run `k6 version`.

If you use k6 extensions, the plain binary will not include them. Build a custom binary with your extensions instead.

## Verify the install

```bash
k6 version
```

A version line prints if the install worked. This repository was run with k6 v2.4.0.

## Upgrade k6

| Method | Command |
| --- | --- |
| Debian or Ubuntu | `sudo apt-get update && sudo apt-get install k6` |
| Fedora or CentOS | `sudo dnf upgrade k6` |
| macOS | `brew upgrade k6` |
| Windows with winget | `winget upgrade k6` |
| Windows with Chocolatey | `choco upgrade k6` |
| Docker | `docker pull grafana/k6:latest` |
| Standalone binary | Download the latest release and replace the old binary |

## If install fails

Read the common installation issues list: https://grafana.com/docs/k6/latest/set-up/install-k6/troubleshooting/

If the problem is not listed there, open an issue in the k6 repository: https://github.com/grafana/k6/issues

## Next steps

- Run the tests in this repository: see [README](../README.md).
- Learn how to write and run a k6 script: https://grafana.com/docs/k6/latest/get-started/running-k6/
- Optional editor support and autocomplete: https://grafana.com/docs/k6/latest/set-up/configure-k6-intellisense/
- New to performance testing? Read the guide: [English](performance-testing-guide.md) or [Bahasa Indonesia](performance-testing-guide-id.md).
