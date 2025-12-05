import { useState, useEffect } from "react";
import { listen, emit } from "@tauri-apps/api/event";
import { marked } from "marked";
import { markedHighlight } from "marked-highlight";
import hljs from "highlight.js";
import "highlight.js/styles/github-dark.css";
import "./App.css";

marked.use(
  {
    gfm: true,
    breaks: true,
    pedantic: false,
  },
  markedHighlight({
    highlight(code: string) {
      return hljs.highlightAuto(code).value;
    }
  })
);

function App() {
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState<"idle" | "running" | "success" | "failed">("idle");
  const [blink, setBlink] = useState(false);
  const [renderedHtml, setRenderedHtml] = useState("");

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

    document.addEventListener("contextmenu", handleContextMenu);

    // Notify backend that frontend is ready
    Promise.all([unlistenPromise, statusPromise]).then(() => {
      emit("frontend-ready").catch(err => console.error("Failed to emit frontend-ready:", err));
    });

    return () => {
      unlistenPromise.then(unlisten => unlisten());
      statusPromise.then(unlisten => unlisten());
      document.removeEventListener("contextmenu", handleContextMenu);
    };
  }, []);

  useEffect(() => {
    if (output) {
      const result = marked.parse(output);
      if (typeof result === 'string') {
        setRenderedHtml(result);
      } else {
        result.then(html => {
          setRenderedHtml(html);
        }).catch((err: Error) => {
          console.error("Failed to parse markdown:", err);
          setRenderedHtml("");
        });
      }
    }
  }, [output]);

  return (
    <div style={{ padding: "20px", minHeight: "100vh", backgroundColor: "#1e1e1e", color: "#d4d4d4", overflow: "hidden" }}>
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
        {renderedHtml ? (
          <div dangerouslySetInnerHTML={{ __html: renderedHtml }} />
        ) : (
          <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
            {output || "Waiting for command output..."}
          </pre>
        )}
      </div>
    </div>
  );
}

export default App;
