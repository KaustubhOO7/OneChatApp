export default function Skleton() {
  return (
    <div className="message-loading">
      {/* incoming message */}
      <div className="skeleton-bubble incoming">
        <div className="skeleton-text long"></div>
        <div className="skeleton-time"></div>
      </div>

      {/* outgoing message */}
      <div className="skeleton-bubble outgoing">
        <div className="skeleton-text short"></div>
        <div className="skeleton-time"></div>
      </div>
    </div>
  );
}
