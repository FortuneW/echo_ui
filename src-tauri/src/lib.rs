use std::process::Stdio;
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::Emitter;
use tokio::io::AsyncReadExt;
use tokio::process::Command;

struct AppState {
    command_output: Mutex<String>,
}

#[tauri::command]
async fn execute_command(app_handle: tauri::AppHandle, command: String) -> Result<(), String> {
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
                        app_handle.emit("command-output", text.to_string()).ok();
                        buffer.clear();
                        last_send = Instant::now();
                    }
                }
                Err(_) => break,
            }
        }
        
        if !buffer.is_empty() {
            let text = String::from_utf8_lossy(&buffer);
            app_handle.emit("command-output", text.to_string()).ok();
        }
    });
    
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
        }
        
        if !buffer.is_empty() {
            let text = String::from_utf8_lossy(&buffer);
            app_handle_clone.emit("command-output", text.to_string()).ok();
        }
    });
    
    let _ = tokio::join!(stdout_handle, stderr_handle);
    let _ = child.wait().await;
    
    Ok(())
}

#[tauri::command]
fn get_command_output(state: tauri::State<'_, AppState>) -> String {
    state.command_output.lock().unwrap().clone()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppState {
            command_output: Mutex::new(String::new()),
        })
        .invoke_handler(tauri::generate_handler![execute_command, get_command_output])
        .setup(|app| {
            let app_handle = app.handle().clone();
            
            tauri::async_runtime::spawn(async move {
                let args: Vec<String> = std::env::args().collect();
                if args.len() > 1 {
                    let command = args[1..].join(" ");
                    let _ = execute_command(app_handle.clone(), command).await;
                } else {
                    app_handle.emit("command-output", "No command provided. Usage: ./echo_ui 'command'\n").ok();
                }
            });
            
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
