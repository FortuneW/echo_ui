import { useState, useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import "./App.css";

function App() {
  const [output, setOutput] = useState("");

  useEffect(() => {
    const unlistenPromise = listen<string>("command-output", (event) => {
      setOutput(prev => prev + event.payload);
    });

    const handleContextMenu = (e: Event) => {
      e.preventDefault();
    };

    document.addEventListener("contextmenu", handleContextMenu);

    return () => {
      unlistenPromise.then(unlisten => unlisten());
      document.removeEventListener("contextmenu", handleContextMenu);
    };
  }, []);

  return (
    <div style={{ padding: "20px", minHeight: "100vh", backgroundColor: "#1e1e1e", color: "#d4d4d4", overflow: "hidden" }}>
      <pre style={{ margin: 0, whiteSpace: "pre-wrap", fontFamily: "monospace", fontSize: "14px", overflow: "visible" }}>
        {output || "Waiting for command output..."}
      </pre>
    </div>
  );
}

export default App;
