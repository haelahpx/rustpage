const PRESETS = [
  {
    id: "obsidian", name: "Obsidian Slate",
    bg: "#0e1116", surface: "#151a22", border: "#232a36",
    accent: "#60a5fa", text: "#e6edf3", muted: "#7d8590",
    cardStyle: "minimal", tone: "dark", bgImage: ""
  },
  {
    id: "glass-aurora", name: "Midnight Glass",
    bg: "#070b14", surface: "#131c2e", border: "#2a3b5c",
    accent: "#38bdf8", text: "#f1f5f9", muted: "#94a3b8",
    cardStyle: "glass", tone: "dark",
    bgImage: "radial-gradient(circle at 15% 15%, #1e3a8a 0%, transparent 45%), radial-gradient(circle at 85% 20%, #4c1d95 0%, transparent 45%), linear-gradient(160deg, #070b14 0%, #0f172a 100%)"
  },
  {
    id: "frost-glass", name: "Frost Glass",
    bg: "#eef2f7", surface: "#ffffff", border: "#d8e0ec",
    accent: "#2563eb", text: "#0f172a", muted: "#64748b",
    cardStyle: "glass", tone: "light",
    bgImage: "radial-gradient(circle at 18% 12%, #dbeafe 0%, transparent 48%), radial-gradient(circle at 85% 18%, #e9d5ff 0%, transparent 46%), linear-gradient(160deg, #f8fafc 0%, #eef2f7 100%)"
  },
  {
    id: "paper", name: "Warm Paper",
    bg: "#f5f4ef", surface: "#ffffff", border: "#e2dfd7",
    accent: "#2563eb", text: "#18181b", muted: "#71717a",
    cardStyle: "solid", tone: "light", bgImage: ""
  },
  {
    id: "nord", name: "Nord Frost",
    bg: "#242933", surface: "#2e3440", border: "#3b4252",
    accent: "#88c0d0", text: "#eceff4", muted: "#9aa5b8",
    cardStyle: "minimal", tone: "dark", bgImage: ""
  },
  {
    id: "catppuccin", name: "Catppuccin Mocha",
    bg: "#11111b", surface: "#1e1e2e", border: "#313244",
    accent: "#cba6f7", text: "#cdd6f4", muted: "#9399b2",
    cardStyle: "solid", tone: "dark", bgImage: ""
  },
  {
    id: "cyber", name: "Cyber Terminal",
    bg: "#050806", surface: "#0b120d", border: "#1d3b26",
    accent: "#22c55e", text: "#dcfce7", muted: "#6b9e78",
    cardStyle: "brutalist", tone: "dark", bgImage: ""
  },
  {
    id: "amoled", name: "AMOLED Pitch",
    bg: "#000000", surface: "#0a0a0a", border: "#1f1f1f",
    accent: "#f59e0b", text: "#fafafa", muted: "#737373",
    cardStyle: "minimal", tone: "dark", bgImage: ""
  }
];

const DEMO_GROUPS = [
  {
    name: "Media",
    services: [
      { name: "Jellyfin", desc: "Media server", icon: "jellyfin.svg", ms: 4 },
      { name: "Sonarr", desc: "TV automation", icon: "sonarr.svg", ms: 7 },
      { name: "Radarr", desc: "Movie manager", icon: "radarr.svg", ms: 6 },
      { name: "Immich", desc: "Photo backup", icon: "immich.svg", ms: 9 },
      { name: "Navidrome", desc: "Music streaming", icon: "navidrome.svg", ms: 5 },
      { name: "Jellyseerr", desc: "Media requests", icon: "jellyseerr.svg", ms: 8 }
    ]
  },
  {
    name: "Infrastructure",
    services: [
      { name: "Proxmox", desc: "Hypervisor cluster", icon: "proxmox.svg", ms: 3 },
      { name: "Portainer", desc: "Docker control", icon: "portainer.svg", ms: 5 },
      { name: "Nginx Proxy", desc: "Reverse proxy", icon: "nginx-proxy-manager.svg", ms: 2 },
      { name: "AdGuard", desc: "DNS ad blocker", icon: "adguard-home.svg", ms: 2 },
      { name: "Tailscale", desc: "Mesh VPN", icon: "tailscale.svg", ms: 4 },
      { name: "Traefik", desc: "Edge router", icon: "traefik.svg", ms: 3 }
    ]
  },
  {
    name: "Productivity",
    services: [
      { name: "Vaultwarden", desc: "Password vault", icon: "bitwarden.svg", ms: 4 },
      { name: "Nextcloud", desc: "Cloud storage", icon: "nextcloud.svg", ms: 12 },
      { name: "Syncthing", desc: "P2P file sync", icon: "syncthing.svg", ms: 5 },
      { name: "Gitea", desc: "Self-hosted Git", icon: "gitea.svg", ms: 6 },
      { name: "Paperless", desc: "Document OCR", icon: "paperless-ngx.svg", ms: 11 },
      { name: "BookStack", desc: "Homelab wiki", icon: "bookstack.svg", ms: 7 }
    ]
  },
  {
    name: "Monitoring",
    services: [
      { name: "Uptime Kuma", desc: "Status alerts", icon: "uptime-kuma.svg", ms: 4 },
      { name: "Grafana", desc: "Metrics & charts", icon: "grafana.svg", ms: 9 },
      { name: "Prometheus", desc: "Time-series DB", icon: "prometheus.svg", ms: 5 },
      { name: "ntfy", desc: "Push notifications", icon: "ntfy.svg", ms: 3 },
      { name: "Beszel", desc: "Server hub", icon: "beszel.svg", ms: 6 },
      { name: "Dozzle", desc: "Container logs", icon: "dozzle.svg", ms: 4 }
    ]
  }
];

