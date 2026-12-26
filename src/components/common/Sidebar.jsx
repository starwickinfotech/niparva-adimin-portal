
import React from "react";
import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  FolderTree,
  Tags,
  Package,
  Boxes,
  ShoppingCart,
  UserRound,
  CreditCard,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const menuItems = [
  {
    label: "Dashboard",
    path: "/super-admin/dashboard",
    icon: LayoutDashboard,
    permission: "dashboard.view",
    roles: ["SUPER_ADMIN"],
  },
  {
    label: "Dashboard",
    path: "/admin/dashboard",
    icon: LayoutDashboard,
    permission: "dashboard.view",
    roles: ["ADMIN"],
  },
  {
    label: "Admin Management",
    path: "/admins",
    icon: Users,
    permission: "users.view",
  },
  {
    label: "Roles & Permissions",
    path: "/roles-permissions",
    icon: ShieldCheck,
    permission: "roles.manage",
  },
  {
    label: "Categories",
    path: "/categories",
    icon: FolderTree,
    permission: "categories.view",
  },
  {
    label: "Brands",
    path: "/brands",
    icon: Tags,
    permission: "brands.view",
  },
  {
    label: "Products",
    path: "/admin/products",
    icon: Package,
    permission: "products.view",
  },
  {
    label: "Inventory",
    path: "/inventory",
    icon: Boxes,
    permission: "inventory.view",
  },
  {
    label: "Orders",
    path: "/orders",
    icon: ShoppingCart,
    permission: "orders.view_all",
    alternatePermission: "orders.view_assigned",
  },
  {
    label: "Customers",
    path: "/customers",
    icon: UserRound,
    permission: "customers.view",
  },
  {
    label: "Payments",
    path: "/payments",
    icon: CreditCard,
    permission: "payments.view",
  },
  {
    label: "Reports",
    path: "/reports",
    icon: BarChart3,
    permission: "reports.view",
  },
  {
    label: "Settings",
    path: "/settings",
    icon: Settings,
    permission: "settings.manage",
  },
];

export default function Sidebar({
  collapsed,
  onToggle,
  mobileOpen,
  onClose,
}) {
  const { hasPermission, isSuperAdmin, roles } = useAuth();

  const roleCodes = roles?.map((role) => role.code) || [];

  const visibleItems = menuItems.filter((item) => {
    if (
      item.roles &&
      !item.roles.some((role) => roleCodes.includes(role))
    ) {
      return false;
    }

    if (isSuperAdmin) return true;

    const primary = hasPermission(item.permission);

    const alternate = item.alternatePermission
      ? hasPermission(item.alternatePermission)
      : false;

    return primary || alternate;
  });

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={onClose}
        />
      )}

      <aside
        className={`admin-sidebar ${collapsed ? "collapsed" : ""} ${
          mobileOpen ? "mobile-open" : ""
        }`}
      >
        <div className="sidebar-brand">
          <div className="brand-logo">E</div>

          {!collapsed && (
            <div className="brand-info">
              <h2>ECOMMERCE</h2>
              <span>Management Portal</span>
            </div>
          )}

          <button
            className="mobile-close"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-section-label">
          {!collapsed && "MAIN MENU"}
        </div>

        <nav className="sidebar-nav">
          {visibleItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                title={collapsed ? item.label : ""}
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={19} strokeWidth={1.8} />

                {!collapsed && (
                  <span>{item.label}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <button
          className="sidebar-toggle"
          onClick={onToggle}
        >
          {collapsed ? (
            <ChevronRight size={18} />
          ) : (
            <ChevronLeft size={18} />
          )}

          {!collapsed && (
            <span>Collapse Sidebar</span>
          )}
        </button>
      </aside>
    </>
  );
}
