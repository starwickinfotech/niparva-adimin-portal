
import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Users,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  UserCheck,
  Settings2,
} from "lucide-react";

import AdminLayout from "../../../layouts/AdminLayout";
import adminService from "../services/adminService";
import AdminFormModal from "../components/AdminFormModal";
import ManageAdminRolesModal from "../components/ManageAdminRolesModal";
import "../admin-management.css";

function extractAdmins(response) {
  const root = response?.data ?? response;

  if (Array.isArray(root)) {
    return { admins: root, pagination: null };
  }

  const admins =
    root?.admins ??
    root?.items ??
    root?.users ??
    root?.data?.admins ??
    root?.data?.items ??
    [];

  return {
    admins: Array.isArray(admins) ? admins : [],
    pagination:
      root?.pagination ??
      root?.meta ??
      root?.data?.pagination ??
      null,
  };
}

export default function AdminList() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(null);

  const limit = 10;

  const loadAdmins = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await adminService.getAdmins({
        page,
        limit,
        search: search.trim() || undefined,
      });

      const result = extractAdmins(response);
      setAdmins(result.admins);

      const pagination = result.pagination;

      if (pagination) {
        setTotal(
          Number(
            pagination.total ??
            pagination.totalItems ??
            result.admins.length
          )
        );

        setTotalPages(
          Number(pagination.totalPages ?? pagination.pages ?? 1)
        );
      } else {
        setTotal(result.admins.length);
        setTotalPages(1);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load admins."
      );
      setAdmins([]);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(loadAdmins, 300);
    return () => clearTimeout(timer);
  }, [loadAdmins]);

  const handleCreateAdmin = async (payload) => {
    try {
      setSaving(true);

      await adminService.createAdmin(payload);

      setModalOpen(false);
      setPage(1);

      await loadAdmins();
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (admin) => {
    const nextStatus =
      admin.status === "ACTIVE" ? "BLOCKED" : "ACTIVE";

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus === "ACTIVE" ? "activate" : "block"
      } this admin?`
    );

    if (!confirmed) return;

    try {
      setActionLoading(String(admin.id));

      await adminService.updateAdminStatus(
        admin.id,
        nextStatus
      );

      await loadAdmins();
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
        "Unable to update admin status."
      );
    } finally {
      setActionLoading(null);
    }
  };

  const openRoleManager = (admin) => {
    setSelectedAdmin(admin);
    setRoleModalOpen(true);
  };

  const closeRoleManager = () => {
    setRoleModalOpen(false);
    setSelectedAdmin(null);
  };

  const handleRolesUpdated = async () => {
    await loadAdmins();

    // Refresh the selected admin's roles from the updated list.
    setSelectedAdmin((current) => {
      if (!current) return null;

      const updated = admins.find(
        (item) => String(item.id) === String(current.id)
      );

      return updated || current;
    });
  };

  const getInitials = (name) =>
    (name || "A")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");

  return (
    <AdminLayout>
      <div className="admin-page">
        <div className="admin-page-heading">
          <div>
            <h1>Admin Management</h1>
            <p>
              Manage administrator accounts and their access.
            </p>
          </div>

          <button
            className="admin-btn admin-btn-primary"
            onClick={() => setModalOpen(true)}
          >
            <Plus size={18} />
            Add Admin
          </button>
        </div>

        <div className="admin-summary-grid">
          <div className="admin-summary-card">
            <div className="admin-summary-icon blue">
              <Users size={21} />
            </div>
            <div>
              <span>Total Admins</span>
              <strong>{total}</strong>
            </div>
          </div>

          <div className="admin-summary-card">
            <div className="admin-summary-icon green">
              <UserCheck size={21} />
            </div>
            <div>
              <span>Active on This Page</span>
              <strong>
                {admins.filter(
                  (item) => item.status === "ACTIVE"
                ).length}
              </strong>
            </div>
          </div>

          <div className="admin-summary-card">
            <div className="admin-summary-icon purple">
              <ShieldCheck size={21} />
            </div>
            <div>
              <span>Blocked on This Page</span>
              <strong>
                {admins.filter(
                  (item) => item.status === "BLOCKED"
                ).length}
              </strong>
            </div>
          </div>
        </div>

        <div className="admin-table-card">
          <div className="admin-table-toolbar">
            <div>
              <h3>Administrators</h3>
              <p>View and manage all admin accounts.</p>
            </div>

            <div className="admin-table-actions">
              <div className="admin-search">
                <Search size={17} />
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name, email or phone..."
                />
              </div>

              <button
                className="admin-icon-btn"
                onClick={loadAdmins}
                title="Refresh"
                disabled={loading}
              >
                <RefreshCw size={17} />
              </button>
            </div>
          </div>

          {error && (
            <div className="admin-list-error">{error}</div>
          )}

          <div className="admin-table-scroll">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>ADMIN</th>
                  <th>EMAIL</th>
                  <th>PHONE</th>
                  <th>ROLE</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="admin-table-message"
                    >
                      Loading administrators...
                    </td>
                  </tr>
                ) : admins.length === 0 ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="admin-table-message"
                    >
                      No administrators found.
                    </td>
                  </tr>
                ) : (
                  admins.map((admin) => {
                    const roleNames = Array.isArray(admin.roles)
                      ? admin.roles
                          .map((role) =>
                            typeof role === "string"
                              ? role
                              : role.name || role.code
                          )
                          .join(", ")
                      : admin.role?.name ||
                        admin.role?.code ||
                        "Admin";

                    return (
                      <tr key={admin.id}>
                        <td>
                          <div className="admin-user-cell">
                            <div className="admin-user-avatar">
                              {getInitials(admin.name)}
                            </div>
                            <strong>{admin.name}</strong>
                          </div>
                        </td>

                        <td>{admin.email || "—"}</td>
                        <td>{admin.phone || "—"}</td>
                        <td>{roleNames}</td>

                        <td>
                          <span
                            className={`admin-status ${
                              admin.status === "ACTIVE"
                                ? "active"
                                : "blocked"
                            }`}
                          >
                            {admin.status || "UNKNOWN"}
                          </span>
                        </td>

                        <td>
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-action-btn manage-roles-btn"
                              onClick={() =>
                                openRoleManager(admin)
                              }
                              disabled={
                                actionLoading === String(admin.id)
                              }
                            >
                              <Settings2 size={15} />
                              Manage Roles
                            </button>

                            <button
                              type="button"
                              className={`admin-action-btn ${
                                admin.status === "ACTIVE"
                                  ? "block"
                                  : "activate"
                              }`}
                              disabled={
                                actionLoading === String(admin.id)
                              }
                              onClick={() =>
                                handleStatusChange(admin)
                              }
                            >
                              {actionLoading === String(admin.id)
                                ? "Updating..."
                                : admin.status === "ACTIVE"
                                ? "Block"
                                : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="admin-table-footer">
            <span>
              Showing {admins.length} of {total} administrators
            </span>

            <div className="admin-pagination">
              <button
                onClick={() =>
                  setPage((current) =>
                    Math.max(1, current - 1)
                  )
                }
                disabled={page <= 1 || loading}
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>

              <span>
                {page} / {totalPages}
              </span>

              <button
                onClick={() =>
                  setPage((current) =>
                    Math.min(totalPages, current + 1)
                  )
                }
                disabled={page >= totalPages || loading}
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <AdminFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateAdmin}
        saving={saving}
      />

      <ManageAdminRolesModal
        open={roleModalOpen}
        admin={selectedAdmin}
        onClose={closeRoleManager}
        onUpdated={loadAdmins}
      />
    </AdminLayout>
  );
}
