import React, { useState } from "react";
import { X, UserPlus, Eye, EyeOff } from "lucide-react";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
};

export default function AdminFormModal({ open, onClose, onSubmit, saving }) {
  const [form, setForm] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleChange = (event) => {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.password) {
      setError("Please fill in all fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError("Enter a valid email address.");
      return;
    }

    if (!/^[0-9]{10}$/.test(form.phone)) {
      setError("Phone number must contain exactly 10 digits.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    try {
      await onSubmit(form);
      setForm(initialForm);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create admin.");
    }
  };

  const closeModal = () => {
    if (saving) return;
    setForm(initialForm);
    setError("");
    onClose();
  };

  return (
    <div className="admin-modal-overlay" onMouseDown={closeModal}>
      <div className="admin-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="admin-modal-header">
          <div className="admin-modal-title">
            <div className="admin-modal-icon">
              <UserPlus size={20} />
            </div>
            <div>
              <h2>Add New Admin</h2>
              <p>Create an administrator account</p>
            </div>
          </div>

          <button type="button" className="modal-close-btn" onClick={closeModal}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="admin-modal-body">
            {error && <div className="admin-form-error">{error}</div>}

            <label className="admin-form-field">
              <span>Full Name <b>*</b></span>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter admin name"
                autoComplete="name"
              />
            </label>

            <label className="admin-form-field">
              <span>Email Address <b>*</b></span>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="admin@example.com"
                autoComplete="email"
              />
            </label>

            <label className="admin-form-field">
              <span>Phone Number <b>*</b></span>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={(e) =>
                  setForm((previous) => ({
                    ...previous,
                    phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                  }))
                }
                placeholder="10-digit mobile number"
                maxLength={10}
                autoComplete="tel"
              />
            </label>

            <label className="admin-form-field">
              <span>Password <b>*</b></span>
              <div className="password-input-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
          </div>

          <div className="admin-modal-footer">
            <button
              type="button"
              className="admin-btn admin-btn-light"
              onClick={closeModal}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="admin-btn admin-btn-primary"
              disabled={saving}
            >
              {saving ? "Creating..." : "Create Admin"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}