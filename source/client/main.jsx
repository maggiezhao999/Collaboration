
import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import "./style.css";

let serverURL;

if (import.meta.env.DEV) {
  serverURL = "ws://127.0.0.1:3000/";
} else {
  serverURL = "wss://collaboration-pusz.onrender.com";
}

function App() {
  const socketRef = useRef(null);
  const backgroundRef = useRef(null);

  const [state, setState] = useState("disconnected");
  const [userCount, setUserCount] = useState(0);
  const [myText, setMyText] = useState("");
  const [otherText, setOtherText] = useState("");
  const [background, setBackground] = useState(null);

  useEffect(() => {
    const socket = new WebSocket(serverURL);
    socketRef.current = socket;

    setState("connecting");

    socket.addEventListener("open", () => {
      setState("connected");
    });

    socket.addEventListener("message", (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "typing") {
          setOtherText(data.text);
        }

        if (data.type === "users") {
          setUserCount(data.count);
        }

        if (data.type === "peer-left") {
          setOtherText("");
        }
      } catch (error) {
        console.error(error);
      }
    });

    socket.addEventListener("close", () => {
      setState("disconnected");
      setUserCount(0);
    });

    socket.addEventListener("error", (error) => {
      console.error(error);
    });

    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (backgroundRef.current) {
        URL.revokeObjectURL(backgroundRef.current);
      }
    };
  }, []);

  function handleTyping(event) {
    const text = event.target.value;
    setMyText(text);

    const socket = socketRef.current;

    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(
        JSON.stringify({
          type: "typing",
          text: text
        })
      );
    }
  }

  function handleBackground(event) {
    const file = event.target.files?.[0];

    if (!file || !file.type.startsWith("image/")) return;

    const imageURL = URL.createObjectURL(file);

    if (backgroundRef.current) {
      URL.revokeObjectURL(backgroundRef.current);
    }

    backgroundRef.current = imageURL;
    setBackground(imageURL);
    event.target.value = "";
  }

  return (
    <div
      className="app"
      style={{
        backgroundImage: background
          ? `url("${background}")`
          : "none"
      }}
    >
      <div className="status">
        <span>
          {state === "connected"
            ? "● connected"
            : "○ " + state}
        </span>
        <span>users: {userCount}</span>
      </div>

      <div className="other-canvas">
        <div className="canvas-label">you</div>
        <div className="other-text">{otherText}</div>
      </div>

      <div className="my-canvas">
        <div className="canvas-label">me</div>
        <textarea
          value={myText}
          onChange={handleTyping}
          placeholder="Start typing..."
          maxLength={5000}
          spellCheck={false}
        />
      </div>

      <label className="upload-button" title="Change background">
        📷
        <input
          type="file"
          accept="image/*"
          onChange={handleBackground}
          hidden
        />
      </label>
    </div>
  );
}

createRoot(document.getElementById("app")).render(<App />);
