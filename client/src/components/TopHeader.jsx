import { useLocation } from 'react-router-dom';

const PAGE_TITLES = {
  '/': 'Dashboard',
  '/clients': 'Client List',
  '/client-entry': 'Client Entry',
  '/new-work': 'New Work Entry',
  '/fees': 'Fees Pending',
  '/staff': 'Staff',
};

export default function TopHeader({ user, searchQuery, onSearchChange }) {
  const { pathname } = useLocation();
  if (pathname !== '/') return null;
  const title = PAGE_TITLES[pathname] || 'Dashboard';
  const roleLabel = user?.role === 'staff' ? 'Staff View' : 'Admin View';
  const userLabel = user?.name ? `${user.name} • ${roleLabel}` : roleLabel;
  const dateStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <header className="top-header">
      <div className="top-header-left">
        <h1 className="top-header-title">{title}</h1>
        <p className="top-header-date">{dateStr}</p>
      </div>
      <div className="top-header-right">
        <div className="top-search-wrap">
          <span className="material-symbols-outlined top-search-icon" aria-hidden="true">search</span>
          <input
            type="search"
            className="top-search-input"
            placeholder="Search client, job, or ref..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search client, job, or ref"
          />
        </div>
        <button type="button" className="top-icon-btn" aria-label="Notifications" title="Notifications">
          <span className="material-symbols-outlined" aria-hidden="true">notifications</span>
        </button>
        <div className="top-user-pill">
          <span className="top-user-avatar" aria-hidden="true">
            <span className="material-symbols-outlined">person</span>
          </span>
          <span className="top-user-name">{userLabel}</span>
        </div>
      </div>
    </header>
  );
}