const DEMO_BOOKMARKS = [
  { name: "GitHub", abbr: "GH" },
  { name: "Cloudflare", abbr: "CF" },
  { name: "Tailscale", abbr: "TS" },
  { name: "Docker Hub", abbr: "DH" },
  { name: "Arch Wiki", abbr: "AW" },
  { name: "Selfh.st", abbr: "SH" }
];

const CODE_SNIPPETS = {
  compose: `services:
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
      - /sys:/sys:ro`,
  services: `- Media:
    - Jellyfin:
        icon: jellyfin.svg
        href: https://jellyfin.example.lan
        description: Media streaming server
        siteMonitor: http://jellyfin:8096/health

- System:
    - Uptime Kuma:
        icon: uptime-kuma.svg
        href: https://status.example.lan
        description: Service monitoring
        server: local-docker
        container: uptime-kuma`,
  bookmarks: `- Quick Links:
    - GitHub:
        - abbr: GH
          href: https://github.com
    - Cloudflare:
        - abbr: CF
          href: https://dash.cloudflare.com
    - Tailscale:
        - abbr: TS
          href: https://login.tailscale.com`,
  cli: `git clone https://github.com/haelahpx/rustpage.git
cd rustpage
mkdir -p config
docker compose up -d --build
# Open http://localhost:3000`
};

const ICON_CDN = "https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/svg/";

let currentPreset = PRESETS[0];
let currentLayout = "apps";
let currentCodeKey = "compose";

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function makeBrandSvg(surface, accent) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="16" fill="${surface}"/><rect x="2" y="2" width="60" height="60" rx="14" stroke="${accent}" stroke-opacity="0.4" stroke-width="2"/><rect x="14" y="14" width="15" height="15" rx="4" fill="${accent}"/><rect x="35" y="14" width="15" height="15" rx="4" fill="${accent}" fill-opacity="0.45"/><rect x="14" y="35" width="15" height="15" rx="4" fill="${accent}" fill-opacity="0.45"/><path d="M42.5 34.5L36.5 43.5H42L40.5 50.5L48.5 41H43L44.5 34.5H42.5Z" fill="${accent}"/></svg>`
  )}`;
}

function showPreviewToast(msg) {
  const el = $("#rp-toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showPreviewToast._t);
  showPreviewToast._t = setTimeout(() => el.classList.add("hidden"), 2100);
}

function applyPreviewPreset(p) {
  currentPreset = p;
  const canvas = $("#rp-preview");
  canvas.style.setProperty("--bg", p.bg);
  canvas.style.setProperty("--surface", p.surface);
  canvas.style.setProperty("--border", p.border);
  canvas.style.setProperty("--accent", p.accent);
  canvas.style.setProperty("--text", p.text);
  canvas.style.setProperty("--muted", p.muted);
  canvas.dataset.cardStyle = p.cardStyle;
  canvas.dataset.tone = p.tone;

  $("#rp-bg").style.backgroundImage = p.bgImage || "none";
  $("#rp-brand-icon").innerHTML = `<img src="${makeBrandSvg(p.surface, p.accent)}" alt="" />`;

  $$(".preset-pill").forEach((btn) => btn.classList.toggle("active", btn.dataset.id === p.id));
}

function renderPreviewPresets() {
  const wrap = $("#demo-presets");
  wrap.innerHTML = PRESETS.map((p) => `
    <button class="preset-pill ${p.id === currentPreset.id ? "active" : ""}" data-id="${p.id}" type="button">
      <span class="pill-swatch" style="background:linear-gradient(135deg,${p.bg} 50%,${p.accent} 50%)"></span>
      <span>${p.name}</span>
    </button>
  `).join("");
  $$(".preset-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      const found = PRESETS.find((x) => x.id === btn.dataset.id);
      if (found) applyPreviewPreset(found);
    });
  });
}

