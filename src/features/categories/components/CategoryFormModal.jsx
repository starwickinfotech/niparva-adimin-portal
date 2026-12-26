import React, { useEffect, useState } from "react";
import { X, FolderPlus } from "lucide-react";

const emptyForm = {
  name: "",
  slug: "",
  parent_id: "",
  description: "",
  image_url: "",
  sort_order: 0,
  status: "ACTIVE",
};

const createSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export default function CategoryFormModal({
  open,
  onClose,
  onSubmit,
  saving,
  category,
  categories,
}) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    if (category) {
      setForm({
        name: category.name || "",
        slug: category.slug || "",
        parent_id: category.parent_id ? String(category.parent_id) : "",
        description: category.description || "",
        image_url: category.image_url || "",
        sort_order: category.sort_order ?? 0,
        status: category.status || "ACTIVE",
      });
    } else {
      setForm(emptyForm);
    }

    setError("");
  }, [open, category]);

  if (!open) return null;

  const handleNameChange = (value) => {
    setForm((previous) => ({
      ...previous,
      name: value,
      slug: category ? previous.slug : createSlug(value),
    }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name.trim() || !form.slug.trim()) {
      setError("Category name and slug are required.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      parent_id: form.parent_id ? Number(form.parent_id) : null,
      description: form.description.trim() || null,
      image_url: form.image_url.trim() || null,
      sort_order: Number(form.sort_order) || 0,
      status: form.status,
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to save category."
      );
    }
  };

  const closeModal = () => {
    if (!saving) onClose();
  };

  const availableParents = categories.filter(
    (item) => String(item.id) !== String(category?.id)
  );

  return (
    <div className="category-modal-overlay" onMouseDown={closeModal}>
      <div
        className="category-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="category-modal-header">
          <div className="category-modal-title">
            <div className="category-modal-icon">
              <FolderPlus size={21} />
            </div>
            <div>
              <h2>{category ? "Edit Category" : "Add Category"}</h2>
              <p>
                {category
                  ? "Update category information."
                  : "Create a new product category."}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="category-close-btn"
            onClick={closeModal}
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="category-modal-body">
            {error && <div className="category-error">{error}</div>}

            <label className="category-field">
              <span>Category Name *</span>
              <input
                value={form.name}
                onChange={(event) => handleNameChange(event.target.value)}
                placeholder="Example: Electronics"
                autoFocus
              />
            </label>

            <label className="category-field">
              <span>Slug *</span>
              <input
                value={form.slug}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    slug: event.target.value
                      .toLowerCase()
                      .trim()
                      .replace(/[^a-z0-9-]/g, "-"),
                  }))
                }
                placeholder="electronics"
              />
              <small>Used in category URLs.</small>
            </label>

            <label className="category-field">
              <span>Parent Category</span>
              <select
                value={form.parent_id}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    parent_id: event.target.value,
                  }))
                }
              >
                <option value="">None (Main Category)</option>
                {availableParents.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="category-field">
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
                placeholder="Enter category description..."
              />
            </label>

            <label className="category-field">
              <span>Image URL</span>
              <input
                value={form.image_url}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    image_url: event.target.value,
                  }))
                }
                placeholder="https://example.com/category.jpg"
              />
            </label>

            <div className="category-form-row">
              <label className="category-field">
                <span>Sort Order</span>
                <input
                  type="number"
                  min="0"
                  value={form.sort_order}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      sort_order: event.target.value,
                    }))
                  }
                />
              </label>

              <label className="category-field">
                <span>Status</span>
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      status: event.target.value,
                    }))
                  }
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </label>
            </div>
          </div>

          <div className="category-modal-footer">
            <button
              type="button"
              className="category-secondary-btn"
              onClick={closeModal}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="category-primary-btn"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : category
                ? "Update Category"
                : "Create Category"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}