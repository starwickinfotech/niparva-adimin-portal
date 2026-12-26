import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  FolderTree,
  Folder,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
} from "lucide-react";

import AdminLayout from "../../../layouts/AdminLayout";
import categoryService from "../services/categoryService";
import CategoryFormModal from "../components/CategoryFormModal";
import "../categories.css";

function extractCategories(response) {
  const root = response?.data ?? response;

  if (Array.isArray(root)) {
    return { items: root, pagination: null };
  }

  const items =
    root?.categories ??
    root?.items ??
    root?.data?.categories ??
    root?.data?.items ??
    [];

  return {
    items: Array.isArray(items) ? items : [],
    pagination: root?.pagination ?? root?.meta ?? root?.data?.pagination ?? null,
  };
}

export default function CategoryList() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(null);

  const limit = 10;

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await categoryService.getCategories({
        page,
        limit,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      });

      const result = extractCategories(response);
      setCategories(result.items);

      if (result.pagination) {
        setTotal(Number(result.pagination.total ?? result.pagination.totalItems ?? result.items.length));
        setTotalPages(Number(result.pagination.totalPages ?? result.pagination.pages ?? 1));
      } else {
        setTotal(result.items.length);
        setTotalPages(1);
      }
    } catch (err) {
      setCategories([]);
      setError(err.response?.data?.message || "Unable to load categories.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadCategories, 300);
    return () => clearTimeout(timer);
  }, [loadCategories]);

  const openCreate = () => {
    setEditingCategory(null);
    setModalOpen(true);
  };

  const openEdit = async (category) => {
    try {
      setError("");
      const response = await categoryService.getCategoryById(category.id);
      const data = response?.data?.category ?? response?.data ?? response;
      setEditingCategory(data);
      setModalOpen(true);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load category details.");
    }
  };

  const handleSave = async (payload) => {
    try {
      setSaving(true);

      if (editingCategory) {
        await categoryService.updateCategory(editingCategory.id, payload);
      } else {
        await categoryService.createCategory(payload);
      }

      setModalOpen(false);
      setEditingCategory(null);
      await loadCategories();
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (category) => {
    const nextStatus = category.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    if (!window.confirm(`Change "${category.name}" status to ${nextStatus}?`)) {
      return;
    }

    try {
      setActionLoading(String(category.id));
      await categoryService.updateCategoryStatus(category.id, nextStatus);
      await loadCategories();
    } catch (err) {
      window.alert(err.response?.data?.message || "Unable to update category status.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (category) => {
    if (!window.confirm(`Are you sure you want to delete "${category.name}"?`)) {
      return;
    }

    try {
      setActionLoading(String(category.id));
      await categoryService.deleteCategory(category.id);
      await loadCategories();
    } catch (err) {
      window.alert(err.response?.data?.message || "Unable to delete category.");
    } finally {
      setActionLoading(null);
    }
  };

  const activeCount = categories.filter((item) => item.status === "ACTIVE").length;
  const inactiveCount = categories.filter((item) => item.status === "INACTIVE").length;

  return (
    <AdminLayout>
      <div className="category-page">
        <div className="category-page-heading">
          <div>
            <h1>Categories</h1>
            <p>Organize your products with categories and subcategories.</p>
          </div>

          <button className="category-primary-btn" onClick={openCreate}>
            <Plus size={18} />
            Add Category
          </button>
        </div>

        <div className="category-stats">
          <div className="category-stat-card">
            <div className="category-stat-icon blue"><FolderTree size={21} /></div>
            <div><span>Total on Page</span><strong>{total}</strong></div>
          </div>
          <div className="category-stat-card">
            <div className="category-stat-icon green"><Folder size={21} /></div>
            <div><span>Active on Page</span><strong>{activeCount}</strong></div>
          </div>
          <div className="category-stat-card">
            <div className="category-stat-icon orange"><Folder size={21} /></div>
            <div><span>Inactive on Page</span><strong>{inactiveCount}</strong></div>
          </div>
        </div>

        <div className="category-table-card">
          <div className="category-toolbar">
            <div>
              <h3>All Categories</h3>
              <p>Manage category details and visibility.</p>
            </div>

            <div className="category-actions">
              <div className="category-search">
                <Search size={17} />
                <input
                  placeholder="Search categories..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <select
                className="category-filter"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>

              <button
                className="category-icon-btn"
                onClick={loadCategories}
                disabled={loading}
                title="Refresh"
              >
                <RefreshCw size={17} />
              </button>
            </div>
          </div>

          {error && <div className="category-error">{error}</div>}

          <div className="category-table-scroll">
            <table className="category-table">
              <thead>
                <tr>
                  <th>CATEGORY</th>
                  <th>SLUG</th>
                  <th>PARENT</th>
                  <th>SORT ORDER</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr><td colSpan="6" className="category-empty">Loading categories...</td></tr>
                ) : categories.length === 0 ? (
                  <tr><td colSpan="6" className="category-empty">No categories found.</td></tr>
                ) : (
                  categories.map((category) => (
                    <tr key={category.id}>
                      <td>
                        <div className="category-name-cell">
                          <div className="category-avatar">
                            {category.image_url ? (
                              <img src={category.image_url} alt="" />
                            ) : (
                              <Folder size={18} />
                            )}
                          </div>
                          <strong>{category.name}</strong>
                        </div>
                      </td>
                      <td>{category.slug}</td>
                      <td>{category.parent?.name || category.parent_category?.name || "Main Category"}</td>
                      <td>{category.sort_order ?? 0}</td>
                      <td>
                        <button
                          className={`category-status ${category.status === "ACTIVE" ? "active" : "inactive"}`}
                          onClick={() => handleStatus(category)}
                          disabled={actionLoading === String(category.id)}
                        >
                          {category.status || "UNKNOWN"}
                        </button>
                      </td>
                      <td>
                        <div className="category-row-actions">
                          <button
                            className="category-edit-btn"
                            title="Edit"
                            onClick={() => openEdit(category)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            className="category-delete-btn"
                            title="Delete"
                            disabled={actionLoading === String(category.id)}
                            onClick={() => handleDelete(category)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="category-table-footer">
            <span>Showing {categories.length} of {total} categories</span>
            <div className="category-pagination">
              <button
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1 || loading}
              >
                <ChevronLeft size={17} />
              </button>
              <span>{page} / {totalPages}</span>
              <button
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={page >= totalPages || loading}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <CategoryFormModal
        open={modalOpen}
        category={editingCategory}
        categories={categories}
        saving={saving}
        onClose={() => {
          setModalOpen(false);
          setEditingCategory(null);
        }}
        onSubmit={handleSave}
      />
    </AdminLayout>
  );
}