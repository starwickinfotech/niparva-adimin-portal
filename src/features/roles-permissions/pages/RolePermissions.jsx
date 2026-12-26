import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ShieldCheck,
  Save,
  RefreshCw,
  Check,
} from "lucide-react";
import AdminLayout from "../../../layouts/AdminLayout";
import rbacService from "../services/rbacService";
import "../roles-permissions.css";

function getData(response) {
  return response?.data ?? response;
}

function getPermissionArray(response) {
  const data = getData(response);

  if (Array.isArray(data)) return data;
  return data?.permissions ?? data?.items ?? data?.data?.permissions ?? [];
}

function getRolePermissionCodes(response) {
  const data = getData(response);
  const permissions = Array.isArray(data)
    ? data
    : data?.permissions ?? data?.role?.permissions ?? [];

  return permissions.map((permission) =>
    typeof permission === "string" ? permission : permission.code
  ).filter(Boolean);
}

export default function RolePermissions() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [role, setRole] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const [rolesResponse, permissionsResponse, rolePermissionsResponse] =
        await Promise.all([
          rbacService.getRoles(),
          rbacService.getPermissions(),
          rbacService.getRolePermissions(id),
        ]);

      const rolesData = getData(rolesResponse);
      const allRoles = Array.isArray(rolesData)
        ? rolesData
        : rolesData?.roles ?? rolesData?.items ?? [];

      const currentRole = allRoles.find(
        (item) => String(item.id) === String(id)
      );

      if (!currentRole) {
        throw new Error("Role not found.");
      }

      setRole(currentRole);
      setPermissions(getPermissionArray(permissionsResponse));
      setSelected(getRolePermissionCodes(rolePermissionsResponse));
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to load permissions.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const togglePermission = (code) => {
    setSelected((previous) =>
      previous.includes(code)
        ? previous.filter((item) => item !== code)
        : [...previous, code]
    );
    setSuccess("");
  };

  const toggleGroup = (groupPermissions) => {
    const codes = groupPermissions.map((item) => item.code);
    const allSelected = codes.every((code) => selected.includes(code));

    setSelected((previous) =>
      allSelected
        ? previous.filter((code) => !codes.includes(code))
        : [...new Set([...previous, ...codes])]
    );
    setSuccess("");
  };

  const handleSave = async () => {
    if (role?.code === "SUPER_ADMIN") return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await rbacService.updateRolePermissions(id, selected);

      setSuccess("Role permissions updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update permissions.");
    } finally {
      setSaving(false);
    }
  };

  const groupedPermissions = permissions.reduce((groups, permission) => {
    const group = permission.code?.split(".")[0] || "other";
    if (!groups[group]) groups[group] = [];
    groups[group].push(permission);
    return groups;
  }, {});

  if (loading) {
    return (
      <AdminLayout>
        <div className="rbac-empty">Loading role permissions...</div>
      </AdminLayout>
    );
  }

  if (!role) {
    return (
      <AdminLayout>
        <div className="rbac-error">{error || "Role not found."}</div>
        <button className="rbac-secondary-btn" onClick={() => navigate("/roles-permissions")}>
          Back to Roles
        </button>
      </AdminLayout>
    );
  }

  const isSuperAdminRole = role.code === "SUPER_ADMIN";

  return (
    <AdminLayout>
      <div className="rbac-page">
        <button
          className="rbac-back-btn"
          onClick={() => navigate("/roles-permissions")}
        >
          <ArrowLeft size={17} />
          Back to Roles
        </button>

        <div className="rbac-heading permission-heading">
          <div>
            <h1>{role.name} Permissions</h1>
            <p>Configure which modules and actions this role can access.</p>
          </div>

          <button
            className="rbac-primary-btn"
            onClick={handleSave}
            disabled={saving || isSuperAdminRole}
          >
            <Save size={17} />
            {saving ? "Saving..." : "Save Permissions"}
          </button>
        </div>

        <div className="rbac-permission-summary">
          <div>
            <span>Role Code</span>
            <strong>{role.code}</strong>
          </div>
          <div>
            <span>Selected Permissions</span>
            <strong>{selected.length}</strong>
          </div>
          <div>
            <span>Available Permissions</span>
            <strong>{permissions.length}</strong>
          </div>
        </div>

        {isSuperAdminRole && (
          <div className="rbac-info">
            Super Admin permissions are protected and cannot be modified here.
          </div>
        )}

        {error && <div className="rbac-error">{error}</div>}
        {success && <div className="rbac-success">{success}</div>}

        <div className="rbac-permission-toolbar">
          <div>
            <h3>Permission Access</h3>
            <p>Select the permissions this role should have.</p>
          </div>

          <button className="rbac-secondary-btn" onClick={loadData}>
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        <div className="rbac-permission-groups">
          {Object.entries(groupedPermissions).map(([group, items]) => {
            const allSelected = items.every((item) =>
              selected.includes(item.code)
            );

            return (
              <section className="rbac-permission-group" key={group}>
                <div className="rbac-group-header">
                  <div>
                    <h3>{group.replace(/_/g, " ").toUpperCase()}</h3>
                    <span>{items.length} permissions</span>
                  </div>

                  <button
                    onClick={() => toggleGroup(items)}
                    disabled={isSuperAdminRole}
                  >
                    {allSelected ? "Deselect All" : "Select All"}
                  </button>
                </div>

                <div className="rbac-permission-list">
                  {items.map((permission) => {
                    const checked = selected.includes(permission.code);

                    return (
                      <label
                        className={`rbac-permission-item ${checked ? "selected" : ""}`}
                        key={permission.code}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={isSuperAdminRole}
                          onChange={() => togglePermission(permission.code)}
                        />

                        <span className="rbac-custom-checkbox">
                          {checked && <Check size={13} />}
                        </span>

                        <span className="rbac-permission-text">
                          <strong>{permission.code}</strong>
                          <small>{permission.description || "No description available."}</small>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {!permissions.length && (
          <div className="rbac-empty">No permissions available.</div>
        )}
      </div>
    </AdminLayout>
  );
}