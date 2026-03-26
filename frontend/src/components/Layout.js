import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./Layout.css";

const NURSE_NAV = [
  { path: "/nurse", label: "Dashboard", iconType: "grid" },
  { path: "/nurse/emergency", label: "Emergency", iconType: "pulse" },
  { path: "/nurse/inpatients", label: "Inpatients", iconType: "bed" },
];

const DOCTOR_NAV = [
  { path: "/doctor", label: "Dashboard", iconType: "grid" },
];

function NavIcon({ type }) {
  const props = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
  if (type === "grid") return <svg {...props}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>;
  if (type === "pulse") return <svg {...props}><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>;
  if (type === "bed") return <svg {...props}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
  return null;
}

function Layout({ role, userName, onLogout, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = role === "nurse" ? NURSE_NAV : DOCTOR_NAV;

  return (
    <div className="layout-shell">
      {/* Background Orbs */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      {/* Top Navbar */}
      <nav className="top-nav">
        <div className="top-nav-left">
          <button
            className="hamburger-btn"
            onClick={() => setSidebarOpen((p) => !p)}
            aria-label="Toggle sidebar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
          <div className="nav-brand" onClick={() => navigate(role === "nurse" ? "/nurse" : "/doctor")} style={{ cursor: "pointer" }}>
            <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" width="32" height="32">
              <rect x="18" y="4" width="12" height="30" rx="3" fill="#0084FF" />
              <rect x="6" y="12" width="36" height="12" rx="3" fill="#0084FF" />
              <ellipse cx="36" cy="38" rx="6" ry="3" fill="none" stroke="#0084FF" strokeWidth="1.5" />
              <ellipse cx="36" cy="42" rx="6" ry="3" fill="none" stroke="#0084FF" strokeWidth="1.5" />
            </svg>
            <span className="brand-text">Apex Health</span>
          </div>
        </div>
        <div className="top-nav-right">
          <div className="nav-user-info">
            <span className="nav-user-role">{role === "nurse" ? "Nurse" : "Dr."}</span>
            <span className="nav-user-name">{userName}</span>
          </div>
          <div className="nav-avatar">{(userName || "U")[0].toUpperCase()}</div>
          <button className="nav-logout-btn" onClick={onLogout}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </nav>

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
        <div className="sidebar-profile">
          <div className="sidebar-avatar">{(userName || "U")[0].toUpperCase()}</div>
          {sidebarOpen && (
            <div className="sidebar-profile-text">
              <span className="sidebar-name">{userName}</span>
              <span className="sidebar-role">{role === "nurse" ? "Registered Nurse" : "Physician"}</span>
            </div>
          )}
        </div>
        <nav className="sidebar-links">
          {navItems.map((item) => (
            <button
              key={item.path}
              className={`sidebar-link ${location.pathname === item.path ? "active" : ""}`}
              onClick={() => navigate(item.path)}
            >
              <NavIcon type={item.iconType} />
              {sidebarOpen && <span>{item.label}</span>}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className={`layout-main ${sidebarOpen ? "with-sidebar" : "no-sidebar"}`}>
        {children}
      </main>
    </div>
  );
}

export default Layout;
