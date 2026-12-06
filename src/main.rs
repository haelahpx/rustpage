mod config;
mod monitor;
mod stats;

use axum::{
    extract::{Path, State},
    http::{header, StatusCode},
    response::{Html, IntoResponse, Json},
    routing::{get, post},
    Router,
};
use config::{
    load_dashboard, load_disks_from_widgets, save_custom_css, save_theme, ThemeConfig,
};
use monitor::{spawn_monitor_loop, ServiceStatus};
use serde::Deserialize;
use stats::{spawn_stats_loop, SystemStats};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::RwLock;

const INDEX_HTML: &str = include_str!("../static/index.html");
const APP_CSS: &str = include_str!("../static/app.css");
const APP_JS: &str = include_str!("../static/app.js");
const SW_JS: &str = include_str!("../static/sw.js");
const FAVICON_SVG: &str = include_str!("../static/favicon.svg");
const ICON_192_PNG: &[u8] = include_bytes!("../static/icon-192.png");
const ICON_512_PNG: &[u8] = include_bytes!("../static/icon-512.png");
const ICON_MASKABLE_192_PNG: &[u8] = include_bytes!("../static/icon-maskable-192.png");
const ICON_MASKABLE_512_PNG: &[u8] = include_bytes!("../static/icon-maskable-512.png");
const APPLE_TOUCH_ICON_PNG: &[u8] = include_bytes!("../static/apple-touch-icon.png");

const ALLOWED_RAW_FILES: &[&str] = &[
    "services.yaml",
    "bookmarks.yaml",
    "settings.yaml",
    "widgets.yaml",
    "rustpage.css",
];

#[derive(Clone)]
struct AppState {
    config_dir: PathBuf,
    stats: Arc<RwLock<SystemStats>>,
    status: Arc<RwLock<HashMap<String, ServiceStatus>>>,
}

#[derive(Deserialize)]
struct TextBody {
    content: String,
}

fn escape_html_attr(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&#39;")
}

fn is_light_hex(hex: &str) -> bool {
    let h = hex.trim().trim_start_matches('#');
    if h.len() != 6 {
        return false;
    }
    let Ok(r) = u8::from_str_radix(&h[0..2], 16) else {
        return false;
    };
    let Ok(g) = u8::from_str_radix(&h[2..4], 16) else {
        return false;
    };
    let Ok(b) = u8::from_str_radix(&h[4..6], 16) else {
        return false;
    };
    (0.299 * r as f32 + 0.587 * g as f32 + 0.114 * b as f32) > 155.0
}

async fn index(State(state): State<AppState>) -> impl IntoResponse {
    let settings = config::load_settings(&state.config_dir);
    let theme = config::load_theme(&state.config_dir);
    let title = escape_html_attr(&settings.title);
    let bg = escape_html_attr(&theme.bg_color);
    let status_bar = if is_light_hex(&theme.bg_color) {
        "default"
    } else {
        "black-translucent"
    };
    let html = INDEX_HTML
        .replace("<title>Homelab</title>", &format!("<title>{title}</title>"))
        .replace(
            "name=\"apple-mobile-web-app-status-bar-style\" content=\"black-translucent\"",
            &format!("name=\"apple-mobile-web-app-status-bar-style\" content=\"{status_bar}\""),
        )
        .replace(
            "name=\"apple-mobile-web-app-title\" content=\"Homelab\"",
            &format!("name=\"apple-mobile-web-app-title\" content=\"{title}\""),
        )
        .replace(
            "name=\"theme-color\" content=\"#0e1116\"",
            &format!("name=\"theme-color\" content=\"{bg}\""),
        );
    ([(header::CACHE_CONTROL, "no-cache")], Html(html))
}

async fn serve_css() -> impl IntoResponse {
    (
        [
            (header::CONTENT_TYPE, "text/css; charset=utf-8"),
            (header::CACHE_CONTROL, "no-cache"),
        ],
        APP_CSS,
    )
}

async fn serve_js() -> impl IntoResponse {
    (
        [
            (
                header::CONTENT_TYPE,
                "application/javascript; charset=utf-8",
            ),
            (header::CACHE_CONTROL, "no-cache"),
        ],
        APP_JS,
    )
}

