const PRESETS = [
  {
    id: "obsidian", name: "Obsidian Slate",
    bg_color: "#0e1116", surface_color: "#151a22", border_color: "#232a36",
    accent_color: "#60a5fa", text_color: "#e6edf3", muted_color: "#7d8590",
    card_style: "minimal", bg_image: ""
  },
  {
    id: "glass-aurora", name: "Midnight Glass",
    bg_color: "#070b14", surface_color: "#131c2e", border_color: "#2a3b5c",
    accent_color: "#38bdf8", text_color: "#f1f5f9", muted_color: "#94a3b8",
    card_style: "glass",
    bg_image: "radial-gradient(circle at 15% 15%, #1e3a8a 0%, transparent 45%), radial-gradient(circle at 85% 20%, #4c1d95 0%, transparent 45%), linear-gradient(160deg, #070b14 0%, #0f172a 100%)"
  },
  {
    id: "nord", name: "Nord Frost",
    bg_color: "#242933", surface_color: "#2e3440", border_color: "#3b4252",
    accent_color: "#88c0d0", text_color: "#eceff4", muted_color: "#9aa5b8",
    card_style: "minimal", bg_image: ""
  },
  {
    id: "catppuccin", name: "Catppuccin Mocha",
    bg_color: "#11111b", surface_color: "#1e1e2e", border_color: "#313244",
    accent_color: "#cba6f7", text_color: "#cdd6f4", muted_color: "#9399b2",
    card_style: "solid", bg_image: ""
  },
  {
    id: "cyber", name: "Cyber Terminal",
    bg_color: "#050806", surface_color: "#0b120d", border_color: "#1d3b26",
    accent_color: "#22c55e", text_color: "#dcfce7", muted_color: "#6b9e78",
    card_style: "brutalist", bg_image: ""
  },
  {
    id: "amoled", name: "AMOLED Pitch",
    bg_color: "#000000", surface_color: "#0a0a0a", border_color: "#1f1f1f",
    accent_color: "#f59e0b", text_color: "#fafafa", muted_color: "#737373",
    card_style: "minimal", bg_image: ""
  },
  {
    id: "paper", name: "Warm Paper",
    bg_color: "#f5f4ef", surface_color: "#ffffff", border_color: "#e2dfd7",
    accent_color: "#2563eb", text_color: "#18181b", muted_color: "#71717a",
    card_style: "solid", bg_image: ""
  }
];

const FONT_URLS = {
  "Inter": "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap",
  "Plus Jakarta Sans": "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600&display=swap",
  "Space Grotesk": "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600&display=swap",
  "JetBrains Mono": "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap",
};

const SEARCH_URLS = {
  duckduckgo: "https://duckduckgo.com/?q=",
  google: "https://www.google.com/search?q=",
  kagi: "https://kagi.com/search?q=",
  bing: "https://www.bing.com/search?q=",
};

let state = {
  config: null,
  theme: null,
  status: {},
  stats: null,
  palIndex: 0,
  palItems: [],
};

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

function showToast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add("hidden"), 2400);
}

function isPublicHost(href) {
  try {
    const h = new URL(href).hostname;
    if (!h || h === "localhost" || h.endsWith(".local") || h.endsWith(".ts.net")) return null;
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(h) || h.includes(":")) return null;
    return h;
  } catch {
    return null;
  }
}

