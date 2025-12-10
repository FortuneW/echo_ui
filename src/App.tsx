import { useState, useEffect, useRef } from "react";
import { listen, emit } from "@tauri-apps/api/event";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkHighlight from "remark-highlight";

function App() {
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState<"idle" | "running" | "success" | "failed">("idle");
  const [blink, setBlink] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);
  const isAutoScrollEnabled = useRef(true);

  useEffect(() => {
    const unlistenPromise = listen<string>("command-output", (event) => {
      setOutput(prev => prev + event.payload);
      
      // Auto scroll to bottom if enabled
      if (isAutoScrollEnabled.current && outputRef.current) {
        setTimeout(() => {
          if (outputRef.current) {
            outputRef.current.scrollTop = outputRef.current.scrollHeight;
          }
        }, 10);
      }
    });

    const statusPromise = listen<string>("command-status", (event) => {
      const newStatus = event.payload as "idle" | "running" | "success" | "failed";
      setStatus(newStatus);

      if (newStatus === "running") {
        setBlink(true);
      } else {
        setBlink(false);
      }
    });

    const handleContextMenu = (e: Event) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Terminate command and exit app
        emit("terminate-command").catch(err => console.error("Failed to emit terminate-command:", err));
        setTimeout(() => {
          emit("exit-app").catch(err => console.error("Failed to emit exit-app:", err));
        }, 100);
      } else if (e.key === "d" && e.ctrlKey) {
        // Toggle maximize/restore window
        emit("toggle-maximize").catch(err => console.error("Failed to emit toggle-maximize:", err));
      }
    };

    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("keydown", handleKeyDown);

    // Notify backend that frontend is ready
    Promise.all([unlistenPromise, statusPromise]).then(() => {
      emit("frontend-ready").catch(err => console.error("Failed to emit frontend-ready:", err));
    });

    return () => {
      unlistenPromise.then(unlisten => unlisten());
      statusPromise.then(unlisten => unlisten());
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleScroll = () => {
    if (!outputRef.current) return;
    
    const { scrollTop, scrollHeight, clientHeight } = outputRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 50; // 50px threshold
    
    isAutoScrollEnabled.current = isAtBottom;
    setShowScrollButton(!isAtBottom);
  };

  const scrollToBottom = () => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
      isAutoScrollEnabled.current = true;
      setShowScrollButton(false);
    }
  };

  return (
    <div className="container" style={{
      padding: "0",
      height: "100vh",
      maxHeight: "100vh",
      backgroundColor: "#1e1e1e",
      color: "#d4d4d4",
      fontFamily: "system-ui, -apple-system, sans-serif",
      overflow: "hidden",  // This ensures the main container never scrolls
      display: "flex",
      flexDirection: "column"
    }}>
      {/* Top status bar */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "8px 20px",
        backgroundColor: "#252526",
        borderBottom: "1px solid #3c3c3c",
        height: "40px",
        boxSizing: "border-box"
      }}>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          fontSize: "14px",
          color: "#cccccc"
        }}>
          <div
            style={{
              width: "12px",
              height: "12px",
              borderRadius: "50%",
              backgroundColor:
                status === "running" ? (blink ? "#ffbd2e" : "#ff9800") :
                status === "failed" ? "#ff5f56" :
                status === "success" ? "#27c93f" :
                "#5a5a5a",
              boxShadow:
                status === "running" ? `0 0 6px ${blink ? "rgba(255, 189, 46, 0.7)" : "rgba(255, 152, 0, 0.5)"}` :
                status === "failed" ? "0 0 6px rgba(255, 95, 86, 0.5)" :
                status === "success" ? "0 0 6px rgba(39, 201, 63, 0.5)" :
                "none",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              transition: "all 0.3s ease",
              animation: blink && status === "running" ? "blink 1s infinite" : "none"
            }}
          />
          <span>
            {status === "running" ? "Running" : 
             status === "failed" ? "Failed" : 
             status === "success" ? "Success" : 
             "Idle"}
          </span>
        </div>
        
        
      </div>

      <style>
        {`
          html, body {
            margin: 0;
            padding: 0;
            width: 100%;
            height: 100%;
            overflow: hidden;
          }

          @keyframes blink {
            0%, 50% { opacity: 1; }
            51%, 100% { opacity: 0.3; }
          }

          ::-webkit-scrollbar {
            width: 8px;
          }

          ::-webkit-scrollbar-track {
            background: #252526;
          }

          ::-webkit-scrollbar-thumb {
            background: #454545;
            border-radius: 4px;
          }

          ::-webkit-scrollbar-thumb:hover {
            background: #555;
          }

          @media (max-width: 768px) {
            .container {
              padding: 0;
            }

            .output-area {
              padding: 8px;
              font-size: 13px;
              margin-top: 25px;
            }
          }

          @media (max-width: 480px) {
            .container {
              padding: 0;
            }

            .output-area {
              padding: 6px;
              font-size: 12px;
              margin-top: 20px;
            }
          }
        `}
      </style>

      <div 
        ref={outputRef}
        className="output-area" 
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "15px",
          backgroundColor: "#2d2d2d",
          fontFamily: "'Courier New', monospace",
          fontSize: "14px",
          lineHeight: "1.6",
          margin: "15px",
          marginTop: "0",
          minHeight: 0,
          overflowX: "hidden",
          borderRadius: "6px",
          position: "relative"
        }}
        onScroll={handleScroll}
      >
        {output ? (
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkHighlight]}
            components={{
              code(props) {
                const { children, className, ...rest } = props;
                const isInline = !className;
                return (
                  <code {...rest} className={className} style={{
                    backgroundColor: isInline ? "#3c3c3c" : "transparent",
                    padding: isInline ? "2px 6px" : "12px",
                    borderRadius: "4px",
                    display: isInline ? "inline" : "block",
                    overflowX: "auto",
                    fontFamily: "'Courier New', monospace",
                    fontSize: "13px",
                    lineHeight: "1.5",
                    color: isInline ? "#d7ba7d" : "#d4d4d4",
                    margin: isInline ? "0 2px" : "12px 0"
                  }}>
                    {children}
                  </code>
                );
              },
              pre(props) {
                return <pre style={{
                  margin: "12px 0",
                  padding: "12px",
                  backgroundColor: "#252525",
                  borderRadius: "4px",
                  overflowX: "auto",
                  whiteSpace: "pre",
                  border: "1px solid #3c3c3c"
                }} {...props} />;
              },
              p: ({node, ...props}) => <p style={{ margin: "12px 0", lineHeight: "1.7" }} {...props} />,
              h1: ({node, ...props}) => <h1 style={{ 
                margin: "24px 0 16px 0", 
                fontSize: "24px", 
                color: "#ffffff",
                borderBottom: "1px solid #3c3c3c",
                paddingBottom: "8px"
              }} {...props} />,
              h2: ({node, ...props}) => <h2 style={{ 
                margin: "20px 0 12px 0", 
                fontSize: "20px", 
                color: "#ffffff",
                borderBottom: "1px solid #3c3c3c",
                paddingBottom: "6px"
              }} {...props} />,
              h3: ({node, ...props}) => <h3 style={{ 
                margin: "16px 0 8px 0", 
                fontSize: "18px", 
                color: "#ffffffdd",
                paddingLeft: "8px",
                borderLeft: "2px solid #4ec9b0"
              }} {...props} />,
              a: ({node, ...props}) => <a style={{ 
                color: "#4ec9b0",
                textDecoration: "underline",
                textDecorationColor: "rgba(78, 201, 176, 0.3)"
              }} {...props} />,
              ul: ({node, ...props}) => <ul style={{ 
                paddingLeft: "24px", 
                margin: "12px 0",
                listStyleType: "disc"
              }} {...props} />,
              ol: ({node, ...props}) => <ol style={{ 
                paddingLeft: "24px", 
                margin: "12px 0" 
              }} {...props} />,
              li: ({node, ...props}) => <li style={{ 
                margin: "6px 0",
                lineHeight: "1.6"
              }} {...props} />,
              blockquote: ({node, ...props}) => <blockquote style={{
                margin: "16px 0",
                padding: "12px 20px",
                borderLeft: "4px solid #3c3c3c",
                backgroundColor: "#2d2d2d",
                color: "#cccccc",
                borderRadius: "0 4px 4px 0"
              }} {...props} />,
              strong: ({node, ...props}) => <strong style={{ 
                color: "#ffffff",
                fontWeight: "600"
              }} {...props} />,
              em: ({node, ...props}) => <em style={{ 
                color: "#9cdcfe",
                fontStyle: "italic"
              }} {...props} />
            }}
          >
            {output}
          </ReactMarkdown>
        ) : status === "failed" ? (
          <div style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            height: "100%",
            textAlign: "center",
            color: "#888",
            padding: "40px"
          }}>
            <div style={{
              marginBottom: "24px",
              padding: "20px",
              borderLeft: "4px solid #ff5f56",
              backgroundColor: "rgba(255, 95, 86, 0.1)",
              borderRadius: "0 4px 4px 0",
              maxWidth: "600px",
              textAlign: "left"
            }}>
              <h3 style={{ 
                margin: "0 0 12px 0", 
                color: "#ff5f56",
                fontSize: "18px"
              }}>
                Command failed
              </h3>
              <p style={{ 
                margin: "0", 
                color: "#cccccc",
                lineHeight: "1.6"
              }}>
                Check the logs above for details. The backend may have encountered an error.
              </p>
            </div>
            
          </div>
        ) : (
          <div style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            height: "100%",
            textAlign: "center",
            color: "#888",
            padding: "40px"
          }}>
            <h3 style={{ 
              margin: "0 0 16px 0", 
              fontSize: "20px",
              color: "#cccccc"
            }}>
              Waiting for command output…
            </h3>
            <p style={{ 
              margin: "0 0 24px 0", 
              maxWidth: "500px",
              lineHeight: "1.6",
              color: "#999"
            }}>
              The backend is starting. This window will update automatically when command output is available.
            </p>
            <pre style={{ 
              margin: 0, 
              whiteSpace: "pre-wrap", 
              padding: "12px 20px",
              backgroundColor: "#252525",
              borderRadius: "4px",
              fontSize: "13px",
              color: "#aaa"
            }}>
              Status: {status === "running" ? "Running" : "Idle"}
            </pre>
          </div>
        )}
        
        {/* Scroll to bottom button */}
        {showScrollButton && (
          <button
            onClick={scrollToBottom}
            style={{
              position: "absolute",
              bottom: "20px",
              right: "20px",
              padding: "8px 16px",
              backgroundColor: "#4ec9b0",
              color: "#1e1e1e",
              border: "none",
              borderRadius: "4px",
              fontSize: "12px",
              fontWeight: "600",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.3)",
              zIndex: 100,
              transition: "all 0.2s ease"
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#5fd9c0";
              e.currentTarget.style.transform = "translateY(-2px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "#4ec9b0";
              e.currentTarget.style.transform = "translateY(0)";
            }}
          >
            Scroll to latest
          </button>
        )}
      </div>
    </div>
  );
}

export default App;
