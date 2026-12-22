import { NavLink } from 'react-router-dom';

export default function Sidebar({ user, onExport, onLogout }) {
  const roleLabel = user?.role === 'staff' ? 'Staff View' : 'Principal View';
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="logo" aria-hidden="true">
          <span className="material-symbols-outlined">account_balance</span>
        </div>
        <div>
          <span className="badge-view">{user?.name ? `${user.name} • ${roleLabel}` : roleLabel}</span>
          <p>{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</p>
        </div>
      </div>

      <nav className="tabs" aria-label="Primary navigation">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <span className="material-symbols-outlined" aria-hidden="true">dashboard</span>
          Dashboard
        </NavLink>
        <NavLink to="/clients" className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <span className="material-symbols-outlined" aria-hidden="true">contacts</span>
          Client List
        </NavLink>
        <NavLink to="/client-entry" className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <span className="material-symbols-outlined" aria-hidden="true">person_add</span>
          Client Entry
        </NavLink>
        <NavLink to="/new-work" className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <span className="material-symbols-outlined" aria-hidden="true">add_task</span>
          New Work Entry
        </NavLink>
        <NavLink to="/fees" className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <span className="material-symbols-outlined" aria-hidden="true">account_balance_wallet</span>
          Fees Pending
        </NavLink>
        <NavLink to="/staff" className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <span className="material-symbols-outlined" aria-hidden="true">group</span>
          Staff
        </NavLink>
      </nav>

      <div className="side-actions">
        <button type="button" className="btn btn-secondary" onClick={onExport}>
          <span className="material-symbols-outlined" aria-hidden="true">download</span>
          Export Excel
        </button>
        <button type="button" className="btn btn-ghost" onClick={onLogout}>
          <span className="material-symbols-outlined" aria-hidden="true">logout</span>
          Logout
        </button>
      </div>
    </aside>
  );
}
