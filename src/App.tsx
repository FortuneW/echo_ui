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
    <div style={{ padding: "20px", minHeight: "100vh", backgroundColor: "#d4edda", color: "#2d3748", overflow: "hidden" }}>
      <div style={{ 
        position: "absolute", 
        top: "10px", 
        right: "20px", 
        display: "flex", 
        gap: "8px",
        zIndex: 1000
      }}>
        <div 
          style={{ 
            width: "12px", 
            height: "12px", 
            borderRadius: "50%", 
            backgroundColor: status === "failed" ? "#ff5f56" : "#4d4d4d",
            boxShadow: status === "failed" ? "0 0 8px #ff5f56" : "none",
            transition: "all 0.3s ease"
          }} 
        />
        <div 
          style={{ 
            width: "12px", 
            height: "12px", 
            borderRadius: "50%", 
            backgroundColor: blink && status === "running" ? "#ffbd2e" : "#4d4d4d",
            boxShadow: blink && status === "running" ? "0 0 8px #ffbd2e" : "none",
            animation: blink && status === "running" ? "blink 1s infinite" : "none",
            transition: "all 0.3s ease"
          }} 
        />
        <div 
          style={{ 
            width: "12px", 
            height: "12px", 
            borderRadius: "50%", 
            backgroundColor: status === "success" ? "#27c93f" : "#4d4d4d",
            boxShadow: status === "success" ? "0 0 8px #27c93f" : "none",
            transition: "all 0.3s ease"
          }} 
        />
      </div>
      
      <style>
        {`
          @keyframes blink {
            0%, 50% { opacity: 1; }
            51%, 100% { opacity: 0.3; }
          }
        `}
      </style>
      
      <div style={{ margin: 0, paddingTop: "30px", fontFamily: "monospace", fontSize: "14px" }}>
        {output ? (
          <ReactMarkdown 
            remarkPlugins={[remarkGfm, remarkHighlight]}
            components={{
              code(props) {
                const { children, className, ...rest } = props;
                const isInline = !className;
                return (
                  <code {...rest} className={className} style={{
                    backgroundColor: "#2d2d2d",
                    padding: isInline ? "2px 4px" : "16px",
                    borderRadius: "4px",
                    display: isInline ? "inline" : "block",
                    overflowX: "auto",
                    fontFamily: "'Courier New', monospace",
                    fontSize: "13px",
                    lineHeight: "1.5"
                  }}>
                    {children}
                  </code>
                );
              },
              pre(props) {
                return <pre style={{ margin: "8px 0", padding: 0, backgroundColor: "transparent" }} {...props} />;
              }
            }}
          >
            {output}
          </ReactMarkdown>
        ) : (
          <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
            Waiting for command output...
          </pre>
        )}
      </div>
    </div>
  );
}

export default App;
