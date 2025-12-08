import { useState, useEffect } from "react";
import { listen, emit } from "@tauri-apps/api/event";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkHighlight from "remark-highlight";

function App() {
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState<"idle" | "running" | "success" | "failed">("idle");
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const unlistenPromise = listen<string>("command-output", (event) => {
      setOutput(prev => prev + event.payload);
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
      {/* Status indicator positioned with respect to the full window */}
      <div style={{
        position: "absolute",
        top: "10px",  /* Moved up from 15px */
        left: "20px",
        zIndex: 1000,
        padding: "6px",  /* Reduced from 8px */
        borderRadius: "6px",  /* Reduced from 8px */
        backgroundColor: "rgba(30, 30, 30, 0.8)",
        backdropFilter: "blur(4px)"
      }}>
        <div
          title={status === "running" ? "Running" : status === "failed" ? "Failed" : status === "success" ? "Success" : "Idle"}
          style={{
            width: "14px",  /* Reduced from 16px */
            height: "14px",  /* Reduced from 16px */
            borderRadius: "50%",
            backgroundColor:
              status === "running" ? (blink ? "#ffbd2e" : "#ff9800") :
              status === "failed" ? "#ff5f56" :
              status === "success" ? "#27c93f" :
              "#5a5a5a",
            boxShadow:
              status === "running" ? `0 0 8px ${blink ? "rgba(255, 189, 46, 0.7)" : "rgba(255, 152, 0, 0.5)"}` :
              status === "failed" ? "0 0 8px rgba(255, 95, 86, 0.5)" :
              status === "success" ? "0 0 8px rgba(39, 201, 63, 0.5)" :
              "none",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            transition: "all 0.3s ease",
            animation: blink && status === "running" ? "blink 1s infinite" : "none"
          }}
        />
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

      <div className="output-area" style={{
        flex: 1,
        overflowY: "auto",
        padding: "15px",
        backgroundColor: "#2d2d2d",
        fontFamily: "'Courier New', monospace",
        fontSize: "14px",
        lineHeight: "1.6",
        marginTop: "40px",  // Adjusted to account for repositioned status indicator
        marginLeft: "15px",
        marginRight: "15px",
        marginBottom: "15px",
        minHeight: 0,  /* This ensures flex child can shrink */
        overflowX: "hidden",  /* Prevent horizontal scrollbar on container */
        borderRadius: "6px"  /* Slight rounding for visual appeal */
      }}>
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
                    padding: isInline ? "4px 8px" : "16px",
                    borderRadius: "4px",
                    display: isInline ? "inline" : "block",
                    overflowX: isInline ? "auto" : "auto",  // Allow horizontal scrolling for code blocks
                    fontFamily: "'Courier New', monospace",
                    fontSize: "13px",
                    lineHeight: "1.5",
                    color: isInline ? "#d7ba7d" : "#d4d4d4"
                  }}>
                    {children}
                  </code>
                );
              },
              pre(props) {
                return <pre style={{
                  margin: "8px 0",
                  padding: "16px",
                  backgroundColor: "#252525",
                  borderRadius: "4px",
                  overflowX: "auto",  // Allow horizontal scrolling for long lines
                  whiteSpace: "pre"
                }} {...props} />;
              },
              p: ({node, ...props}) => <p style={{ margin: "8px 0" }} {...props} />,
              h1: ({node, ...props}) => <h1 style={{ margin: "16px 0", fontSize: "24px", color: "#ffffff" }} {...props} />,
              h2: ({node, ...props}) => <h2 style={{ margin: "14px 0", fontSize: "20px", color: "#ffffff" }} {...props} />,
              h3: ({node, ...props}) => <h3 style={{ margin: "12px 0", fontSize: "18px", color: "#ffffffdd" }} {...props} />,
              a: ({node, ...props}) => <a style={{ color: "#4ec9b0" }} {...props} />,
              ul: ({node, ...props}) => <ul style={{ paddingLeft: "24px", margin: "8px 0" }} {...props} />,
              ol: ({node, ...props}) => <ol style={{ paddingLeft: "24px", margin: "8px 0" }} {...props} />,
              li: ({node, ...props}) => <li style={{ margin: "4px 0" }} {...props} />,
              blockquote: ({node, ...props}) => <blockquote style={{
                margin: "8px 0",
                padding: "8px 16px",
                borderLeft: "3px solid #3c3c3c",
                backgroundColor: "#2d2d2d",
                color: "#cccccc"
              }} {...props} />,
              strong: ({node, ...props}) => <strong style={{ color: "#ffffff" }} {...props} />,
              em: ({node, ...props}) => <em style={{ color: "#9cdcfe" }} {...props} />
            }}
          >
            {output}
          </ReactMarkdown>
        ) : (
          <div style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            height: "100%",
            textAlign: "center",
            color: "#888",
            fontStyle: "italic"
          }}>
            <pre style={{ margin: 0, whiteSpace: "pre-wrap", padding: "20px" }}>
              Waiting for command output...
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