function faviconForUrl(href) {
  const host = isPublicHost(href);
  return host ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64` : null;
}

function isEmoji(str) {
  return str && str.length <= 6 && !str.includes(".") && !str.includes("/") && !str.startsWith("mdi-") && !str.startsWith("si-") && /[^\x00-\x7F]/.test(str);
}

function resolveIcon(icon, href = "") {
  if (!icon) {
    const fav = faviconForUrl(href);
    return fav ? { type: "img", url: fav, fallbackFav: null } : null;
  }
  const s = icon.trim();
  if (isEmoji(s)) return { type: "emoji", text: s };
  const fav = faviconForUrl(href);
  if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("/")) {
    return { type: "img", url: s, fallbackFav: fav };
  }
  if (s.startsWith("mdi-")) {
    const name = s.slice(4);
    return { type: "img", url: `https://api.iconify.design/mdi/${encodeURIComponent(name)}.svg?color=%2394a3b8`, fallbackFav: fav };
  }
  if (s.startsWith("si-")) {
    const name = s.slice(3);
    return { type: "img", url: `https://api.iconify.design/simple-icons/${encodeURIComponent(name)}.svg?color=%2394a3b8`, fallbackFav: fav };
  }
  if (s.endsWith(".svg")) {
    return { type: "img", url: `https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/svg/${s}`, fallbackFav: fav };
  }
  const clean = s.endsWith(".png") ? s : `${s}.png`;
  return { type: "img", url: `https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/${clean}`, fallbackFav: fav };
}

function emojiToSvgDataUrl(emoji) {
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><text y="50%" x="50%" dominant-baseline="central" text-anchor="middle" font-size="48">${emoji}</text></svg>`)}`;
}

function makeBuiltInSvg(bg, accent) {
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="16" fill="${bg}"/><rect x="2" y="2" width="60" height="60" rx="14" stroke="${accent}" stroke-opacity="0.4" stroke-width="2"/><rect x="14" y="14" width="15" height="15" rx="4" fill="${accent}"/><rect x="35" y="14" width="15" height="15" rx="4" fill="${accent}" fill-opacity="0.45"/><rect x="14" y="35" width="15" height="15" rx="4" fill="${accent}" fill-opacity="0.45"/><path d="M42.5 34.5L36.5 43.5H42L40.5 50.5L48.5 41H43L44.5 34.5H42.5Z" fill="${accent}"/></svg>`)}`;
}

function updateBrandAndFavicon(t) {
  const brandEl = $("#brand-icon");
  const favLink = $("#favicon-link");
  const themeMeta = $("#theme-color-meta");
  if (themeMeta) themeMeta.content = t.bg_color;

  brandEl.classList.toggle("hidden", !t.show_brand_icon);
  const custom = (t.site_icon || "").trim();
  const builtIn = makeBuiltInSvg(t.surface_color, t.accent_color);

  if (!custom) {
    brandEl.innerHTML = `<img src="${builtIn}" alt="" />`;
    favLink.type = "image/svg+xml";
    favLink.href = builtIn;
    return;
  }

  const resolved = resolveIcon(custom);
  if (resolved?.type === "emoji") {
    brandEl.textContent = resolved.text;
    favLink.type = "image/svg+xml";
    favLink.href = emojiToSvgDataUrl(resolved.text);
  } else if (resolved?.type === "img") {
    brandEl.innerHTML = `<img src="${esc(resolved.url)}" alt="" onerror="this.src='${builtIn}'" />`;
    favLink.removeAttribute("type");
    favLink.href = resolved.url;
  }
}

window.__imgErr = function(img, fallbackFav, initials) {
  if (fallbackFav && !img.dataset.triedFav) {
    img.dataset.triedFav = "1";
    img.src = fallbackFav;
    return;
  }
  const p = img.parentElement;
  if (p) {
    p.classList.add("fallback");
    p.textContent = initials;
  }
};

