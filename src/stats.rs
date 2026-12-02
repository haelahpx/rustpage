use serde::Serialize;
use std::ffi::CString;
use std::fs;
use std::path::Path;
use std::sync::Arc;
use tokio::sync::RwLock;

#[derive(Debug, Clone, Serialize, Default)]
pub struct DiskStat {
    pub path: String,
    pub label: String,
    pub used_gb: f64,
    pub total_gb: f64,
    pub pct: f32,
}

#[derive(Debug, Clone, Serialize, Default)]
pub struct SystemStats {
    pub cpu_pct: f32,
    pub mem_used_mb: f64,
    pub mem_total_mb: f64,
    pub mem_pct: f32,
    pub swap_used_mb: f64,
    pub swap_total_mb: f64,
    pub swap_pct: f32,
    pub cpu_temp_c: Option<f32>,
    pub load_1m: f32,
    pub uptime_secs: u64,
    pub disks: Vec<DiskStat>,
}

fn read_cpu_times() -> Option<(u64, u64)> {
    let content = fs::read_to_string("/proc/stat").ok()?;
    let line = content.lines().next()?;
    let parts: Vec<u64> = line
        .split_whitespace()
        .skip(1)
        .filter_map(|v| v.parse().ok())
        .collect();
    if parts.len() < 4 {
        return None;
    }
    let idle = parts[3] + parts.get(4).copied().unwrap_or(0);
    let total: u64 = parts.iter().sum();
    Some((idle, total))
}

fn read_meminfo() -> (f64, f64, f32, f64, f64, f32) {
    let Ok(content) = fs::read_to_string("/proc/meminfo") else {
        return (0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
    };
    let mut mem_total = 0u64;
    let mut mem_avail = 0u64;
    let mut swap_total = 0u64;
    let mut swap_free = 0u64;

    for line in content.lines() {
        let mut it = line.split_whitespace();
        let Some(key) = it.next() else { continue };
        let val: u64 = it.next().and_then(|v| v.parse().ok()).unwrap_or(0);
        match key {
            "MemTotal:" => mem_total = val,
            "MemAvailable:" => mem_avail = val,
            "SwapTotal:" => swap_total = val,
            "SwapFree:" => swap_free = val,
            _ => {}
        }
    }

    let mem_used = mem_total.saturating_sub(mem_avail);
    let mem_pct = if mem_total > 0 {
        (mem_used as f32 / mem_total as f32) * 100.0
    } else {
        0.0
    };

    let swap_used = swap_total.saturating_sub(swap_free);
    let swap_pct = if swap_total > 0 {
        (swap_used as f32 / swap_total as f32) * 100.0
    } else {
        0.0
    };

    (
        (mem_used as f64 / 1024.0 * 10.0).round() / 10.0,
        (mem_total as f64 / 1024.0 * 10.0).round() / 10.0,
        (mem_pct * 10.0).round() / 10.0,
        (swap_used as f64 / 1024.0 * 10.0).round() / 10.0,
        (swap_total as f64 / 1024.0 * 10.0).round() / 10.0,
        (swap_pct * 10.0).round() / 10.0,
    )
}

fn read_cpu_temp() -> Option<f32> {
    let dir = Path::new("/sys/class/thermal");
    let entries = fs::read_dir(dir).ok()?;
    let mut preferred: Option<f32> = None;
    let mut fallback: Option<f32> = None;

    for entry in entries.flatten() {
        let name = entry.file_name();
        if !name.to_string_lossy().starts_with("thermal_zone") {
            continue;
        }
        let p = entry.path();
        let ztype = fs::read_to_string(p.join("type"))
            .unwrap_or_default()
            .trim()
            .to_lowercase();
        let Ok(raw_temp) = fs::read_to_string(p.join("temp")) else {
            continue;
        };
        let Ok(mc) = raw_temp.trim().parse::<i64>() else {
            continue;
        };
        if mc <= 0 || mc > 130_000 {
            continue;
        }
        let c = ((mc as f32 / 1000.0) * 10.0).round() / 10.0;
        if ztype.contains("x86_pkg") || ztype.contains("coretemp") || ztype.contains("k10temp") {
            preferred = Some(c);
        } else if fallback.map_or(true, |cur| c > cur) {
            fallback = Some(c);
        }
    }
    preferred.or(fallback)
}

fn read_uptime_and_load() -> (u64, f32) {
    let uptime = fs::read_to_string("/proc/uptime")
        .ok()
        .and_then(|s| s.split_whitespace().next().and_then(|v| v.parse::<f64>().ok()))
        .unwrap_or(0.0) as u64;
    let load = fs::read_to_string("/proc/loadavg")
        .ok()
        .and_then(|s| s.split_whitespace().next().and_then(|v| v.parse::<f32>().ok()))
        .unwrap_or(0.0);
    (uptime, load)
}

fn read_disk(path: &str) -> Option<DiskStat> {
    let c_path = CString::new(path).ok()?;
    let mut vfs: libc::statvfs = unsafe { std::mem::zeroed() };
    let rc = unsafe { libc::statvfs(c_path.as_ptr(), &mut vfs) };
    if rc != 0 || vfs.f_blocks == 0 {
        return None;
    }
    let frsize = vfs.f_frsize as f64;
    let total = (vfs.f_blocks as f64 * frsize) / 1_073_741_824.0;
    let avail = (vfs.f_bavail as f64 * frsize) / 1_073_741_824.0;
    let free = (vfs.f_bfree as f64 * frsize) / 1_073_741_824.0;
    let used = (total - free).max(0.0);
    let pct = if total > 0.0 {
        ((used / (used + avail).max(0.001)) * 100.0) as f32
    } else {
        0.0
    };
    let label = if path == "/" {
        "Root".to_string()
    } else {
        Path::new(path)
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or(path)
            .to_string()
    };
    Some(DiskStat {
        path: path.to_string(),
        label,
        used_gb: (used * 10.0).round() / 10.0,
        total_gb: (total * 10.0).round() / 10.0,
        pct: (pct * 10.0).round() / 10.0,
    })
}

pub fn spawn_stats_loop(state: Arc<RwLock<SystemStats>>, disks_fn: Arc<dyn Fn() -> Vec<String> + Send + Sync>) {
    tokio::spawn(async move {
        let mut prev_cpu = read_cpu_times();
        loop {
            tokio::time::sleep(std::time::Duration::from_secs(2)).await;
            let cur_cpu = read_cpu_times();
            let cpu_pct = match (prev_cpu, cur_cpu) {
                (Some((pi, pt)), Some((ci, ct))) if ct > pt => {
                    let dt = (ct - pt) as f32;
                    let di = ci.saturating_sub(pi) as f32;
                    (((dt - di) / dt) * 100.0 * 10.0).round() / 10.0
                }
                _ => 0.0,
            };
            prev_cpu = cur_cpu;

            let (mem_used_mb, mem_total_mb, mem_pct, swap_used_mb, swap_total_mb, swap_pct) =
                read_meminfo();
            let cpu_temp_c = read_cpu_temp();
            let (uptime_secs, load_1m) = read_uptime_and_load();
            let disk_paths = disks_fn();
            let mut disks = Vec::new();
            for p in disk_paths {
                if let Some(d) = read_disk(&p) {
                    disks.push(d);
                }
            }

            let mut guard = state.write().await;
            *guard = SystemStats {
                cpu_pct,
                mem_used_mb,
                mem_total_mb,
                mem_pct,
                swap_used_mb,
                swap_total_mb,
                swap_pct,
                cpu_temp_c,
                load_1m,
                uptime_secs,
                disks,
            };
        }
    });
}
