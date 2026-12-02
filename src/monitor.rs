use crate::config::{load_docker_hosts, load_services, load_settings};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tokio::sync::RwLock;

#[derive(Debug, Clone, Serialize)]
pub struct ServiceStatus {
    pub status: String, // up | down | starting | unknown
    pub latency_ms: Option<u64>,
    pub detail: Option<String>,
}

#[derive(Debug, Deserialize)]
struct DockerContainerInfo {
    #[serde(rename = "Names")]
    names: Vec<String>,
    #[serde(rename = "State")]
    state: String,
    #[serde(rename = "Status")]
    status: String,
}

async fn check_http(client: &reqwest::Client, url: &str) -> ServiceStatus {
    let start = Instant::now();
    match client.get(url).send().await {
        Ok(resp) => {
            let ms = start.elapsed().as_millis() as u64;
            let code = resp.status().as_u16();
            // 2xx, 3xx, 401, 403 all mean service is alive
            let up = code < 500 && code != 404;
            ServiceStatus {
                status: if up { "up".into() } else { "down".into() },
                latency_ms: Some(ms),
                detail: Some(format!("HTTP {code}")),
            }
        }
        Err(_) => ServiceStatus {
            status: "down".into(),
            latency_ms: None,
            detail: Some("Unreachable".into()),
        },
    }
}

async fn fetch_docker_states(
    client: &reqwest::Client,
    host: &str,
    port: u16,
) -> HashMap<String, (String, String)> {
    let mut map = HashMap::new();
    let url = format!("http://{}:{}/containers/json?all=1", host, port);
    let Ok(resp) = client.get(&url).send().await else {
        return map;
    };
    let Ok(list) = resp.json::<Vec<DockerContainerInfo>>().await else {
        return map;
    };
    for c in list {
        for raw_name in c.names {
            let clean = raw_name.trim_start_matches('/').to_string();
            map.insert(clean, (c.state.clone(), c.status.clone()));
        }
    }
    map
}

pub fn spawn_monitor_loop(
    config_dir: PathBuf,
    status_map: Arc<RwLock<HashMap<String, ServiceStatus>>>,
) {
    tokio::spawn(async move {
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(4))
            .danger_accept_invalid_certs(true)
            .redirect(reqwest::redirect::Policy::limited(3))
            .build()
            .expect("http client");

        loop {
            let settings = load_settings(&config_dir);
            let groups = load_services(&config_dir, &settings);
            let docker_hosts = load_docker_hosts(&config_dir);

            // Fetch Docker containers for each configured docker host
            let mut docker_cache: HashMap<String, HashMap<String, (String, String)>> =
                HashMap::new();
            for (hname, dh) in &docker_hosts {
                let states = fetch_docker_states(&client, &dh.host, dh.port).await;
                docker_cache.insert(hname.clone(), states);
            }

            let mut tasks = Vec::new();
            for g in groups {
                for svc in g.services {
                    if let (Some(srv), Some(cname)) = (svc.server.clone(), svc.container.clone()) {
                        let st = docker_cache
                            .get(&srv)
                            .and_then(|m| m.get(&cname))
                            .cloned();
                        let result = match st {
                            Some((state, detail)) => {
                                let mapped = if state == "running" {
                                    if detail.contains("unhealthy") {
                                        "down"
                                    } else if detail.contains("starting") {
                                        "starting"
                                    } else {
                                        "up"
                                    }
                                } else {
                                    "down"
                                };
                                ServiceStatus {
                                    status: mapped.into(),
                                    latency_ms: None,
                                    detail: Some(detail),
                                }
                            }
                            None => ServiceStatus {
                                status: "down".into(),
                                latency_ms: None,
                                detail: Some("Not found".into()),
                            },
                        };
                        tasks.push(tokio::spawn(async move { (svc.id, result) }));
                    } else if let Some(url) = svc.site_monitor.clone() {
                        let c = client.clone();
                        let id = svc.id;
                        tasks.push(tokio::spawn(async move {
                            let res = check_http(&c, &url).await;
                            (id, res)
                        }));
                    }
                }
            }

            let mut next = HashMap::new();
            for t in tasks {
                if let Ok((id, st)) = t.await {
                    next.insert(id, st);
                }
            }

            {
                let mut guard = status_map.write().await;
                *guard = next;
            }

            tokio::time::sleep(Duration::from_secs(15)).await;
        }
    });
}
