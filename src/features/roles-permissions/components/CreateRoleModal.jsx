import React, { useState } from "react";
import { X, ShieldPlus } from "lucide-react";

export default function CreateRoleModal({ open, onClose, onSubmit, saving }) {
  const [form, setForm] = useState({
    code: "",
    name: "",
    description: "",
  });

  const [error, setError] = useState("");

  if (!open) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.code.trim() || !form.name.trim()) {
      setError("Role code and role name are required.");
      return;
    }

    const payload = {
      code: form.code.trim().toUpperCase().replace(/\s+/g, "_"),
      name: form.name.trim(),
      description: form.description.trim() || null,
    };

    try {
      await onSubmit(payload);
      setForm({ code: "", name: "", description: "" });
      setError("");
    } catch (err) {
      setError(err.message || "Unable to create role.");
    }
  };

  const handleClose = () => {
    if (saving) return;
    setForm({ code: "", name: "", description: "" });
    setError("");
    onClose();
  };

  return (
    <div className="rbac-modal-overlay" onMouseDown={handleClose}>
      <div className="rbac-modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="rbac-modal-header">
          <div className="rbac-modal-title">
            <div className="rbac-modal-icon">
              <ShieldPlus size={21} />
            </div>
            <div>
              <h2>Create Custom Role</h2>
              <p>Define a new role for your team.</p>
            </div>
          </div>

          <button className="rbac-close-btn" onClick={handleClose}>
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="rbac-modal-body">
            {error && <div className="rbac-error">{error}</div>}

            <label className="rbac-field">
              <span>Role Name *</span>
              <input
                value={form.name}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    name: event.target.value,
                  }))
                }
                placeholder="Example: Product Manager"
              />
            </label>

            <label className="rbac-field">
              <span>Role Code *</span>
              <input
                value={form.code}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    code: event.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9_]/g, "_"),
                  }))
                }
                placeholder="Example: PRODUCT_MANAGER"
              />
              <small>Use uppercase letters, numbers and underscores.</small>
            </label>

            <label className="rbac-field">
              <span>Description</span>
              <textarea
                rows="3"
                value={form.description}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    description: event.target.value,
                  }))
                }
                placeholder="Describe this role's responsibilities..."
              />
            </label>
          </div>

          <div className="rbac-modal-footer">
            <button
              type="button"
              className="rbac-secondary-btn"
              onClick={handleClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="rbac-primary-btn"
              disabled={saving}
            >
              {saving ? "Creating..." : "Create Role"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}