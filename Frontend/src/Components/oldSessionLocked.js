import React from "react";
import "./css/closeOldSession.css";
import { useNavigate } from "react-router-dom";

export default function CloseOldSession() {
  const navigate = useNavigate();

  const handleCloseTab = () => {
    navigate("/");
  };

  return (
    <div className="close-tab-page">
      <div className="close-tab-card">
        <div className="warning-icon">⚠️</div>

        <h1>Session Moved</h1>

        <p>Your chat session has been moved to another browser or device.</p>

        <p className="sub-text">
          Kindly close this tab to continue using your new active session.
        </p>

        <button onClick={handleCloseTab}> Home</button>
      </div>
    </div>
  );
}