function renderPreviewStats() {
  const cpu = 14 + Math.floor(Math.random() * 14);
  const temp = 43 + Math.floor(Math.random() * 5);
  const ramPct = 36 + Math.floor(Math.random() * 4);
  const ramUsed = (ramPct * 0.16).toFixed(1);
  const items = [
    { label: "CPU", val: `${cpu}% • ${temp}°C`, pct: cpu, sub: "Load 0.42 • Up 18d 6h" },
    { label: "RAM", val: `${ramPct}%`, pct: ramPct, sub: `${ramUsed} / 16.0 GiB` },
    { label: "Root", val: "42%", pct: 42, sub: "106 / 256 GB" },
    { label: "Storage", val: "61%", pct: 61, sub: "2.4 / 4.0 TB" }
  ];
  $("#rp-stats").innerHTML = items.map((s) => `
    <div class="rp-stat-card">
      <div class="rp-stat-top">
        <span class="rp-stat-label">${s.label}</span>
        <span class="rp-stat-val">${s.val}</span>
      </div>
      <div class="rp-bar-track"><div class="rp-bar-fill" style="width:${s.pct}%"></div></div>
      <div class="rp-stat-sub">${s.sub}</div>
    </div>
  `).join("");
}

function renderPreviewServices() {
  const root = $("#rp-services");
  root.className = `rp-services mode-${currentLayout}`;

  if (currentLayout === "apps") {
    root.innerHTML = DEMO_GROUPS.map((g) => `
      <div class="rp-app-group">
        <div class="rp-app-folder">
          <div class="rp-app-grid">
            ${g.services.map((s) => `
              <div class="rp-app-tile" data-svc="${s.name}" data-desc="${s.desc}" title="${s.name} — ${s.desc} (${s.ms}ms)">
                <div class="rp-squircle">
                  <img src="${ICON_CDN}${s.icon}" alt="${s.name}" loading="lazy" onerror="this.replaceWith(document.createTextNode('${s.name.slice(0,2).toUpperCase()}'))" />
                  <span class="rp-dot"></span>
                </div>
                <span class="rp-app-label">${s.name}</span>
              </div>
            `).join("")}
          </div>
        </div>
        <div class="rp-folder-meta">
          <span class="rp-folder-dot"></span>
          <span>${g.name}</span>
          <span class="rp-folder-count">${g.services.length}</span>
        </div>
      </div>
    `).join("");
  } else {
    root.innerHTML = DEMO_GROUPS.map((g) => `
      <div class="rp-list-col">
        <div class="rp-list-title"><span>${g.name}</span><span>${g.services.length}</span></div>
        ${g.services.slice(0, 4).map((s) => `
          <div class="rp-list-card" data-svc="${s.name}" data-desc="${s.desc}">
            <div class="rp-list-ico">
              <img src="${ICON_CDN}${s.icon}" alt="${s.name}" loading="lazy" onerror="this.replaceWith(document.createTextNode('${s.name.slice(0,2).toUpperCase()}'))" />
            </div>
            <div class="rp-list-meta">
              <div class="rp-list-name">${s.name}</div>
              <div class="rp-list-desc">${s.desc}</div>
            </div>
            <span class="rp-list-lat">${s.ms}ms<span class="rp-list-dot"></span></span>
          </div>
        `).join("")}
      </div>
    `).join("");
  }

  $$("[data-svc]").forEach((el) => {
    el.addEventListener("click", () => {
      showPreviewToast(`Demo: would open ${el.dataset.svc} (${el.dataset.desc})`);
    });
  });
}

function renderPreviewBookmarks() {
  $("#rp-bookmarks").innerHTML = `
    <div class="rp-dock">
      ${DEMO_BOOKMARKS.map((b) => `
        <div class="rp-dock-item" title="${b.name}" data-bm="${b.name}">${b.abbr}</div>
      `).join("")}
    </div>
    <div class="rp-dock-label">Quick Links</div>
  `;
  $$("[data-bm]").forEach((el) => {
    el.addEventListener("click", () => showPreviewToast(`Demo bookmark: ${el.dataset.bm}`));
  });
}