async fn serve_sw() -> impl IntoResponse {
    (
        [
            (
                header::CONTENT_TYPE,
                "application/javascript; charset=utf-8",
            ),
            (header::CACHE_CONTROL, "no-cache"),
            (
                header::HeaderName::from_static("service-worker-allowed"),
                "/",
            ),
        ],
        SW_JS,
    )
}

async fn serve_favicon() -> impl IntoResponse {
    (
        [
            (header::CONTENT_TYPE, "image/svg+xml"),
            (header::CACHE_CONTROL, "public, max-age=86400"),
        ],
        FAVICON_SVG,
    )
}

fn png_response(bytes: &'static [u8]) -> impl IntoResponse {
    (
        [
            (header::CONTENT_TYPE, "image/png"),
            (header::CACHE_CONTROL, "public, max-age=604800"),
        ],
        bytes,
    )
}

async fn serve_icon_192() -> impl IntoResponse {
    png_response(ICON_192_PNG)
}

async fn serve_icon_512() -> impl IntoResponse {
    png_response(ICON_512_PNG)
}

async fn serve_icon_maskable_192() -> impl IntoResponse {
    png_response(ICON_MASKABLE_192_PNG)
}

async fn serve_icon_maskable_512() -> impl IntoResponse {
    png_response(ICON_MASKABLE_512_PNG)
}

async fn serve_apple_touch_icon() -> impl IntoResponse {
    png_response(APPLE_TOUCH_ICON_PNG)
}

async fn serve_manifest(State(state): State<AppState>) -> impl IntoResponse {
    let settings = config::load_settings(&state.config_dir);
    let theme = config::load_theme(&state.config_dir);
    let manifest = serde_json::json!({
        "id": "/",
        "name": settings.title,
        "short_name": settings.title,
        "description": "Lightweight homelab dashboard",
        "start_url": "/",
        "scope": "/",
        "display": "standalone",
        "display_override": ["standalone", "minimal-ui"],
        "orientation": "any",
        "background_color": theme.bg_color,
        "theme_color": theme.bg_color,
        "categories": ["utilities", "productivity"],
        "icons": [
            {
                "src": "/icon-192.png",
                "sizes": "192x192",
                "type": "image/png",
                "purpose": "any"
            },
            {
                "src": "/icon-512.png",
                "sizes": "512x512",
                "type": "image/png",
                "purpose": "any"
            },
            {
                "src": "/icon-maskable-192.png",
                "sizes": "192x192",
                "type": "image/png",
                "purpose": "maskable"
            },
            {
                "src": "/icon-maskable-512.png",
                "sizes": "512x512",
                "type": "image/png",
                "purpose": "maskable"
            },
            {
                "src": "/favicon.svg",
                "sizes": "any",
                "type": "image/svg+xml",
                "purpose": "any"
            }
        ]
    });
    (
        [
            (
                header::CONTENT_TYPE,
                "application/manifest+json; charset=utf-8",
            ),
            (header::CACHE_CONTROL, "no-cache"),
        ],
        manifest.to_string(),
    )
}

async fn health() -> &'static str {
    "ok"
}

async fn get_config(State(state): State<AppState>) -> impl IntoResponse {
    let payload = load_dashboard(&state.config_dir);
    Json(payload)
}

async fn get_stats(State(state): State<AppState>) -> impl IntoResponse {
    let s = state.stats.read().await.clone();
    Json(s)
}

async fn get_status(State(state): State<AppState>) -> impl IntoResponse {
    let s = state.status.read().await.clone();
    Json(s)
}

async fn post_theme(
    State(state): State<AppState>,
    Json(theme): Json<ThemeConfig>,
) -> impl IntoResponse {
    match save_theme(&state.config_dir, &theme) {
        Ok(()) => (StatusCode::OK, Json(serde_json::json!({ "ok": true }))),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "ok": false, "error": e })),
        ),
    }
}

