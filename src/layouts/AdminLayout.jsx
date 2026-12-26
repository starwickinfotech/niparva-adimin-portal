
import React, { useState, useCallback } from "react";

import Sidebar from "../components/common/Sidebar";
import Topbar from "../components/common/Topbar";

import "../styles/admin-layout.css";

export default function AdminLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSidebarToggle = useCallback(() => {
    setCollapsed((previous) => !previous);
  }, []);

  const handleMobileOpen = useCallback(() => {
    setMobileOpen(true);
  }, []);

  const handleMobileClose = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return (
    <div
      className={`admin-layout ${
        collapsed ? "sidebar-collapsed" : ""
      }`}
    >
      <Sidebar
        collapsed={collapsed}
        onToggle={handleSidebarToggle}
        mobileOpen={mobileOpen}
        onClose={handleMobileClose}
      />

      <div className="admin-main">
        <Topbar onMenuClick={handleMobileOpen} />

        <main className="admin-content">
          {children}
        </main>
      </div>
    </div>
  );
}
