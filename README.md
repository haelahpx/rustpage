<p align="center">
  <img src="static/favicon.svg" width="96" height="96" alt="Rustpage Logo" />
</p>

<h1 align="center">Rustpage</h1>

<p align="center">
  <strong>Ultra-lightweight (~2.6 MiB RAM), deeply customizable homelab dashboard &amp; installable PWA written in Rust.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/github/actions/workflow/status/haelahpx/rustpage/ci.yml?style=flat-square&label=CI" alt="CI" />
  <img src="https://img.shields.io/badge/Rust-Native-000000?style=flat-square&logo=rust" alt="Rust" />
  <img src="https://img.shields.io/badge/RAM-~2.6%20MiB-30D158?style=flat-square" alt="RAM Footprint" />
  <img src="https://img.shields.io/badge/Docker-~20%20MB-0A84FF?style=flat-square&logo=docker&logoColor=white" alt="Docker Image" />
  <img src="https://img.shields.io/badge/PWA-Android%20%26%20iOS-64D2FF?style=flat-square" alt="Installable PWA" />
  <img src="https://img.shields.io/badge/License-MIT-0A84FF?style=flat-square" alt="MIT License" />
</p>

<p align="center">
  <a href="https://haelahpx.github.io/rustpage/"><strong>Website &amp; Interactive Demo</strong></a> ·
  <a href="#quick-start-docker-compose">Quick Start</a> ·
  <a href="#install-as-a-phone-app-pwa">Phone PWA Setup</a> ·
  <a href="#configuration">Configuration</a>
</p>

---

## Overview