async fn post_custom_css(
    State(state): State<AppState>,
    Json(body): Json<TextBody>,
) -> impl IntoResponse {
    match save_custom_css(&state.config_dir, &body.content) {
        Ok(()) => (StatusCode::OK, Json(serde_json::json!({ "ok": true }))),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "ok": false, "error": e })),
        ),
    }
}

async fn get_raw_file(
    State(state): State<AppState>,
    Path(file): Path<String>,
) -> impl IntoResponse {
    if !ALLOWED_RAW_FILES.contains(&file.as_str()) {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": "File not allowed" })),
        );
    }
    let content = std::fs::read_to_string(state.config_dir.join(&file)).unwrap_or_default();
    (
        StatusCode::OK,
        Json(serde_json::json!({ "file": file, "content": content })),
    )
}

async fn post_raw_file(
    State(state): State<AppState>,
    Path(file): Path<String>,
    Json(body): Json<TextBody>,
) -> impl IntoResponse {
    if !ALLOWED_RAW_FILES.contains(&file.as_str()) {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "ok": false, "error": "File not allowed" })),
        );
    }
    if file.ends_with(".yaml") {
        if let Err(e) = serde_yaml::from_str::<serde_yaml::Value>(&body.content) {
            return (
                StatusCode::BAD_REQUEST,
                Json(serde_json::json!({ "ok": false, "error": format!("Invalid YAML: {e}") })),
            );
        }
    }
    match std::fs::write(state.config_dir.join(&file), &body.content) {
        Ok(()) => (StatusCode::OK, Json(serde_json::json!({ "ok": true }))),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "ok": false, "error": e.to_string() })),
        ),
    }
}

fn main() {
    // Use only 2 Tokio worker threads to keep RAM footprint ultra-low (~5 MB)
    let rt = tokio::runtime::Builder::new_multi_thread()
        .worker_threads(2)
        .enable_all()
        .build()
        .expect("tokio runtime");

    rt.block_on(async {
        let config_dir = PathBuf::from(
            std::env::var("CONFIG_DIR").unwrap_or_else(|_| "/app/config".to_string()),
        );
        let port: u16 = std::env::var("PORT")
            .ok()
            .and_then(|v| v.parse().ok())
            .unwrap_or(3000);

        let stats_state = Arc::new(RwLock::new(SystemStats::default()));
        let status_state = Arc::new(RwLock::new(HashMap::new()));

        let cfg_for_disks = config_dir.clone();
        spawn_stats_loop(
            stats_state.clone(),
            Arc::new(move || load_disks_from_widgets(&cfg_for_disks)),
        );
        spawn_monitor_loop(config_dir.clone(), status_state.clone());

        let app_state = AppState {
            config_dir,
            stats: stats_state,
            status: status_state,
        };

        let app = Router::new()
            .route("/", get(index))
            .route("/sw.js", get(serve_sw))
            .route("/favicon.svg", get(serve_favicon))
            .route("/favicon.ico", get(serve_favicon))
            .route("/icon-192.png", get(serve_icon_192))
            .route("/icon-512.png", get(serve_icon_512))
            .route("/icon-maskable-192.png", get(serve_icon_maskable_192))
            .route("/icon-maskable-512.png", get(serve_icon_maskable_512))
            .route("/apple-touch-icon.png", get(serve_apple_touch_icon))
            .route("/manifest.json", get(serve_manifest))
            .route("/manifest.webmanifest", get(serve_manifest))
            .route("/assets/app.css", get(serve_css))
            .route("/assets/app.js", get(serve_js))
            .route("/health", get(health))
            .route("/api/config", get(get_config))
            .route("/api/stats", get(get_stats))
            .route("/api/status", get(get_status))
            .route("/api/theme", post(post_theme))
            .route("/api/custom-css", post(post_custom_css))
            .route("/api/raw/:file", get(get_raw_file).post(post_raw_file))
            .with_state(app_state);

        let addr = format!("0.0.0.0:{port}");
        let listener = tokio::net::TcpListener::bind(&addr)
            .await
            .expect("bind port");
        eprintln!("rustpage listening on http://{addr}");
        axum::serve(listener, app).await.expect("serve");
    });
}
