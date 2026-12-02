import "./css/loader.css";

export default function SessionLoader() {
  return (
    <div className="session-loader">
      <div className="loader-card">
        <div className="loader-spinner"></div>
        <h2>Securing your session...</h2>
        <p>Please wait a moment.</p>
      </div>
    </div>
  );
}