function updateClock() {
  const fmt = new Intl.DateTimeFormat(undefined, {
    weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false
  });
  $("#rp-clock").textContent = fmt.format(new Date());
}

/* Preview Command Palette */
function openPalette() {
  $("#rp-palette-backdrop").classList.remove("hidden");
  const inp = $("#rp-palette-input");
  inp.value = "";
  inp.focus();
  renderPalette("");
}

function closePalette() {
  $("#rp-palette-backdrop").classList.add("hidden");
}

function renderPalette(q) {
  const query = q.trim().toLowerCase();
  const rows = [];
  for (const g of DEMO_GROUPS) {
    for (const s of g.services) {
      if (!query || `${s.name} ${s.desc} ${g.name}`.toLowerCase().includes(query)) {
        rows.push({ title: s.name, sub: s.desc, tag: g.name });
      }
    }
  }
  for (const b of DEMO_BOOKMARKS) {
    if (!query || `${b.name} ${b.abbr}`.toLowerCase().includes(query)) {
      rows.push({ title: b.name, sub: "Bookmark", tag: "Link" });
    }
  }
  if (query) {
    rows.push({ title: `Search web for "${q.trim()}"`, sub: "Supports !g !gh !yt !w bangs", tag: "Web" });
  }

  $("#rp-palette-results").innerHTML = rows.slice(0, 8).map((r) => `
    <div class="rp-pal-item" data-title="${esc(r.title)}">
      <div>
        <div>${esc(r.title)}</div>
        <div class="rp-pal-sub">${esc(r.sub)}</div>
      </div>
      <span class="rp-pal-tag">${esc(r.tag)}</span>
    </div>
  `).join("");

  $$(".rp-pal-item").forEach((el) => {
    el.addEventListener("click", () => {
      closePalette();
      showPreviewToast(`Selected: ${el.dataset.title}`);
    });
  });
}

/* Quick Start Code Tabs */
function setCodeTab(key) {
  currentCodeKey = key;
  $("#code-display").textContent = CODE_SNIPPETS[key];
  $$(".code-tab").forEach((b) => b.classList.toggle("active", b.dataset.code === key));
}

function bindEvents() {
  $$("[data-layout]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentLayout = btn.dataset.layout;
      $$("[data-layout]").forEach((b) => b.classList.toggle("active", b.dataset.layout === currentLayout));
      renderPreviewServices();
    });
  });

  $("#rp-layout-btn").addEventListener("click", () => {
    currentLayout = currentLayout === "apps" ? "list" : "apps";
    $$("[data-layout]").forEach((b) => b.classList.toggle("active", b.dataset.layout === currentLayout));
    renderPreviewServices();
    showPreviewToast(currentLayout === "apps" ? "App Groups layout" : "Classic List layout");
  });

  $("#rp-install-demo").addEventListener("click", () => {
    showPreviewToast("PWA Install triggers native Android prompt or iOS Add to Home Screen guide");
  });

  $$("[data-viewport]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const vp = btn.dataset.viewport;
      $$("[data-viewport]").forEach((b) => b.classList.toggle("active", b.dataset.viewport === vp));
      const stage = $("#preview-stage");
      stage.classList.toggle("viewport-mobile", vp === "mobile");
      stage.classList.toggle("viewport-desktop", vp === "desktop");
    });
  });

  $("#demo-labels-toggle").addEventListener("change", (e) => {
    $("#rp-preview").classList.toggle("show-labels", e.target.checked);
  });

  $("#rp-search-btn").addEventListener("click", openPalette);
  $("#rp-palette-backdrop").addEventListener("click", (e) => {
    if (e.target === $("#rp-palette-backdrop")) closePalette();
  });
  $("#rp-palette-input").addEventListener("input", (e) => renderPalette(e.target.value));

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openPalette();
    } else if (e.key === "Escape") {
      closePalette();
    }
  });

  $$(".code-tab").forEach((btn) => {
    btn.addEventListener("click", () => setCodeTab(btn.dataset.code));
  });

  $("#copy-code-btn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(CODE_SNIPPETS[currentCodeKey]);
      $("#copy-code-btn").textContent = "Copied!";
      setTimeout(() => { $("#copy-code-btn").textContent = "Copy"; }, 1600);
    } catch {
      $("#copy-code-btn").textContent = "Copy failed";
    }
  });
}

renderPreviewPresets();
applyPreviewPreset(PRESETS[0]);
renderPreviewStats();
renderPreviewServices();
renderPreviewBookmarks();
updateClock();
setCodeTab("compose");
bindEvents();

setInterval(renderPreviewStats, 3500);
setInterval(updateClock, 15000);
