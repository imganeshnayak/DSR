import { useState } from 'react';
import { NavLink } from 'react-router-dom';

export default function Sidebar({ user, onExport, onLogout }) {
  const [open, setOpen] = useState(false);
  const roleLabel = user?.role === 'staff' ? 'Staff View' : 'Admin View';
  const close = () => setOpen(false);

  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={close} aria-hidden="true" />}
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="sidebar-top">
          <div className="brand">
            <div className="logo" aria-hidden="true">
              <span className="material-symbols-outlined">account_balance</span>
            </div>
            <span className="brand-title">AL Shetty Advisories</span>
          </div>
          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">{open ? 'close' : 'menu'}</span>
          </button>
        </div>

        <div className="sidebar-drawer">
          <nav className="tabs" aria-label="Primary navigation">
            <NavLink to="/" end onClick={close} className={({ isActive }) => (isActive ? 'active' : undefined)}>
              <span className="material-symbols-outlined" aria-hidden="true">dashboard</span>
              Dashboard
            </NavLink>
            <NavLink to="/clients" onClick={close} className={({ isActive }) => (isActive ? 'active' : undefined)}>
              <span className="material-symbols-outlined" aria-hidden="true">contacts</span>
              Client List
            </NavLink>
            <NavLink to="/client-entry" onClick={close} className={({ isActive }) => (isActive ? 'active' : undefined)}>
              <span className="material-symbols-outlined" aria-hidden="true">person_add</span>
              Client Entry
            </NavLink>
            <NavLink to="/new-work" onClick={close} className={({ isActive }) => (isActive ? 'active' : undefined)}>
              <span className="material-symbols-outlined" aria-hidden="true">add_task</span>
              New Work Entry
            </NavLink>
            <NavLink to="/fees" onClick={close} className={({ isActive }) => (isActive ? 'active' : undefined)}>
              <span className="material-symbols-outlined" aria-hidden="true">account_balance_wallet</span>
              Fees Pending
            </NavLink>
            {user?.role !== 'staff' && (
              <>
                <NavLink to="/transactions" onClick={close} className={({ isActive }) => (isActive ? 'active' : undefined)}>
                  <span className="material-symbols-outlined" aria-hidden="true">receipt_long</span>
                  Transactions
                </NavLink>
                <NavLink to="/staff" onClick={close} className={({ isActive }) => (isActive ? 'active' : undefined)}>
                  <span className="material-symbols-outlined" aria-hidden="true">group</span>
                  Staff
                </NavLink>
              </>
            )}
          </nav>

          <div className="side-actions">
            <button type="button" className="btn btn-secondary" onClick={() => { close(); onExport(); }}>
              <span className="material-symbols-outlined" aria-hidden="true">download</span>
              Export Excel
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => { close(); onLogout(); }}>
              <span className="material-symbols-outlined" aria-hidden="true">logout</span>
              Logout
            </button>
          </div>
          <div className="sidebar-user-footer">
            <span className="sidebar-user-avatar" aria-hidden="true">
              <span className="material-symbols-outlined">person</span>
            </span>
            <span className="sidebar-user-name">{user?.name ? `${user.name} • ${roleLabel}` : roleLabel}</span>
          </div>
        </div>
      </aside>
    </>
  );
}
