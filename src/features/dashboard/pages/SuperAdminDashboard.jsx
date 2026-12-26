import React from "react";
import {
  Package,
  ShoppingCart,
  Users,
  IndianRupee,
} from "lucide-react";
import AdminLayout from "../../../layouts/AdminLayout";

const stats = [
  { title: "Total Products", value: "--", icon: Package },
  { title: "Total Orders", value: "--", icon: ShoppingCart },
  { title: "Total Customers", value: "--", icon: Users },
  { title: "Total Revenue", value: "--", icon: IndianRupee },
];

export default function SuperAdminDashboard() {
  return (
    <AdminLayout>
      <div className="dashboard-heading">
        <h1>Super Admin Dashboard</h1>
        <p>Here's an overview of your e-commerce business.</p>
      </div>

      <div className="dashboard-stats">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div className="stat-card" key={item.title}>
              <div>
                <p>{item.title}</p>
                <h2>{item.value}</h2>
              </div>

              <div className="stat-icon">
                <Icon size={22} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="dashboard-panel">
        <h3>Business Overview</h3>
        <p>
          Dashboard statistics and recent activities will appear here
          after connecting the dashboard APIs.
        </p>
      </div>
    </AdminLayout>
  );
}