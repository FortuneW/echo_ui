import { useState, useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import "./App.css";

function App() {
  const [output, setOutput] = useState("");

  useEffect(() => {
    const unlistenPromise = listen<string>("command-output", (event) => {
      setOutput(prev => prev + event.payload);
    });

    return () => {
      unlistenPromise.then(unlisten => unlisten());
    };
  }, []);

  return (
    <div style={{ padding: "20px", height: "100vh", overflow: "auto", backgroundColor: "#1e1e1e", color: "#d4d4d4" }}>
      <pre style={{ margin: 0, whiteSpace: "pre-wrap", fontFamily: "monospace", fontSize: "14px" }}>
        {output || "Waiting for command output..."}
      </pre>
    </div>
  );
}

export default App;