function applyTheme(t) {
  const root = document.documentElement;
  root.style.setProperty("--bg", t.bg_color);
  root.style.setProperty("--surface", t.surface_color);
  root.style.setProperty("--border", t.border_color);
  root.style.setProperty("--accent", t.accent_color);
  root.style.setProperty("--text", t.text_color);
  root.style.setProperty("--muted", t.muted_color);
  root.style.setProperty("--radius", `${t.border_radius}px`);
  root.style.setProperty("--max-width", t.max_width ? `${t.max_width}px` : "100%");
  root.style.setProperty("--cols", t.columns || 4);

  const fontStack = t.font_family === "system"
    ? "ui-sans-serif, system-ui, -apple-system, sans-serif"
    : `"${t.font_family}", ui-sans-serif, system-ui, sans-serif`;
  root.style.setProperty("--font", fontStack);
  const fl = $("#font-link");
  if (FONT_URLS[t.font_family]) {
    if (fl.getAttribute("href") !== FONT_URLS[t.font_family]) fl.setAttribute("href", FONT_URLS[t.font_family]);
  }

  document.body.dataset.cardStyle = t.card_style;
  document.body.dataset.density = t.density;
  document.body.classList.toggle("hide-desc", !t.show_descriptions);
  document.body.classList.toggle("hide-icons", !t.show_icons);

  const bgLayer = $("#bg-layer");
  const bgOverlay = $("#bg-overlay");
  if (t.bg_image && t.bg_image.trim()) {
    const v = t.bg_image.trim();
    bgLayer.style.backgroundImage = v.includes("gradient(") ? v : `url("${v}")`;
    bgLayer.style.filter = t.bg_blur ? `blur(${t.bg_blur}px)` : "none";
    bgOverlay.style.background = v.includes("gradient(") ? "transparent" : `rgba(0,0,0,${(t.bg_dim || 0) / 100})`;
  } else {
    bgLayer.style.backgroundImage = "none";
    bgLayer.style.filter = "none";
    bgOverlay.style.background = "transparent";
  }

  $("#stats-bar").classList.toggle("hidden", !t.show_stats);
  $("#clock").style.display = t.show_clock ? "" : "none";
  $("#search-trigger").style.display = t.show_search ? "" : "none";
  $("#bookmarks-root").classList.toggle("hidden", !t.show_bookmarks);

  updateBrandAndFavicon(t);
  renderServices();
  renderBookmarks();
  if (state.stats) renderStats();
  updateClock();
}

function updateClock() {
  if (!state.theme || !state.theme.show_clock) return;
  const now = new Date();
  const fmt = new Intl.DateTimeFormat(undefined, {
    weekday: "short", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
    hour12: !state.theme.clock_24h,
  });
  $("#clock").textContent = fmt.format(now);
}

function fmtUptime(sec) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function barClass(pct) {
  if (pct >= 85) return "crit";
  if (pct >= 70) return "warn";
  return "";
}

