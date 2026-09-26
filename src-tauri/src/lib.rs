use std::io::{Read, Write};
use std::process::{Child, Command};
use std::sync::{Arc, Mutex};
use std::time::Duration;

#[cfg(windows)]
use std::os::windows::process::CommandExt;

fn resolve_server_binary() -> std::path::PathBuf {
    let current_exe = std::env::current_exe().unwrap_or_default();
    let current_dir = current_exe.parent().unwrap_or_else(|| std::path::Path::new("."));

    let candidate_bundled = current_dir.join("worldara-server.exe");
    if candidate_bundled.exists() {
        return candidate_bundled;
    }

    let candidate_dev = std::path::PathBuf::from("src-tauri/bin/worldara-server-x86_64-pc-windows-msvc.exe");
    if candidate_dev.exists() {
        return candidate_dev;
    }

    let candidate_dev_rel = current_dir.join("../../../src-tauri/bin/worldara-server-x86_64-pc-windows-msvc.exe");
    if candidate_dev_rel.exists() {
        return candidate_dev_rel;
    }

    std::path::PathBuf::from("worldara-server.exe")
}

use tauri::Manager;

fn is_worldara_api_ready(address: &str) -> bool {
    let Ok(mut stream) = std::net::TcpStream::connect(address) else {
        return false;
    };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(250)));
    if stream
        .write_all(b"GET /health HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n")
        .is_err()
    {
        return false;
    }
    let mut response = String::new();
    stream.read_to_string(&mut response).is_ok() && response.contains("world-codex-api")
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let child_handle: Arc<Mutex<Option<Child>>> = Arc::new(Mutex::new(None));
    let child_for_setup = Arc::clone(&child_handle);
    let child_for_exit = Arc::clone(&child_handle);

    let app = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(main_window) = app.get_webview_window("main") {
                let _ = main_window.show();
                let _ = main_window.unminimize();
                let _ = main_window.set_focus();
            }
        }))
        .setup(move |app_handle| {
            let server_path = resolve_server_binary();

            let data_dir = app_handle.path().app_data_dir().unwrap_or_else(|_| {
                std::env::temp_dir().join("Worldara")
            });
            let _ = std::fs::create_dir_all(&data_dir);
            let log_dir = data_dir.join("logs");
            let _ = std::fs::create_dir_all(&log_dir);

            let port: u16 = if std::net::TcpListener::bind("127.0.0.1:4000").is_ok() {
                4000
            } else {
                std::net::TcpListener::bind("127.0.0.1:0")
                    .map(|l| l.local_addr().map(|a| a.port()).unwrap_or(4000))
                    .unwrap_or(4000)
            };

            let mut cmd = Command::new(&server_path);
            cmd.current_dir(&data_dir);
            cmd.env("WORLD_CODEX_DATA_DIR", &data_dir);
            cmd.env("API_PORT", port.to_string());
            if let Ok(file) = std::fs::OpenOptions::new()
                .create(true)
                .append(true)
                .open(log_dir.join("desktop-server.log"))
            {
                if let Ok(err_file) = file.try_clone() {
                    cmd.stdout(std::process::Stdio::from(file));
                    cmd.stderr(std::process::Stdio::from(err_file));
                }
            }
            #[cfg(windows)]
            cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW

            match cmd.spawn() {
                Ok(child) => {
                    if let Ok(mut lock) = child_for_setup.lock() {
                        *lock = Some(child);
                    }

                    // Wait for backend port to become available
                    let target_addr = format!("127.0.0.1:{}", port);
                    let mut server_ready = false;
                    for _ in 0..60 {
                        if is_worldara_api_ready(&target_addr) {
                            server_ready = true;
                            break;
                        }
                        std::thread::sleep(Duration::from_millis(100));
                    }

                    if let Some(main_window) = app_handle.get_webview_window("main") {
                        let script = if server_ready {
                            format!("window.__WORLDARA_PORT__ = {};", port)
                        } else {
                            "window.__WORLDARA_STARTUP_ERROR__ = 'Worldara local API did not become ready';".to_string()
                        };
                        let _ = main_window.eval(&script);
                    }
                }
                Err(err) => {
                    eprintln!("[Worldara] Failed to spawn backend server: {:?}", err);
                }
            }

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(move |_app_handle, event| {
        match event {
            tauri::RunEvent::Exit | tauri::RunEvent::ExitRequested { .. } => {
                if let Ok(mut lock) = child_for_exit.lock() {
                    if let Some(mut child) = lock.take() {
                        let _ = child.kill();
                        let _ = child.wait();
                    }
                }
            }
            _ => {}
        }
    });
}
