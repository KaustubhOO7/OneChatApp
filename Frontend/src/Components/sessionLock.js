import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./css/sessionLock.css";
import API_URL from "../script";

export default function SessionLocked({ email, password }) {
  const [lock, setLock] = useState(false);
  const navigate = useNavigate();

  const handleCloseTab = () => {
    window.location.href = "about:blank";
  };

  const newLogin = async () => {
    try {
      setLock(true);
      const res = await fetch(`${API_URL}/newLogin`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await res.json();
      console.log(data);
      if (res.ok) {
        setTimeout(() => {
          navigate("/home");
        }, 1500);
      }
    } catch (error) {
      console.log("sessionError", error.message);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        backgroundColor: "#111",
        color: "#fff",
        fontFamily: "sans-serif",
      }}
    >
      <h2>🔒 Duplicate Session Detected</h2>
      <p style={{ color: "#aaa" }}>
        You already have an active chat session running in another window.
      </p>
      <button onClick={handleCloseTab} className="session-btn">
        ❌ Close this Window
      </button>

      <button onClick={newLogin} className="session-btn" disabled={lock}>
        {lock ? (
          <span className="session-btn-spinner"></span>
        ) : (
          "✅ Log In Here Instead!"
        )}
      </button>
    </div>
  );
}