function renderStats() {
  const s = state.stats;
  const t = state.theme;
  if (!s || !t || !t.show_stats) return;
  const cards = [];

  const tempStr = (t.show_temp && s.cpu_temp_c != null) ? ` • ${s.cpu_temp_c.toFixed(0)}°C` : "";
  cards.push(`
    <div class="stat-card">
      <div class="stat-top"><span class="stat-label">CPU</span><span class="stat-val">${s.cpu_pct.toFixed(0)}%${tempStr}</span></div>
      <div class="bar-track"><div class="bar-fill ${barClass(s.cpu_pct)}" style="width:${Math.min(100, s.cpu_pct)}%"></div></div>
      <div class="stat-sub">Load ${s.load_1m.toFixed(2)} • Up ${fmtUptime(s.uptime_secs)}</div>
    </div>
  `);

  const memUsedG = (s.mem_used_mb / 1024).toFixed(2);
  const memTotG = (s.mem_total_mb / 1024).toFixed(2);
  cards.push(`
    <div class="stat-card">
      <div class="stat-top"><span class="stat-label">RAM</span><span class="stat-val">${s.mem_pct.toFixed(0)}%</span></div>
      <div class="bar-track"><div class="bar-fill ${barClass(s.mem_pct)}" style="width:${Math.min(100, s.mem_pct)}%"></div></div>
      <div class="stat-sub">${memUsedG} / ${memTotG} GiB</div>
    </div>
  `);

  if (t.show_swap && s.swap_total_mb > 0) {
    const swUsedG = (s.swap_used_mb / 1024).toFixed(2);
    const swTotG = (s.swap_total_mb / 1024).toFixed(2);
    cards.push(`
      <div class="stat-card">
        <div class="stat-top"><span class="stat-label">Swap</span><span class="stat-val">${s.swap_pct.toFixed(0)}%</span></div>
        <div class="bar-track"><div class="bar-fill ${barClass(s.swap_pct)}" style="width:${Math.min(100, s.swap_pct)}%"></div></div>
        <div class="stat-sub">${swUsedG} / ${swTotG} GiB</div>
      </div>
    `);
  }

  if (t.show_disks && s.disks) {
    for (const d of s.disks) {
      cards.push(`
        <div class="stat-card">
          <div class="stat-top"><span class="stat-label">${esc(d.label)}</span><span class="stat-val">${d.pct.toFixed(0)}%</span></div>
          <div class="bar-track"><div class="bar-fill ${barClass(d.pct)}" style="width:${Math.min(100, d.pct)}%"></div></div>
          <div class="stat-sub">${d.used_gb} / ${d.total_gb} GB</div>
        </div>
      `);
    }
  }

  $("#stats-bar").innerHTML = cards.join("");
}

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function statusBadge(id) {
  const style = state.theme?.status_style || "dot";
  if (style === "hidden") return "";
  const info = state.status[id];
  if (!info) return "";
  const title = esc([info.status.toUpperCase(), info.detail, info.latency_ms != null ? `${info.latency_ms}ms` : ""].filter(Boolean).join(" • "));
  if (style === "pill") {
    return `<span class="svc-status" title="${title}"><span class="pill ${info.status}">${info.status}</span></span>`;
  }
  if (style === "latency") {
    const ms = info.latency_ms != null ? `<span>${info.latency_ms}ms</span>` : "";
    return `<span class="svc-status" title="${title}">${ms}<span class="dot ${info.status}"></span></span>`;
  }
  return `<span class="svc-status" title="${title}"><span class="dot ${info.status}"></span></span>`;
}

function renderServices() {
  if (!state.config) return;
  const target = state.config.settings?.target || "_blank";
  const html = state.config.services.map((g) => {
    const cards = g.services.map((svc) => {
      const iconInfo = resolveIcon(svc.icon, svc.href);
      const initials = esc(svc.name.slice(0, 2).toUpperCase());
      let iconHtml = `<div class="svc-icon fallback">${initials}</div>`;
      if (iconInfo?.type === "emoji") {
        iconHtml = `<div class="svc-icon emoji">${esc(iconInfo.text)}</div>`;
      } else if (iconInfo?.type === "img") {
        const fb = iconInfo.fallbackFav ? esc(iconInfo.fallbackFav) : "";
        iconHtml = `<div class="svc-icon"><img src="${esc(iconInfo.url)}" alt="" loading="lazy" onerror="__imgErr(this,'${fb}','${initials}')" /></div>`;
      }
      return `
        <a class="service-card" href="${esc(svc.href)}" target="${esc(target)}" rel="noopener noreferrer" data-id="${esc(svc.id)}">
          ${iconHtml}
          <div class="svc-meta">
            <div class="svc-name">${esc(svc.name)}</div>
            ${svc.description ? `<div class="svc-desc">${esc(svc.description)}</div>` : ""}
          </div>
          ${statusBadge(svc.id)}
        </a>
      `;
    }).join("");
    return `
      <section class="group-col">
        <div class="group-title"><span>${esc(g.name)}</span><span>${g.services.length}</span></div>
        ${cards}
      </section>
    `;
  }).join("");
  $("#services-root").innerHTML = html;
}

