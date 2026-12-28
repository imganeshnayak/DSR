export default function LoadingScreen({
  title = 'Loading workspace...',
  subtitle = 'Please wait while we fetch the latest records.',
  fullPage = false,
}) {
  return (
    <div
      className={`loading-screen${fullPage ? ' full-page' : ''}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="loading-card">
        <div className="loading-spinner" aria-hidden="true" />
        <p className="loading-title">{title}</p>
        {subtitle && <p className="loading-sub">{subtitle}</p>}
      </div>
    </div>
  );
}