**Rustpage** is a fast, minimal homelab dashboard built as a drop-in, ultra-low-RAM alternative to [Homepage](https://gethomepage.dev). Written in Rust with Axum and an embedded zero-framework vanilla frontend (~2.6 MiB runtime RAM, ~20 MB Alpine container image — ~55× lighter than Next.js dashboards), it combines iOS/Android-style App Groups, a live Theme & YAML Studio, real-time host telemetry, container health monitoring, and native mobile PWA installation in a single static binary.

## Key Features

- **Ultra-Low Resource Footprint:**
  - Runs on a 2-thread Tokio runtime consuming **~1.2–2.6 MiB RAM** at steady state.
  - Compiles to a single statically linked Alpine binary (**~20 MB** Docker image) with all HTML, CSS, JS, Service Worker, and PNG/SVG icons embedded at compile time.
- **Installable Progressive Web App (Android, iOS & Desktop):**
  - Full Web App Manifest (`/manifest.json` & `/manifest.webmanifest`) synced dynamically with your title and active theme colors.
  - Embedded raster & adaptive icons (`192×192`, `512×512`, maskable variants, and `180×180` Apple Touch Icon) plus adaptive iOS status-bar styling.
  - Built-in Service Worker (`/sw.js`) with offline app-shell & config caching, safe-area inset support for notched screens, and a one-tap **Install** button (native prompt on Android/Chrome, step-by-step guide on iOS Safari).
- **App Groups & Classic List Layouts:**
  - **App Groups:** iOS App Library / Android-style rounded folders with squircle icon tiles, live corner status dots, pure-CSS hover tooltips, and a floating bookmark dock.
  - **Classic List:** Dense column cards with descriptions and latency/pill status indicators — switchable in one click.
- **Live Theme & Config Studio (`Ctrl+,`):**
  - 8 built-in presets (`Obsidian Slate`, `Midnight Glass`, `Frost Glass`, `Warm Paper`, `Nord Frost`, `Catppuccin Mocha`, `Cyber Terminal`, `AMOLED Pitch`).
  - Full custom color pickers, card styles (`minimal`, `glass`, `solid`, `brutalist`), fonts, wallpaper/gradient with blur & dimmer, column/density controls, live `rustpage.css` editor, and in-browser YAML editor with validation.
- **Drop-In Homepage YAML Compatibility:**
  - Reads your existing `services.yaml`, `bookmarks.yaml`, `settings.yaml`, `widgets.yaml`, and `docker.yaml` directly from `/app/config`.
  - Auto-resolves Dashboard Icons (`*.svg` / `*.png`), Iconify (`mdi-*`, `si-*`), emojis, custom URLs, and automatic site favicons.
- **Live System Telemetry & Service Health Monitoring:**
  - Direct Linux `/proc`, `/sys/class/thermal`, and `statvfs` polling for CPU %, CPU temperature, RAM, Swap, Load average, Uptime, and mounted disks.
  - Background HTTP/HTTPS `siteMonitor` latency checks (including local self-signed TLS) and Docker container health status via `docker-socket-proxy`.
- **Instant Command Palette (`Ctrl+K` or `/`):**
  - Fuzzy-jump to any service or bookmark, toggle layouts, open Theme Studio, install PWA, or search the web with bangs (`!g`, `!gh`, `!yt`, `!w`).

## Quick Start (Docker Compose)

```bash
git clone https://github.com/haelahpx/rustpage.git
cd rustpage
mkdir -p config
```

Create a `docker-compose.yml`:

```yaml
services:
  rustpage:
    build: .
    image: rustpage:local
    container_name: rustpage
    restart: unless-stopped
    user: "1000:1000"
    mem_limit: 48m
    environment:
      - CONFIG_DIR=/app/config
      - PORT=3000
      - TZ=UTC
    ports:
      - "3000:3000"
    volumes:
      - ./config:/app/config
      - /sys:/sys:ro
```

Then start it:

```bash
docker compose up -d --build
```

## Install as a Phone App (PWA)

Serve Rustpage over **HTTPS** (e.g., via Nginx Proxy Manager, Caddy, Traefik, or Tailscale HTTPS):

- **Android (Chrome / Edge / Brave):** Open your dashboard URL and tap the **Install** button in the top bar (or browser menu `⋮` → **Install app**).
- **iPhone / iPad (Safari):** Tap the **Install** button for quick steps, or tap **Share** → **Add to Home Screen**.

## Configuration

All config files live in your mounted `CONFIG_DIR` (`/app/config`):

| File | Purpose |
| :--- | :--- |
| `services.yaml` | Grouped services (`icon`, `href`, `description`, `siteMonitor`, `server`, `container`) |
| `bookmarks.yaml` | Quick link groups (`abbr`, `icon`, `href`, `description`) |
| `settings.yaml` | Dashboard `title`, `favicon`, link `target`, `layout` |
| `widgets.yaml` | Disk mount paths to display in the system stats bar |
| `docker.yaml` | Optional `docker-socket-proxy` host & port for container status monitoring |
| `rustpage-theme.json` | Persisted automatically by the Theme Studio |
| `rustpage.css` | Persisted automatically by the Custom CSS editor |

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+K` or `/` | Open Command Palette / Search |
| `Ctrl+,` | Open Theme & Config Studio |
| `Esc` | Close modal or drawer |

## Architecture

| Component | Description |
| :--- | :--- |
| `src/main.rs` | Axum HTTP server, embedded static assets, dynamic manifest & HTML injection, and config/theme API routes. |
| `src/config.rs` | Drop-in YAML loader (`services`, `bookmarks`, `settings`, `widgets`, `docker`) and theme/CSS persistence. |
| `src/stats.rs` | Direct `/proc`, `/sys/class/thermal`, and `libc::statvfs` host telemetry poller (CPU, RAM, Swap, Temp, Disks). |
| `src/monitor.rs` | Async background HTTP/HTTPS `siteMonitor` latency checker and Docker container state poller. |
| `static/index.html`, `app.css`, `app.js` | Zero-dependency vanilla UI with App Groups, Classic List, Theme Studio, Command Palette, and PWA install UX. |
| `static/sw.js` & `static/icon-*.png` | Offline-capable Service Worker and embedded PNG, maskable, and Apple Touch icons. |
| `docs/` | Interactive showcase website hosted on GitHub Pages. |

## Security Note

Rustpage includes an in-browser Theme, CSS, and YAML editor (`/api/theme`, `/api/custom-css`, `/api/raw/*`) with **no built-in authentication**. Keep Rustpage inside your private LAN / VPN (e.g., Tailscale, WireGuard), or place it behind reverse-proxy authentication (Authelia, Authentik, Cloudflare Access, or HTTP Basic Auth) if exposing it over the internet.

## License

MIT — see [LICENSE](LICENSE).
