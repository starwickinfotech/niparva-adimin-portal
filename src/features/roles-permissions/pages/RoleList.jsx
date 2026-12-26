import React, { useCallback, useEffect, useState } from "react";
import { Plus, ShieldCheck, Users, Settings, RefreshCw, Search, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../../layouts/AdminLayout";
import rbacService from "../services/rbacService";
import CreateRoleModal from "../components/CreateRoleModal";
import "../roles-permissions.css";

function getArray(response) {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;

  return (
    data?.roles ??
    data?.items ??
    data?.data?.roles ??
    data?.data?.items ??
    []
  );
}

export default function RoleList() {
  const navigate = useNavigate();

  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadRoles = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await rbacService.getRoles();
      setRoles(getArray(response));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load roles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const handleCreateRole = async (payload) => {
    try {
      setSaving(true);
      await rbacService.createCustomRole(payload);
      setModalOpen(false);
      await loadRoles();
    } catch (err) {
      throw new Error(
        err.response?.data?.message || "Unable to create role."
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredRoles = roles.filter((role) => {
    const searchText = search.toLowerCase();

    return (
      role.name?.toLowerCase().includes(searchText) ||
      role.code?.toLowerCase().includes(searchText)
    );
  });

  return (
    <AdminLayout>
      <div className="rbac-page">
        <div className="rbac-heading">
          <div>
            <h1>Roles & Permissions</h1>
            <p>Manage roles and control access across the platform.</p>
          </div>

          <button
            className="rbac-primary-btn"
            onClick={() => setModalOpen(true)}
          >
            <Plus size={18} />
            Create Role
          </button>
        </div>

        <div className="rbac-stats">
          <div className="rbac-stat-card">
            <div className="rbac-stat-icon blue">
              <ShieldCheck size={22} />
            </div>
            <div>
              <span>Total Roles</span>
              <strong>{roles.length}</strong>
            </div>
          </div>

          <div className="rbac-stat-card">
            <div className="rbac-stat-icon green">
              <Settings size={22} />
            </div>
            <div>
              <span>System Roles</span>
              <strong>{roles.filter((role) => role.is_system).length}</strong>
            </div>
          </div>

          <div className="rbac-stat-card">
            <div className="rbac-stat-icon purple">
              <Users size={22} />
            </div>
            <div>
              <span>Custom Roles</span>
              <strong>{roles.filter((role) => !role.is_system).length}</strong>
            </div>
          </div>
        </div>

        <div className="rbac-card">
          <div className="rbac-toolbar">
            <div>
              <h3>Available Roles</h3>
              <p>Select a role to manage its permissions.</p>
            </div>

            <div className="rbac-search">
              <Search size={17} />
              <input
                placeholder="Search roles..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          {error && <div className="rbac-error">{error}</div>}

          {loading ? (
            <div className="rbac-empty">Loading roles...</div>
          ) : filteredRoles.length === 0 ? (
            <div className="rbac-empty">No roles found.</div>
          ) : (
            <div className="rbac-role-grid">
              {filteredRoles.map((role) => (
                <div className="rbac-role-card" key={role.id}>
                  <div className="rbac-role-top">
                    <div className="rbac-role-icon">
                      <ShieldCheck size={22} />
                    </div>

                    <span className={role.is_system ? "rbac-system" : "rbac-custom"}>
                      {role.is_system ? "SYSTEM ROLE" : "CUSTOM ROLE"}
                    </span>
                  </div>

                  <h3>{role.name}</h3>
                  <span className="rbac-role-code">{role.code}</span>
                  <p>{role.description || "No description provided."}</p>

                  <button
                    className="rbac-manage-btn"
                    onClick={() =>
                      navigate(`/roles-permissions/${role.id}`)
                    }
                  >
                    Manage Permissions
                    <ChevronRight size={17} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="rbac-refresh-row">
            <button onClick={loadRoles} disabled={loading}>
              <RefreshCw size={15} />
              Refresh Roles
            </button>
          </div>
        </div>
      </div>

      <CreateRoleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateRole}
        saving={saving}
      />
    </AdminLayout>
  );
}