function renderBookmarks() {
  if (!state.config) return;
  const target = state.config.settings?.target || "_blank";
  const html = state.config.bookmarks.map((g) => {
    const items = g.items.map((b) => {
      const iconInfo = resolveIcon(b.icon, b.href);
      let badge = b.abbr ? `<span class="bm-abbr">${esc(b.abbr)}</span>` : "";
      if (state.theme?.show_icons && iconInfo?.type === "emoji") {
        badge = `<span>${esc(iconInfo.text)}</span>`;
      } else if (state.theme?.show_icons && iconInfo?.type === "img") {
        const abbrText = esc(b.abbr || b.name.slice(0, 2).toUpperCase());
        badge = `<img class="bm-icon" src="${esc(iconInfo.url)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=bm-abbr>${abbrText}</span>'" />`;
      }
      return `
      <a class="bookmark-card" href="${esc(b.href)}" target="${esc(target)}" rel="noopener noreferrer">
        ${badge}
        <span>${esc(b.name)}</span>
      </a>
    `;
    }).join("");
    return `
      <div>
        <div class="group-title"><span>${esc(g.name)}</span></div>
        <div class="bookmark-row">${items}</div>
      </div>
    `;
  }).join("");
  $("#bookmarks-root").innerHTML = html;
}

/* Command Palette */
function openPalette() {
  $("#palette-backdrop").classList.remove("hidden");
  const inp = $("#palette-input");
  inp.value = "";
  inp.focus();
  updatePalette("");
}

function closePalette() {
  $("#palette-backdrop").classList.add("hidden");
}

function updatePalette(q) {
  const query = q.trim().toLowerCase();
  const items = [];
  if (state.config) {
    for (const g of state.config.services) {
      for (const s of g.services) {
        const hay = `${s.name} ${s.description || ""} ${g.name} ${s.href}`.toLowerCase();
        if (!query || hay.includes(query)) {
          items.push({ title: s.name, sub: s.description || s.href, tag: g.name, href: s.href });
        }
      }
    }
    for (const g of state.config.bookmarks) {
      for (const b of g.items) {
        const hay = `${b.name} ${b.abbr || ""} ${b.href}`.toLowerCase();
        if (!query || hay.includes(query)) {
          items.push({ title: b.name, sub: b.href, tag: "Link", href: b.href });
        }
      }
    }
  }
  if (!query || "customize theme studio".includes(query)) {
    items.push({ title: "Open Theme & Config Studio", sub: "Customize colors, layout, CSS, YAML", tag: "Action", action: openDrawer });
  }
  if (!query || "reload refresh config".includes(query)) {
    items.push({ title: "Reload Dashboard Config", sub: "Re-read YAML files from disk", tag: "Action", action: () => loadAll(true) });
  }
  if (query) {
    let engine = state.theme?.search_engine || "duckduckgo";
    let term = q.trim();
    let label = engine;
    let url = (SEARCH_URLS[engine] || SEARCH_URLS.duckduckgo) + encodeURIComponent(term);
    if (term.startsWith("!g ")) { label = "Google"; url = SEARCH_URLS.google + encodeURIComponent(term.slice(3)); }
    else if (term.startsWith("!gh ")) { label = "GitHub"; url = "https://github.com/search?q=" + encodeURIComponent(term.slice(4)); }
    else if (term.startsWith("!yt ")) { label = "YouTube"; url = "https://www.youtube.com/results?search_query=" + encodeURIComponent(term.slice(4)); }
    else if (term.startsWith("!w ")) { label = "Wikipedia"; url = "https://en.wikipedia.org/wiki/Special:Search?search=" + encodeURIComponent(term.slice(3)); }
    items.push({ title: `Search ${label} for "${term}"`, sub: url, tag: "Web", href: url });
  }

  state.palItems = items;
  state.palIndex = 0;
  renderPaletteItems();
}

