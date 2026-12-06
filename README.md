# Rustpage

An ultra-lightweight, deeply customizable homelab dashboard written in Rust — built as a drop-in, low-RAM alternative to [Homepage](https://gethomepage.dev).

🌐 **Showcase & Interactive Demo:** [haelahpx.github.io/rustpage](https://haelahpx.github.io/rustpage/)

- **~2.6 MiB RAM** at runtime (~55x smaller than Next.js Homepage)
- **~20 MB** Alpine Docker image (single static binary with embedded frontend)
- **Drop-in YAML config** compatible with Homepage's `services.yaml`, `bookmarks.yaml`, `settings.yaml`, `widgets.yaml`, and `docker.yaml`
- **App Groups & Classic List Layouts** — iOS / Android-style rounded app folders with icon-only squircle tiles, live corner status dots, pure-CSS hover tooltips, and a floating bookmark dock (plus one-click toggle to Classic List)
- **Live Theme & Config Studio** (`Ctrl+,`) — 8 built-in presets, custom color pickers, card styles (`minimal`, `glass`, `solid`, `brutalist`), fonts, wallpaper/gradient + blur/dimmer, column & layout controls, live `rustpage.css` editor, and in-browser YAML editor with validation
- **Live System Stats** — CPU %, RAM, Swap, Disk mounts, CPU temperature (`/sys/class/thermal`), Load avg, Uptime, and Clock
- **Background Health Monitoring** — HTTP/HTTPS `siteMonitor` checks (including self-signed local TLS) with latency + Docker container health via `docker-socket-proxy`
- **Command Palette** (`Ctrl+K` or `/`) — instant search across services & bookmarks + web search (`!g`, `!gh`, `!yt`, `!w`)
- **Installable PWA (Android, iOS & Desktop)** — full Web App Manifest, embedded PNG & maskable app icons (`192px`, `512px`, `180px` Apple Touch Icon), Service Worker (`/sw.js`) with offline shell & config caching, safe-area inset support, and a built-in Install button / iOS install guide

## Quick Start (Docker Compose)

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
      - TZ=Asia/Jakarta
    ports:
      - "3000:3000"
    volumes:
      - ./config:/app/config
      - /sys:/sys:ro
```

## Config Files (`/app/config`)

- `services.yaml` — grouped service cards (`icon`, `href`, `description`, `siteMonitor`, `server`, `container`)
- `bookmarks.yaml` — quick links (`abbr`, `href`)
- `settings.yaml` — title, favicon, target, layout
- `widgets.yaml` — disk mount paths
- `docker.yaml` — optional `docker-socket-proxy` host/port
- `rustpage-theme.json` — saved automatically by the Theme Studio
- `rustpage.css` — saved automatically by the Custom CSS editor

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+K` or `/` | Open Command Palette / Search |
| `Ctrl+,` | Open Theme & Config Studio |
| `Esc` | Close modal or drawer |

## Security Note

Rustpage includes an in-browser Theme, CSS, and YAML editor (`/api/theme`, `/api/custom-css`, `/api/raw/*`) with **no built-in authentication**. Keep Rustpage on your private LAN / VPN (e.g., Tailscale, WireGuard), or place it behind reverse-proxy authentication (Authelia, Authentik, Cloudflare Access, or HTTP Basic Auth) if exposing it over the internet.

## License

MIT — see [LICENSE](LICENSE).
