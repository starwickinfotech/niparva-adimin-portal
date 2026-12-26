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

export default function AdminDashboard() {
  return (
    <AdminLayout>
      <div className="dashboard-heading">
        <h1>Admin Dashboard</h1>
        <p>Welcome to your e-commerce management dashboard.</p>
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
          Dashboard information will be displayed based on your assigned
          permissions.
        </p>
      </div>
    </AdminLayout>
  );
}