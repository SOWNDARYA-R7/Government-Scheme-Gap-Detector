import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, FolderKanban } from "lucide-react";
import Navbar from "../components/common/Navbar";
import Sidebar from "../components/common/Sidebar";
import Footer from "../components/common/Footer";
import { useAuth } from "../context/useAuth";

const OFFICER_NAV_ITEMS = [
  { to: "/officer/dashboard", label: "Officer Dashboard", icon: LayoutDashboard },
  { to: "/officer/applications", label: "Application Management", icon: FolderKanban }
];

export default function OfficerPortal() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/officer/login");
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Navbar
        showMenuButton
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />

      <div className="portal-shell">
        <Sidebar
          portalLabel="Officer Portal"
          items={OFFICER_NAV_ITEMS}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onLogout={handleLogout}
        />

        <div className="portal-main">
          <main className="portal-content">
            <div className="portal-page-container">
              <Outlet />
            </div>
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
}
