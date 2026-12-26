import React from "react";
import { Menu, Bell, LogOut, UserCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Topbar({ onMenuClick }) {
  const { user, roles, logout } = useAuth();
  const navigate = useNavigate();

  const roleName = roles?.some((role) => role.code === "SUPER_ADMIN")
    ? "Super Admin"
    : roles?.some((role) => role.code === "ADMIN")
    ? "Admin"
    : roles?.[0]?.name || "User";

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  return (
    <header className="admin-topbar">
      <div className="topbar-left">
        <button className="mobile-menu-btn" onClick={onMenuClick}>
          <Menu size={22} />
        </button>

        <div>
          <h3>Dashboard</h3>
          <p>Welcome back, {user?.name || "User"}</p>
        </div>
      </div>

      <div className="topbar-right">
        <button className="notification-btn" title="Notifications">
          <Bell size={20} />
          <span className="notification-dot" />
        </button>

        <div className="topbar-profile">
          <div className="profile-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || <UserCircle size={22} />}
          </div>

          <div className="profile-info">
            <strong>{user?.name || "User"}</strong>
            <span>{roleName}</span>
          </div>
        </div>

        <button
          className="logout-btn"
          onClick={handleLogout}
          title="Logout"
        >
          <LogOut size={19} />
        </button>
      </div>
    </header>
  );
}