function renderPaletteItems() {
  const el = $("#palette-results");
  el.innerHTML = state.palItems.map((it, idx) => `
    <div class="pal-item ${idx === state.palIndex ? "selected" : ""}" data-idx="${idx}">
      <div class="pal-left">
        <div>
          <div>${esc(it.title)}</div>
          <div class="pal-sub">${esc(it.sub)}</div>
        </div>
      </div>
      <span class="pal-tag">${esc(it.tag)}</span>
    </div>
  `).join("");
  $$(".pal-item").forEach((node) => {
    node.addEventListener("click", () => runPaletteItem(Number(node.dataset.idx)));
  });
}

function runPaletteItem(idx) {
  const it = state.palItems[idx];
  if (!it) return;
  closePalette();
  if (it.action) it.action();
  else if (it.href) window.open(it.href, state.config?.settings?.target || "_blank", "noopener,noreferrer");
}

/* Studio Drawer */
function openDrawer() {
  syncDrawerControls();
  $("#drawer-backdrop").classList.remove("hidden");
  $("#studio-drawer").classList.remove("hidden");
}

function closeDrawer() {
  $("#drawer-backdrop").classList.add("hidden");
  $("#studio-drawer").classList.add("hidden");
}

function buildPresets() {
  const grid = $("#preset-grid");
  grid.innerHTML = PRESETS.map((p) => `
    <button class="preset-btn" data-preset="${p.id}">
      <span class="preset-swatch" style="background:linear-gradient(135deg,${p.bg_color} 50%,${p.accent_color} 50%)"></span>
      <span>${p.name}</span>
    </button>
  `).join("");
  $$(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS.find((x) => x.id === btn.dataset.preset);
      if (!p) return;
      state.theme = { ...state.theme, preset: p.id, ...p };
      syncDrawerControls();
      applyTheme(state.theme);
    });
  });
}

function syncDrawerControls() {
  const t = state.theme;
  if (!t) return;
  $$("[data-key]").forEach((el) => {
    const k = el.dataset.key;
    if (el.type === "checkbox") el.checked = Boolean(t[k]);
    else el.value = t[k] ?? "";
  });
  $$("[data-val]").forEach((el) => {
    const k = el.dataset.val;
    if (k === "bg_blur" || k === "border_radius" || k === "max_width") el.textContent = `${t[k]}px`;
    else if (k === "bg_dim") el.textContent = `${t[k]}%`;
    else el.textContent = t[k];
  });
  $$(".preset-btn").forEach((b) => b.classList.toggle("active", b.dataset.preset === t.preset));
}

async function loadYamlFile(name) {
  $("#yaml-msg").textContent = "";
  const res = await fetch(`/api/raw/${encodeURIComponent(name)}`);
  const data = await res.json();
  $("#yaml-editor").value = data.content || "";
}

async function loadAll(notify = false) {
  const res = await fetch("/api/config");
  const cfg = await res.json();
  state.config = cfg;
  state.theme = cfg.theme;

  document.title = cfg.settings.title || "Homelab";
  $("#site-title").textContent = cfg.settings.title || "Homelab";

  $("#user-custom-css").textContent = cfg.custom_css || "";
  $("#css-editor").value = cfg.custom_css || "";

  applyTheme(state.theme);
  renderBookmarks();
  if (notify) showToast("Config reloaded");
}

async function pollStats() {
  try {
    const res = await fetch("/api/stats");
    state.stats = await res.json();
    renderStats();
  } catch {}
}

async function pollStatus() {
  try {
    const res = await fetch("/api/status");
    state.status = await res.json();
    renderServices();
  } catch {}
}

