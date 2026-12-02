import "./css/offlinePage.css";

export default function OfflinePage() {
  return (
    <div className="offline-container">
      <div className="offline-card">
        <div className="offline-icon">📡</div>

        <h1>You're Offline</h1>

        <p>
          It looks like your internet connection has been lost. Please reconnect
          to continue chatting.
        </p>

        <div className="offline-loader">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    </div>
  );
}
