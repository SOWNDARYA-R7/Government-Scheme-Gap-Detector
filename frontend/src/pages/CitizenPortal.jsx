import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  FolderCheck,
  Bell
} from "lucide-react";
import Navbar from "../components/common/Navbar";
import Sidebar from "../components/common/Sidebar";
import Footer from "../components/common/Footer";
import { useAuth } from "../context/useAuth";

const CITIZEN_NAV_ITEMS = [
  { to: "/citizen/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/citizen/screener", label: "Check Scheme Eligibility", icon: ClipboardList },
  { to: "/citizen/applications", label: "My Applications", icon: FolderCheck },
  { to: "/citizen/notifications", label: "Notifications", icon: Bell }
];

export default function CitizenPortal() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/citizen/login");
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Navbar
        showMenuButton
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />

      <div className="portal-shell">
        <Sidebar
          portalLabel="Citizen Portal"
          items={CITIZEN_NAV_ITEMS}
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
