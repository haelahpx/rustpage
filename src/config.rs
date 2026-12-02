use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServiceItem {
    pub id: String,
    pub name: String,
    pub group: String,
    pub icon: Option<String>,
    pub href: String,
    pub description: Option<String>,
    pub site_monitor: Option<String>,
    pub server: Option<String>,
    pub container: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServiceGroup {
    pub name: String,
    pub style: String,
    pub services: Vec<ServiceItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BookmarkItem {
    pub name: String,
    pub abbr: Option<String>,
    pub icon: Option<String>,
    pub href: String,
    pub description: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BookmarkGroup {
    pub name: String,
    pub items: Vec<BookmarkItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DockerHost {
    pub host: String,
    pub port: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Settings {
    pub title: String,
    pub favicon: Option<String>,
    pub target: String,
    pub max_group_columns: usize,
    pub status_style: String,
    pub layout: HashMap<String, String>,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            title: "Homelab".into(),
            favicon: None,
            target: "_blank".into(),
            max_group_columns: 4,
            status_style: "dot".into(),
            layout: HashMap::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct ThemeConfig {
    pub preset: String,
    pub bg_color: String,
    pub surface_color: String,
    pub border_color: String,
    pub accent_color: String,
    pub text_color: String,
    pub muted_color: String,
    pub card_style: String,      // minimal | glass | solid | brutalist
    pub layout_mode: String,     // apps | list
    pub show_app_labels: bool,   // show service names under icons in apps mode
    pub font_family: String,     // Inter | JetBrains Mono | Space Grotesk | Plus Jakarta Sans | system
    pub border_radius: u16,      // px
    pub max_width: u16,          // px (0 = full)
    pub columns: u8,             // 0 = auto, 1..6
    pub density: String,         // compact | normal | spacious
    pub status_style: String,    // dot | latency | pill | hidden
    pub bg_image: String,        // optional URL or CSS gradient
    pub bg_blur: u8,             // px
    pub bg_dim: u8,              // 0..95 %
    pub show_stats: bool,
    pub show_swap: bool,
    pub show_temp: bool,
    pub show_disks: bool,
    pub show_clock: bool,
    pub clock_24h: bool,
    pub show_search: bool,
    pub show_bookmarks: bool,
    pub show_descriptions: bool,
    pub show_icons: bool,
    pub show_brand_icon: bool,
    pub site_icon: String,       // empty = built-in SVG, or URL / emoji / mdi-* / si-*
    pub search_engine: String,   // duckduckgo | google | kagi | bing
}

impl Default for ThemeConfig {
    fn default() -> Self {
        Self {
            preset: "obsidian".into(),
            bg_color: "#0e1116".into(),
            surface_color: "#151a22".into(),
            border_color: "#232a36".into(),
            accent_color: "#60a5fa".into(),
            text_color: "#e6edf3".into(),
            muted_color: "#7d8590".into(),
            card_style: "minimal".into(),
            layout_mode: "apps".into(),
            show_app_labels: false,
            font_family: "Inter".into(),
            border_radius: 10,
            max_width: 1120,
            columns: 4,
            density: "normal".into(),
            status_style: "dot".into(),
            bg_image: String::new(),
            bg_blur: 0,
            bg_dim: 65,
            show_stats: true,
            show_swap: true,
            show_temp: true,
            show_disks: true,
            show_clock: true,
            clock_24h: true,
            show_search: true,
            show_bookmarks: true,
            show_descriptions: true,
            show_icons: true,
            show_brand_icon: true,
            site_icon: String::new(),
            search_engine: "duckduckgo".into(),
        }
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct DashboardPayload {
    pub settings: Settings,
    pub services: Vec<ServiceGroup>,
    pub bookmarks: Vec<BookmarkGroup>,
    pub theme: ThemeConfig,
    pub custom_css: String,
    pub disks: Vec<String>,
}

fn slugify(s: &str) -> String {
    s.chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() {
                c.to_ascii_lowercase()
            } else {
                '-'
            }
        })
        .collect()
}

pub fn load_settings(config_dir: &Path) -> Settings {
    let mut s = Settings::default();
    let path = config_dir.join("settings.yaml");
    let Ok(raw) = std::fs::read_to_string(path) else {
        return s;
    };
    let Ok(val) = serde_yaml::from_str::<serde_yaml::Value>(&raw) else {
        return s;
    };
    if let Some(map) = val.as_mapping() {
        if let Some(t) = map.get("title").and_then(|v| v.as_str()) {
            s.title = t.to_string();
        }
        if let Some(f) = map.get("favicon").and_then(|v| v.as_str()) {
            s.favicon = Some(f.to_string());
        }
        if let Some(t) = map.get("target").and_then(|v| v.as_str()) {
            s.target = t.to_string();
        }
        if let Some(c) = map.get("maxGroupColumns").and_then(|v| v.as_u64()) {
            s.max_group_columns = c as usize;
        }
        if let Some(st) = map.get("statusStyle").and_then(|v| v.as_str()) {
            s.status_style = st.to_string();
        }
        if let Some(layout) = map.get("layout").and_then(|v| v.as_mapping()) {
            for (k, v) in layout {
                if let Some(gname) = k.as_str() {
                    let style = v
                        .get("style")
                        .and_then(|x| x.as_str())
                        .unwrap_or("column")
                        .to_string();
                    s.layout.insert(gname.to_string(), style);
                }
            }
        }
    }
    s
}

pub fn load_services(config_dir: &Path, settings: &Settings) -> Vec<ServiceGroup> {
    let mut groups = Vec::new();
    let path = config_dir.join("services.yaml");
    let Ok(raw) = std::fs::read_to_string(path) else {
        return groups;
    };
    let Ok(val) = serde_yaml::from_str::<serde_yaml::Value>(&raw) else {
        return groups;
    };
    let Some(seq) = val.as_sequence() else {
        return groups;
    };

    for entry in seq {
        let Some(map) = entry.as_mapping() else {
            continue;
        };
        for (gk, gv) in map {
            let Some(group_name) = gk.as_str() else {
                continue;
            };
            let mut items = Vec::new();
            if let Some(slist) = gv.as_sequence() {
                for s_entry in slist {
                    let Some(smap) = s_entry.as_mapping() else {
                        continue;
                    };
                    for (sk, sv) in smap {
                        let Some(svc_name) = sk.as_str() else {
                            continue;
                        };
                        let href = sv
                            .get("href")
                            .and_then(|v| v.as_str())
                            .unwrap_or("#")
                            .to_string();
                        let icon = sv.get("icon").and_then(|v| v.as_str()).map(String::from);
                        let description = sv
                            .get("description")
                            .and_then(|v| v.as_str())
                            .map(String::from);
                        let site_monitor = sv
                            .get("siteMonitor")
                            .and_then(|v| v.as_str())
                            .map(String::from);
                        let server = sv.get("server").and_then(|v| v.as_str()).map(String::from);
                        let container = sv
                            .get("container")
                            .and_then(|v| v.as_str())
                            .map(String::from);
                        let id = format!("{}-{}", slugify(group_name), slugify(svc_name));
                        items.push(ServiceItem {
                            id,
                            name: svc_name.to_string(),
                            group: group_name.to_string(),
                            icon,
                            href,
                            description,
                            site_monitor,
                            server,
                            container,
                        });
                    }
                }
            }
            let style = settings
                .layout
                .get(group_name)
                .cloned()
                .unwrap_or_else(|| "column".into());
            groups.push(ServiceGroup {
                name: group_name.to_string(),
                style,
                services: items,
            });
        }
    }
    groups
}

pub fn load_bookmarks(config_dir: &Path) -> Vec<BookmarkGroup> {
    let mut groups = Vec::new();
    let path = config_dir.join("bookmarks.yaml");
    let Ok(raw) = std::fs::read_to_string(path) else {
        return groups;
    };
    let Ok(val) = serde_yaml::from_str::<serde_yaml::Value>(&raw) else {
        return groups;
    };
    let Some(seq) = val.as_sequence() else {
        return groups;
    };

    for entry in seq {
        let Some(map) = entry.as_mapping() else {
            continue;
        };
        for (gk, gv) in map {
            let Some(group_name) = gk.as_str() else {
                continue;
            };
            let mut items = Vec::new();
            if let Some(blist) = gv.as_sequence() {
                for b_entry in blist {
                    let Some(bmap) = b_entry.as_mapping() else {
                        continue;
                    };
                    for (bk, bv) in bmap {
                        let Some(bname) = bk.as_str() else {
                            continue;
                        };
                        // Homepage bookmarks can be a 1-element sequence or a mapping
                        let props = if let Some(arr) = bv.as_sequence() {
                            arr.first()
                        } else {
                            Some(bv)
                        };
                        if let Some(p) = props {
                            let href = p
                                .get("href")
                                .and_then(|v| v.as_str())
                                .unwrap_or("#")
                                .to_string();
                            let abbr = p.get("abbr").and_then(|v| v.as_str()).map(String::from);
                            let icon = p.get("icon").and_then(|v| v.as_str()).map(String::from);
                            let description = p
                                .get("description")
                                .and_then(|v| v.as_str())
                                .map(String::from);
                            items.push(BookmarkItem {
                                name: bname.to_string(),
                                abbr,
                                icon,
                                href,
                                description,
                            });
                        }
                    }
                }
            }
            groups.push(BookmarkGroup {
                name: group_name.to_string(),
                items,
            });
        }
    }
    groups
}

pub fn load_docker_hosts(config_dir: &Path) -> HashMap<String, DockerHost> {
    let mut hosts = HashMap::new();
    let path = config_dir.join("docker.yaml");
    let Ok(raw) = std::fs::read_to_string(path) else {
        return hosts;
    };
    let Ok(val) = serde_yaml::from_str::<serde_yaml::Value>(&raw) else {
        return hosts;
    };
    if let Some(map) = val.as_mapping() {
        for (k, v) in map {
            if let Some(name) = k.as_str() {
                if let Some(host) = v.get("host").and_then(|x| x.as_str()) {
                    let port = v.get("port").and_then(|x| x.as_u64()).unwrap_or(2375) as u16;
                    hosts.insert(
                        name.to_string(),
                        DockerHost {
                            host: host.to_string(),
                            port,
                        },
                    );
                }
            }
        }
    }
    hosts
}

pub fn load_disks_from_widgets(config_dir: &Path) -> Vec<String> {
    let mut disks = Vec::new();
    let path = config_dir.join("widgets.yaml");
    if let Ok(raw) = std::fs::read_to_string(path) {
        if let Ok(val) = serde_yaml::from_str::<serde_yaml::Value>(&raw) {
            if let Some(seq) = val.as_sequence() {
                for item in seq {
                    if let Some(res) = item.get("resources") {
                        if let Some(d) = res.get("disk") {
                            if let Some(s) = d.as_str() {
                                disks.push(s.to_string());
                            } else if let Some(arr) = d.as_sequence() {
                                for x in arr {
                                    if let Some(s) = x.as_str() {
                                        disks.push(s.to_string());
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    if disks.is_empty() {
        disks.push("/".to_string());
    }
    if Path::new("/mnt/storage").exists() && !disks.iter().any(|d| d == "/mnt/storage") {
        disks.push("/mnt/storage".to_string());
    }
    disks
}

pub fn load_theme(config_dir: &Path) -> ThemeConfig {
    let path = config_dir.join("rustpage-theme.json");
    if let Ok(raw) = std::fs::read_to_string(path) {
        if let Ok(cfg) = serde_json::from_str::<ThemeConfig>(&raw) {
            return cfg;
        }
    }
    ThemeConfig::default()
}

pub fn save_theme(config_dir: &Path, theme: &ThemeConfig) -> Result<(), String> {
    let path = config_dir.join("rustpage-theme.json");
    let json = serde_json::to_string_pretty(theme).map_err(|e| e.to_string())?;
    std::fs::write(path, json).map_err(|e| e.to_string())
}

pub fn load_custom_css(config_dir: &Path) -> String {
    std::fs::read_to_string(config_dir.join("rustpage.css")).unwrap_or_default()
}

pub fn save_custom_css(config_dir: &Path, css: &str) -> Result<(), String> {
    std::fs::write(config_dir.join("rustpage.css"), css).map_err(|e| e.to_string())
}

pub fn load_dashboard(config_dir: &Path) -> DashboardPayload {
    let settings = load_settings(config_dir);
    let services = load_services(config_dir, &settings);
    let bookmarks = load_bookmarks(config_dir);
    let theme = load_theme(config_dir);
    let custom_css = load_custom_css(config_dir);
    let disks = load_disks_from_widgets(config_dir);
    DashboardPayload {
        settings,
        services,
        bookmarks,
        theme,
        custom_css,
        disks,
    }
}
