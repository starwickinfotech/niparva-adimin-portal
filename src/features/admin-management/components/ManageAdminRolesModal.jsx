
import React, { useCallback, useEffect, useState } from "react";
import { X, ShieldCheck, Plus, Trash2, RefreshCw } from "lucide-react";
import rbacService from "../../roles-permissions/services/rbacService";

function extractRoles(response) {
    const root = response?.data ?? response;
    if (Array.isArray(root)) return root;
    return root?.data ?? root?.roles ?? root?.items ?? [];
}

export default function ManageAdminRolesModal({
    open,
    admin,
    onClose,
    onUpdated,
}) {
    const [roles, setRoles] = useState([]);
    const [assignedRoles, setAssignedRoles] = useState([]);
    const [selectedRoleId, setSelectedRoleId] = useState("");
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadRoles = useCallback(async () => {
        if (!admin?.id) return;

        try {
            setLoading(true);
            setError("");

            const response = await rbacService.getRoles();
            const allRoles = extractRoles(response);

            // Only custom roles can be added or removed here.
            const customRoles = allRoles.filter(
                (role) =>
                    !role.is_system &&
                    !["ADMIN", "SUPER_ADMIN", "CUSTOMER"].includes(role.code)
            );

            setRoles(customRoles);

            console.log("ALL ROLES:", allRoles);
            console.log("CUSTOM ROLES:", customRoles);
            console.log("ADMIN ASSIGNED ROLES:", admin.roles);

            const currentRoles = Array.isArray(admin.roles)
                ? admin.roles.map((role) =>
                    typeof role === "string" ? role : role.code
                )
                : [];

            setAssignedRoles(currentRoles);
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to load roles."
            );
        } finally {
            setLoading(false);
        }
    }, [admin]);

    useEffect(() => {
        if (open) {
            setSuccess("");
            setSelectedRoleId("");
            loadRoles();
        }
    }, [open, loadRoles]);

    if (!open || !admin) return null;

    const availableRoles = roles.filter(
        (role) => !assignedRoles.includes(role.code)
    );

    const handleAssign = async () => {
        if (!selectedRoleId) {
            setError("Please select a role.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            await rbacService.assignRoleToAdmin({
                userId: admin.id,
                roleId: selectedRoleId,
            });

            setSuccess("Role assigned successfully.");
            setSelectedRoleId("");
            await onUpdated?.();
            await loadRoles();
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to assign role."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleRemove = async (role) => {
        if (role.code === "ADMIN") return;

        const confirmed = window.confirm(
            `Remove ${role.name} role from ${admin.name}?`
        );

        if (!confirmed) return;

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            await rbacService.removeRoleFromAdmin(admin.id, role.id);

            setSuccess("Role removed successfully.");
            await onUpdated?.();
            await loadRoles();
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to remove role."
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <div
            className="admin-modal-overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !saving) {
                    onClose();
                }
            }}
        >
            <div
                className="admin-modal"
                onMouseDown={(event) => event.stopPropagation()}
            >
                <div className="admin-modal-header">
                    <div className="admin-modal-title">
                        <div className="admin-modal-icon">
                            <ShieldCheck size={20} />
                        </div>
                        <div>
                            <h2>Manage Roles</h2>
                            <p>{admin.name} · {admin.email}</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="modal-close-btn"
                        onClick={onClose}
                        disabled={saving}
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="admin-modal-body">
                    {error && <div className="admin-form-error">{error}</div>}
                    {success && <div className="rbac-success">{success}</div>}

                    <div className="admin-form-field">
                        <span>Assigned Roles</span>

                        {loading ? (
                            <p>Loading roles...</p>
                        ) : (
                            <div className="admin-assigned-roles">
                                {assignedRoles.map((code) => {
                                    const role = roles.find((item) => item.code === code);
                                    const isDefault = code === "ADMIN";

                                    return (
                                        <div className="admin-assigned-role" key={code}>
                                            <div>
                                                <ShieldCheck size={17} />
                                                <strong>{role?.name || code}</strong>
                                                {isDefault && <small>DEFAULT</small>}
                                            </div>

                                            {!isDefault && role && (
                                                <button
                                                    type="button"
                                                    disabled={saving}
                                                    onClick={() => handleRemove(role)}
                                                    title="Remove role"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="admin-form-field">
                        <span>Assign Additional Role</span>

                        <select
                            value={selectedRoleId}
                            onChange={(event) => {
                                setSelectedRoleId(event.target.value);
                                setError("");
                            }}
                            disabled={loading || saving || availableRoles.length === 0}
                        >
                            <option value="">Select a role</option>
                            {availableRoles.map((role) => (
                                <option key={role.id} value={role.id}>
                                    {role.name} ({role.code})
                                </option>
                            ))}
                        </select>

                        {availableRoles.length === 0 && !loading && (
                            <small>No additional roles available.</small>
                        )}
                    </div>
                </div>

                <div className="admin-modal-footer">
                    <button
                        type="button"
                        className="admin-btn admin-btn-light"
                        onClick={loadRoles}
                        disabled={loading || saving}
                    >
                        <RefreshCw size={15} />
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="admin-btn admin-btn-primary"
                        onClick={handleAssign}
                        disabled={saving || loading || !selectedRoleId}
                    >
                        <Plus size={16} />
                        {saving ? "Saving..." : "Assign Role"}
                    </button>
                </div>
            </div>
        </div>
    );
}
