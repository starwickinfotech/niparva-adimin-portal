import { useEffect, useState } from "react";
import { X } from "lucide-react";

const initialForm = {
  name: "",
  slug: "",
  description: "",
  logo_url: "",
  status: "ACTIVE",
};

const createSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function BrandFormModal({
  open,
  onClose,
  onSubmit,
  initialData = null,
  mode = "create",
  loading = false,
}) {
  const [form, setForm] = useState(initialForm);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const isView = mode === "view";
  const isEdit = mode === "edit";

  useEffect(() => {
    if (!open) return;

    if (initialData) {
      setForm({
        name: initialData.name || "",
        slug: initialData.slug || "",
        description: initialData.description || "",
        logo_url: initialData.logo_url || "",
        status: initialData.status || "ACTIVE",
      });
      setSlugManuallyEdited(true);
    } else {
      setForm(initialForm);
      setSlugManuallyEdited(false);
    }
  }, [open, initialData]);

  if (!open) return null;

  const handleNameChange = (value) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: slugManuallyEdited ? prev.slug : createSlug(value),
    }));
  };

  const handleSlugChange = (value) => {
    setSlugManuallyEdited(true);
    setForm((prev) => ({ ...prev, slug: createSlug(value) }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      alert("Brand name is required");
      return;
    }

    onSubmit({
      name: form.name.trim(),
      slug: form.slug.trim() || createSlug(form.name),
      description: form.description.trim() || null,
      logo_url: form.logo_url.trim() || null,
      ...(isEdit ? { status: form.status } : {}),
    });
  };

  return (
    <div className="brand-modal-overlay" onMouseDown={onClose}>
      <div
        className="brand-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="brand-modal-header">
          <div>
            <h2>
              {isView ? "Brand Details" : isEdit ? "Edit Brand" : "Add Brand"}
            </h2>
            <p>
              {isView
                ? "View brand information"
                : "Enter the brand information below"}
            </p>
          </div>

          <button
            type="button"
            className="brand-icon-button"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="brand-modal-body">
            <div className="brand-form-group">
              <label>Brand Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Enter brand name"
                required
                disabled={isView}
              />
            </div>

            <div className="brand-form-group">
              <label>Slug</label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="brand-slug"
                disabled={isView}
              />
            </div>

            <div className="brand-form-group">
              <label>Logo URL</label>
              <input
                type="url"
                value={form.logo_url}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    logo_url: e.target.value,
                  }))
                }
                placeholder="https://example.com/logo.png"
                disabled={isView}
              />
            </div>

            {form.logo_url && (
              <div className="brand-logo-preview">
                <label>Logo Preview</label>
                <img
                  src={form.logo_url}
                  alt="Brand logo preview"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            )}

            <div className="brand-form-group">
              <label>Description</label>
              <textarea
                rows="4"
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Enter brand description"
                disabled={isView}
              />
            </div>

            {isEdit && (
              <div className="brand-form-group">
                <label>Status</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      status: e.target.value,
                    }))
                  }
                  disabled={isView}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            )}
          </div>

          <div className="brand-modal-footer">
            <button
              type="button"
              className="brand-btn brand-btn-secondary"
              onClick={onClose}
            >
              {isView ? "Close" : "Cancel"}
            </button>

            {!isView && (
              <button
                type="submit"
                className="brand-btn brand-btn-primary"
                disabled={loading}
              >
                {loading
                  ? "Saving..."
                  : isEdit
                    ? "Update Brand"
                    : "Create Brand"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default BrandFormModal;