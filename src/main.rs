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
const FAVICON_SVG: &str = include_str!("../static/favicon.svg");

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

async fn index() -> Html<&'static str> {
    Html(INDEX_HTML)
}

async fn serve_css() -> impl IntoResponse {
    (
        [(header::CONTENT_TYPE, "text/css; charset=utf-8")],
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
        ],
        APP_JS,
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

async fn serve_manifest(State(state): State<AppState>) -> impl IntoResponse {
    let settings = config::load_settings(&state.config_dir);
    let theme = config::load_theme(&state.config_dir);
    let manifest = serde_json::json!({
        "name": settings.title,
        "short_name": settings.title,
        "start_url": "/",
        "display": "standalone",
        "background_color": theme.bg_color,
        "theme_color": theme.bg_color,
        "icons": [
            { "src": "/favicon.svg", "sizes": "any", "type": "image/svg+xml" }
        ]
    });
    (
        [(header::CONTENT_TYPE, "application/manifest+json")],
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
            .route("/favicon.svg", get(serve_favicon))
            .route("/favicon.ico", get(serve_favicon))
            .route("/manifest.json", get(serve_manifest))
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
