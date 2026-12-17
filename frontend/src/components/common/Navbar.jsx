import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Menu, LogOut, UserCheck, AlertCircle } from "lucide-react";
import { useAuth } from "../../context/useAuth";

export default function Navbar({ showMenuButton = false, onToggleSidebar }) {
  const { session, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const prevRole = session?.role;
    await logout();
    if (prevRole === "officer" || prevRole === "admin") {
      navigate("/officer/login");
    } else {
      navigate("/citizen/login");
    }
  };

  return (
    <>
      <div className="gov-top-strip">
        <div className="gov-top-strip-left">
          <span>Citizen Welfare Preliminary Screening Portal</span>
        </div>
        <div className="gov-top-strip-right">
          <span>No Aadhaar Required at Preliminary Screening</span>
        </div>
      </div>

      <header className="navbar">
        <div className="navbar-inner">
          <div className="navbar-brand-group">
            {showMenuButton && (
              <button
                type="button"
                className="navbar-menu-btn"
                onClick={onToggleSidebar}
                aria-label="Toggle navigation menu"
              >
                <Menu size={22} />
              </button>
            )}

            <Link
              to="/"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                textDecoration: "none",
                color: "inherit"
              }}
            >
              <div className="navbar-emblem" aria-hidden="true">
                <ShieldCheck size={24} />
              </div>
              <div className="navbar-title-wrap">
                <p className="navbar-title">Eligibility Screener</p>
                <p className="navbar-subtitle">
                  Citizen Welfare Screening &amp; Officer Verification
                </p>
              </div>
            </Link>
          </div>

          <nav className="navbar-actions" aria-label="Portal header actions">
            {session ? (
              <>
                <span
                  className={`session-pill ${
                    session.authMode === "verified" ? "verified" : ""
                  }`}
                >
                  {session.authMode === "verified" ? (
                    <UserCheck size={15} />
                  ) : (
                    <AlertCircle size={15} />
                  )}
                  {session.authMode === "verified"
                    ? `${session.role === "officer" ? "Officer" : "Citizen"} Verified`
                    : `${session.role === "officer" ? "Officer" : "Citizen"} (Unauthenticated Mode)`}
                </span>

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleLogout}
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/citizen/login" className="btn btn-outline btn-sm">
                  Citizen Login
                </Link>
                <Link to="/officer/login" className="btn btn-primary btn-sm">
                  Officer Login
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
    </>
  );
}
