
import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Tag,
  Pencil,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  Ban,
  CheckCircle,
} from "lucide-react";

import AdminLayout from "../../../layouts/AdminLayout";
import brandService from "../services/brandService";
import BrandFormModal from "../components/BrandFormModal";
import "../brands.css";

function extractBrands(response) {
  const root = response?.data ?? response;

  if (Array.isArray(root)) {
    return { items: root, pagination: null };
  }

  const items =
    root?.brands ??
    root?.items ??
    root?.data?.brands ??
    root?.data?.items ??
    [];

  return {
    items: Array.isArray(items) ? items : [],
    pagination:
      root?.pagination ??
      root?.meta ??
      root?.data?.pagination ??
      null,
  };
}

export default function BrandList() {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [selectedBrand, setSelectedBrand] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(null);

  const limit = 10;

  const loadBrands = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await brandService.getAll({
        page,
        limit,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      });

      const result = extractBrands(response);

      setBrands(result.items);

      if (result.pagination) {
        setTotal(
          Number(
            result.pagination.total ??
              result.pagination.totalItems ??
              result.items.length
          )
        );

        setTotalPages(
          Number(
            result.pagination.totalPages ??
              result.pagination.pages ??
              1
          )
        );
      } else {
        setTotal(result.items.length);
        setTotalPages(1);
      }
    } catch (err) {
      setBrands([]);
      setError(
        err.response?.data?.message || "Unable to load brands."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadBrands, 300);

    return () => clearTimeout(timer);
  }, [loadBrands]);

  const openCreate = () => {
    setSelectedBrand(null);
    setModalMode("create");
    setModalOpen(true);
  };

  const openView = async (brand) => {
    try {
      setError("");

      const response = await brandService.getById(brand.id);

      const data =
        response?.data?.brand ??
        response?.data ??
        response;

      setSelectedBrand(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load brand details."
      );
      return;
    }

    setModalMode("view");
    setModalOpen(true);
  };

  const openEdit = async (brand) => {
    try {
      setError("");

      const response = await brandService.getById(brand.id);

      const data =
        response?.data?.brand ??
        response?.data ??
        response;

      setSelectedBrand(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load brand details."
      );
      return;
    }

    setModalMode("edit");
    setModalOpen(true);
  };

  const handleSave = async (payload) => {
    try {
      setSaving(true);

      if (modalMode === "edit" && selectedBrand) {
        await brandService.update(selectedBrand.id, payload);
      } else {
        await brandService.create(payload);
      }

      setModalOpen(false);
      setSelectedBrand(null);

      await loadBrands();
    } catch (err) {
      window.alert(
        err.response?.data?.message || "Unable to save brand."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (brand) => {
    const nextStatus =
      brand.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    if (
      !window.confirm(
        `Change "${brand.name}" status to ${nextStatus}?`
      )
    ) {
      return;
    }

    try {
      setActionLoading(String(brand.id));

      await brandService.updateStatus(brand.id, nextStatus);

      await loadBrands();
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
          "Unable to update brand status."
      );
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (brand) => {
    if (
      !window.confirm(
        `Are you sure you want to delete "${brand.name}"?`
      )
    ) {
      return;
    }

    try {
      setActionLoading(String(brand.id));

      await brandService.delete(brand.id);

      await loadBrands();
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
          "Unable to delete brand."
      );
    } finally {
      setActionLoading(null);
    }
  };

  const activeCount = brands.filter(
    (item) => item.status === "ACTIVE"
  ).length;

  const inactiveCount = brands.filter(
    (item) => item.status === "INACTIVE"
  ).length;

  return (
    <AdminLayout>
      <div className="brands-page">

        {/* Page Header */}
        <div className="brands-page-header">
          <div>
            <h1>Brands</h1>
            <p>Manage your store brands and their information.</p>
          </div>

          <button
            className="brand-btn brand-btn-primary"
            onClick={openCreate}
          >
            <Plus size={18} />
            Add Brand
          </button>
        </div>

        {/* Statistics */}
        <div className="brand-stats-grid">

          <div className="brand-stat-card">
            <div className="brand-stat-icon">
              <Tag size={21} />
            </div>
            <div>
              <span>Total Brands</span>
              <strong>{total}</strong>
            </div>
          </div>

          <div className="brand-stat-card">
            <div className="brand-stat-icon brand-stat-active">
              <CheckCircle size={21} />
            </div>
            <div>
              <span>Active on Page</span>
              <strong>{activeCount}</strong>
            </div>
          </div>

          <div className="brand-stat-card">
            <div className="brand-stat-icon brand-stat-inactive">
              <Ban size={21} />
            </div>
            <div>
              <span>Inactive on Page</span>
              <strong>{inactiveCount}</strong>
            </div>
          </div>

        </div>

        {/* Brand Table */}
        <div className="brands-table-card">

          <div className="brands-toolbar">
            <div>
              <h2>All Brands</h2>
              <p>Manage brand details and visibility.</p>
            </div>

            <div className="brands-filters">

              <div className="brand-search">
                <Search size={17} />

                <input
                  placeholder="Search brands..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <select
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
                className="brand-refresh-btn"
                onClick={loadBrands}
                disabled={loading}
                title="Refresh"
              >
                <RefreshCw size={17} />
              </button>

            </div>
          </div>

          {error && (
            <div className="brand-error">
              {error}
            </div>
          )}

          <div className="brands-table-wrapper">
            <table className="brands-table">

              <thead>
                <tr>
                  <th>BRAND</th>
                  <th>SLUG</th>
                  <th>DESCRIPTION</th>
                  <th>STATUS</th>
                  <th>CREATED DATE</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="brand-empty">
                      Loading brands...
                    </td>
                  </tr>
                ) : brands.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="brand-empty">
                      No brands found.
                    </td>
                  </tr>
                ) : (
                  brands.map((brand) => (
                    <tr key={brand.id}>

                      <td>
                        <div className="brand-name-cell">

                          <div className="brand-table-placeholder">
                            {brand.logo_url ? (
                              <img
                                src={brand.logo_url}
                                alt={brand.name}
                                className="brand-table-logo"
                              />
                            ) : (
                              <Tag size={18} />
                            )}
                          </div>

                          <strong>{brand.name}</strong>
                        </div>
                      </td>

                      <td>{brand.slug || "—"}</td>

                      <td className="brand-description-cell">
                        {brand.description || "—"}
                      </td>

                      <td>
                        <button
                          className={`brand-status ${
                            brand.status === "ACTIVE"
                              ? "brand-status-active"
                              : "brand-status-inactive"
                          }`}
                          onClick={() => handleStatus(brand)}
                          disabled={
                            actionLoading === String(brand.id)
                          }
                        >
                          {brand.status || "UNKNOWN"}
                        </button>
                      </td>

                      <td>
                        {brand.created_at
                          ? new Date(
                              brand.created_at
                            ).toLocaleDateString()
                          : "—"}
                      </td>

                      <td>
                        <div className="brand-actions">

                          <button
                            title="View"
                            onClick={() => openView(brand)}
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            title="Edit"
                            onClick={() => openEdit(brand)}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            title="Delete"
                            className="brand-delete-action"
                            onClick={() => handleDelete(brand)}
                            disabled={
                              actionLoading === String(brand.id)
                            }
                          >
                            <Trash2 size={16} />
                          </button>

                        </div>
                      </td>

                    </tr>
                  ))
                )}
              </tbody>

            </table>
          </div>

          {/* Pagination */}
          <div className="brands-pagination">

            <span>
              Showing {brands.length} of {total} brands
            </span>

            <div className="brand-pagination-controls">

              <button
                onClick={() =>
                  setPage((value) => Math.max(1, value - 1))
                }
                disabled={page <= 1 || loading}
              >
                <ChevronLeft size={17} />
              </button>

              <span>
                {page} / {totalPages}
              </span>

              <button
                onClick={() =>
                  setPage((value) =>
                    Math.min(totalPages, value + 1)
                  )
                }
                disabled={page >= totalPages || loading}
              >
                <ChevronRight size={17} />
              </button>

            </div>
          </div>

        </div>
      </div>

      {/* Brand Modal */}
      <BrandFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setSelectedBrand(null);
        }}
        onSubmit={handleSave}
        initialData={selectedBrand}
        mode={modalMode}
        loading={saving}
      />

    </AdminLayout>
  );
}
