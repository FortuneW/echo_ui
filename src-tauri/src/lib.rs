use std::process::Stdio;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{Emitter, Listener, Manager};
use tokio::io::AsyncReadExt;
use tokio::process::Command;

#[derive(Clone, Debug)]
enum CommandStatus {
    Idle,
    Running,
    Success,
    Failed,
}

struct AppState {
    command_output: Arc<Mutex<String>>,
    status: Arc<Mutex<CommandStatus>>,
    kill_requested: Arc<Mutex<bool>>,
}

#[tauri::command]
async fn execute_command(app_handle: tauri::AppHandle, command: String) -> Result<(), String> {
    {
        let state = app_handle.state::<AppState>();
        *state.status.lock().unwrap() = CommandStatus::Running;
        *state.kill_requested.lock().unwrap() = false;
        app_handle.emit("command-status", "running").ok();
    }
    
    let mut child = Command::new("sh")
        .arg("-c")
        .arg(&command)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to spawn command: {}", e))?;
    
    let stdout = child.stdout.take().ok_or("Failed to capture stdout")?;
    let stderr = child.stderr.take().ok_or("Failed to capture stderr")?;
    
    let app_handle_clone = app_handle.clone();
    let stdout_handle = tauri::async_runtime::spawn(async move {
        let mut stdout = stdout;
        let mut buffer = Vec::new();
        let mut temp = [0u8; 1024];
        let mut last_send = Instant::now();
        
        loop {
            match stdout.read(&mut temp).await {
                Ok(0) => break,
                Ok(n) => {
                    buffer.extend_from_slice(&temp[..n]);
                    
                    let elapsed = last_send.elapsed();
                    let should_send = buffer.len() >= 100 || elapsed >= Duration::from_millis(50);
                    
                    if should_send && !buffer.is_empty() {
                        let text = String::from_utf8_lossy(&buffer);
                        app_handle_clone.emit("command-output", text.to_string()).ok();
                        buffer.clear();
                        last_send = Instant::now();
                    }
                }
                Err(_) => break,
            }
            
            // Check if kill was requested
            let state = app_handle_clone.state::<AppState>();
            if *state.kill_requested.lock().unwrap() {
                break;
            }
        }
        
        if !buffer.is_empty() {
            let text = String::from_utf8_lossy(&buffer);
            app_handle_clone.emit("command-output", text.to_string()).ok();
        }
    });
    
    let app_handle_clone = app_handle.clone();
    let stderr_handle = tauri::async_runtime::spawn(async move {
        let mut stderr = stderr;
        let mut buffer = Vec::new();
        let mut temp = [0u8; 1024];
        let mut last_send = Instant::now();
        
        loop {
            match stderr.read(&mut temp).await {
                Ok(0) => break,
                Ok(n) => {
                    buffer.extend_from_slice(&temp[..n]);
                    
                    let elapsed = last_send.elapsed();
                    let should_send = buffer.len() >= 100 || elapsed >= Duration::from_millis(50);
                    
                    if should_send && !buffer.is_empty() {
                        let text = String::from_utf8_lossy(&buffer);
                        app_handle_clone.emit("command-output", text.to_string()).ok();
                        buffer.clear();
                        last_send = Instant::now();
                    }
                }
                Err(_) => break,
            }
            
            // Check if kill was requested
            let state = app_handle_clone.state::<AppState>();
            if *state.kill_requested.lock().unwrap() {
                break;
            }
        }
        
        if !buffer.is_empty() {
            let text = String::from_utf8_lossy(&buffer);
            app_handle_clone.emit("command-output", text.to_string()).ok();
        }
    });
    
    let _ = tokio::join!(stdout_handle, stderr_handle);
    
    // Check if kill was requested
    let state = app_handle.state::<AppState>();
    if *state.kill_requested.lock().unwrap() {
        let _ = child.start_kill();
        let _ = child.wait().await;
    } else {
        let status = child.wait().await.map_err(|e| format!("Failed to wait for command: {}", e))?;
        
        let final_status = if status.success() {
            CommandStatus::Success
        } else {
            CommandStatus::Failed
        };
        *state.status.lock().unwrap() = final_status.clone();
        
        let status_str = match final_status {
            CommandStatus::Success => "success",
            CommandStatus::Failed => "failed",
            _ => "idle",
        };
        app_handle.emit("command-status", status_str).ok();
    }
    
    Ok(())
}

#[tauri::command]
fn terminate_command(app_handle: tauri::AppHandle) -> Result<(), String> {
    let state = app_handle.state::<AppState>();
    *state.kill_requested.lock().unwrap() = true;
    *state.status.lock().unwrap() = CommandStatus::Failed;
    app_handle.emit("command-status", "failed").ok();
    
    Ok(())
}

#[tauri::command]
fn exit_app(app_handle: tauri::AppHandle) {
    app_handle.exit(0);
}

#[tauri::command]
fn toggle_maximize(app_handle: tauri::AppHandle) {
    if let Some(window) = app_handle.get_webview_window("main") {
        if window.is_maximized().unwrap_or(false) {
            let _ = window.unmaximize();
        } else {
            let _ = window.maximize();
        }
    }
}

#[tauri::command]
fn get_command_output(state: tauri::State<'_, AppState>) -> String {
    state.command_output.lock().unwrap().clone()
}

#[tauri::command]
fn get_command_status(state: tauri::State<'_, AppState>) -> String {
    let status = state.status.lock().unwrap();
    match *status {
        CommandStatus::Idle => "idle".to_string(),
        CommandStatus::Running => "running".to_string(),
        CommandStatus::Success => "success".to_string(),
        CommandStatus::Failed => "failed".to_string(),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppState {
            command_output: Arc::new(Mutex::new(String::new())),
            status: Arc::new(Mutex::new(CommandStatus::Idle)),
            kill_requested: Arc::new(Mutex::new(false)),
        })
        .invoke_handler(tauri::generate_handler![
            execute_command, 
            get_command_output, 
            get_command_status,
            terminate_command,
            exit_app,
            toggle_maximize
        ])
        .setup(|app| {
            let app_handle = app.handle().clone();
            let app_handle_clone = app_handle.clone();
            
            app_handle.listen("frontend-ready", move |_event| {
                let app_handle = app_handle_clone.clone();
                tauri::async_runtime::spawn(async move {
                    let args: Vec<String> = std::env::args().collect();
                    if args.len() > 1 {
                        let command = args[1..].join(" ");
                        let _ = execute_command(app_handle.clone(), command).await;
                    } else {
                        app_handle.emit("command-output", "No command provided. Usage: ./echo_ui 'command'\n").ok();
                    }
                });
            });
            
            let app_handle_clone2 = app.handle().clone();
            app_handle.listen("terminate-command", move |_event| {
                let app_handle = app_handle_clone2.clone();
                tauri::async_runtime::spawn(async move {
                    let _ = terminate_command(app_handle);
                });
            });
            
            let app_handle_clone3 = app.handle().clone();
            app_handle.listen("exit-app", move |_event| {
                exit_app(app_handle_clone3.clone());
            });
            
            let app_handle_clone4 = app.handle().clone();
            app_handle.listen("toggle-maximize", move |_event| {
                toggle_maximize(app_handle_clone4.clone());
            });
            
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
