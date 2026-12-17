import { NavLink } from "react-router-dom";
import { LogOut, X } from "lucide-react";

export default function Sidebar({
  portalLabel,
  items,
  isOpen,
  onClose,
  onLogout
}) {
  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? "open" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className={`sidebar ${isOpen ? "open" : ""}`} aria-label={portalLabel}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "4px 8px 8px"
          }}
        >
          <span className="sidebar-section-label" style={{ padding: 0 }}>
            {portalLabel}
          </span>
          {isOpen && (
            <button
              type="button"
              className="navbar-menu-btn"
              onClick={onClose}
              aria-label="Close navigation menu"
              style={{ display: "inline-flex", width: 34, height: 34 }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav style={{ display: "flex", flexDirection: "column", gap: "4px", flex: 1 }}>
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
              >
                {Icon && <Icon size={18} aria-hidden="true" />}
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "12px" }}>
          <button
            type="button"
            onClick={onLogout}
            className="sidebar-link"
            style={{
              width: "100%",
              background: "transparent",
              cursor: "pointer",
              textAlign: "left"
            }}
          >
            <LogOut size={18} aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