function bindEvents() {
  $("#search-trigger").addEventListener("click", openPalette);
  $("#palette-backdrop").addEventListener("click", (e) => { if (e.target === $("#palette-backdrop")) closePalette(); });
  $("#palette-input").addEventListener("input", (e) => updatePalette(e.target.value));
  $("#palette-input").addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); state.palIndex = Math.min(state.palItems.length - 1, state.palIndex + 1); renderPaletteItems(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); state.palIndex = Math.max(0, state.palIndex - 1); renderPaletteItems(); }
    else if (e.key === "Enter") { e.preventDefault(); runPaletteItem(state.palIndex); }
    else if (e.key === "Escape") { closePalette(); }
  });

  $("#reload-btn").addEventListener("click", () => loadAll(true));
  $("#customize-btn").addEventListener("click", openDrawer);
  $("#drawer-close").addEventListener("click", closeDrawer);
  $("#drawer-backdrop").addEventListener("click", closeDrawer);

  $$(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".tab-btn").forEach((b) => b.classList.remove("active"));
      $$(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      $(`[data-panel="${btn.dataset.tab}"]`).classList.add("active");
      if (btn.dataset.tab === "yaml") loadYamlFile($("#yaml-file-select").value);
    });
  });

  $$("[data-key]").forEach((el) => {
    const evt = (el.type === "checkbox" || el.tagName === "SELECT") ? "change" : "input";
    el.addEventListener(evt, () => {
      const k = el.dataset.key;
      let val;
      if (el.type === "checkbox") val = el.checked;
      else if (el.type === "range") val = Number(el.value);
      else val = el.value;
      state.theme[k] = val;
      if (k !== "preset") state.theme.preset = "custom";
      syncDrawerControls();
      applyTheme(state.theme);
    });
  });

  $("#css-editor").addEventListener("input", (e) => {
    $("#user-custom-css").textContent = e.target.value;
  });

  $("#save-css-btn").addEventListener("click", async () => {
    const res = await fetch("/api/custom-css", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: $("#css-editor").value }),
    });
    const d = await res.json();
    showToast(d.ok ? "Saved rustpage.css" : `Error: ${d.error}`);
  });

  $("#yaml-file-select").addEventListener("change", (e) => loadYamlFile(e.target.value));
  $("#save-yaml-btn").addEventListener("click", async () => {
    const file = $("#yaml-file-select").value;
    $("#yaml-msg").textContent = "";
    const res = await fetch(`/api/raw/${encodeURIComponent(file)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: $("#yaml-editor").value }),
    });
    const d = await res.json();
    if (d.ok) {
      await loadAll(false);
      pollStatus();
      showToast(`Saved ${file}`);
    } else {
      $("#yaml-msg").textContent = d.error || "Failed to save";
    }
  });

  $("#save-theme-btn").addEventListener("click", async () => {
    const res = await fetch("/api/theme", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state.theme),
    });
    const d = await res.json();
    showToast(d.ok ? "Theme saved to rustpage-theme.json" : `Error: ${d.error}`);
  });

  $("#reset-theme-btn").addEventListener("click", () => {
    const def = PRESETS[0];
    state.theme = {
      ...state.theme, ...def, preset: "obsidian",
      font_family: "Inter", border_radius: 10, max_width: 1120, columns: 4,
      density: "normal", status_style: "dot", bg_blur: 0, bg_dim: 65,
      show_stats: true, show_swap: true, show_temp: true, show_disks: true,
      show_clock: true, clock_24h: true, show_search: true, show_bookmarks: true,
      show_descriptions: true, show_icons: true, show_brand_icon: true, site_icon: "", search_engine: "duckduckgo",
    };
    syncDrawerControls();
    applyTheme(state.theme);
    showToast("Reset (click Save Theme to persist)");
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openPalette();
    } else if ((e.ctrlKey || e.metaKey) && e.key === ",") {
      e.preventDefault();
      openDrawer();
    } else if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      openPalette();
    } else if (e.key === "Escape") {
      closePalette();
      closeDrawer();
    }
  });
}

(async function init() {
  buildPresets();
  bindEvents();
  await loadAll(false);
  await Promise.all([pollStats(), pollStatus()]);
  setInterval(pollStats, 3000);
  setInterval(pollStatus, 15000);
  setInterval(updateClock, 15000);
})();
