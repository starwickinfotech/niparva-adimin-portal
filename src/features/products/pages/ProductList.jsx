
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Plus,
  Search,
  RefreshCw,
  Package,
  CheckCircle,
  Ban,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
} from "lucide-react";

import AdminLayout from "../../../layouts/AdminLayout";
import api from "../../../lib/axios";
import productService from "../services/productService";
import "../products.css";

const LIMIT = 10;

const STATUSES = [
  "DRAFT",
  "ACTIVE",
  "INACTIVE",
  "ARCHIVED",
];

function getProductImage(product) {
  const images = product?.product_images || [];

  return (
    images.find((image) => image.is_primary)?.image_url ||
    images[0]?.image_url ||
    null
  );
}

function getImageUrl(imageUrl) {
  if (!imageUrl) return "";

  if (/^https?:\/\//i.test(imageUrl)) {
    return imageUrl;
  }

  const baseURL = api.defaults.baseURL || "";
  const origin = baseURL.replace(/\/api\/v1\/?$/, "").replace(/\/$/, "");

  return `${origin}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
}

function getDefaultVariant(product) {
  const variants = product?.product_variants || [];

  return (
    variants.find((variant) => variant.is_default) ||
    variants[0] ||
    null
  );
}

function formatPrice(value) {
  if (value === null || value === undefined) return "—";

  return Number(value).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN");
}

export default function ProductList() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [actionLoading, setActionLoading] = useState(null);

const loadProducts = useCallback(async () => {
  try {
    setLoading(true);
    setError("");

    const response = await productService.getAll({
      page,
      limit: LIMIT,
      search: search.trim() || undefined,
      status: statusFilter || undefined,
    });

    console.log("PRODUCT LIST API RESPONSE:", response);

    // productService already returns axios response.data
    const result = response?.data;

    const items = Array.isArray(result?.items)
      ? result.items
      : [];

    console.log("PRODUCT LIST ITEMS:", items);
    console.log("PRODUCT PAGINATION:", result?.pagination);

    setProducts(items);

    setTotal(Number(result?.pagination?.total || 0));

    setTotalPages(
      Math.max(1, Number(result?.pagination?.totalPages || 1))
    );

  } catch (err) {
    console.error("PRODUCT LIST ERROR:", err);
    console.error("PRODUCT LIST ERROR RESPONSE:", err.response?.data);

    setProducts([]);
    setTotal(0);
    setTotalPages(1);

    setError(
      err.response?.data?.message ||
      "Unable to load products."
    );
  } finally {
    setLoading(false);
  }
}, [page, search, statusFilter]);
  useEffect(() => {
    const timer = setTimeout(loadProducts, 300);

    return () => clearTimeout(timer);
  }, [loadProducts]);

  const handleStatus = async (product) => {
    const nextStatus =
      product.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    if (
      !window.confirm(
        `Change "${product.name}" status to ${nextStatus}?`
      )
    ) {
      return;
    }

    try {
      setActionLoading(String(product.id));

      await productService.updateStatus(
        product.id,
        nextStatus
      );

      await loadProducts();
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
          "Unable to update product status."
      );
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (product) => {
    if (
      !window.confirm(
        `Are you sure you want to archive "${product.name}"?`
      )
    ) {
      return;
    }

    try {
      setActionLoading(String(product.id));

      await productService.delete(product.id);

      await loadProducts();
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
          "Unable to archive product."
      );
    } finally {
      setActionLoading(null);
    }
  };

  const activeCount = products.filter(
    (item) => item.status === "ACTIVE"
  ).length;

  const inactiveCount = products.filter(
    (item) => item.status === "INACTIVE"
  ).length;

  const draftCount = products.filter(
    (item) => item.status === "DRAFT"
  ).length;

  return (
    <AdminLayout>
      <div className="products-page">

        {/* Header */}
        <div className="products-page-header">
          <div>
            <div className="products-breadcrumb">
              Catalogue <span>/</span> Products
            </div>

            <h1>Products</h1>
            <p>
              Manage your products, pricing, variants and visibility.
            </p>
          </div>

          <button
            className="product-btn product-btn-primary"
            onClick={() => navigate("/admin/products/create")}
          >
            <Plus size={18} />
            Add Product
          </button>
        </div>

        {/* Statistics */}
        <div className="product-stats-grid">

          <div className="product-stat-card">
            <div className="product-stat-icon">
              <Package size={21} />
            </div>
            <div>
              <span>Total Products</span>
              <strong>{total}</strong>
            </div>
          </div>

          <div className="product-stat-card">
            <div className="product-stat-icon product-stat-active">
              <CheckCircle size={21} />
            </div>
            <div>
              <span>Active on Page</span>
              <strong>{activeCount}</strong>
            </div>
          </div>

          <div className="product-stat-card">
            <div className="product-stat-icon product-stat-inactive">
              <Ban size={21} />
            </div>
            <div>
              <span>Inactive on Page</span>
              <strong>{inactiveCount}</strong>
            </div>
          </div>

          <div className="product-stat-card">
            <div className="product-stat-icon product-stat-draft">
              <Package size={21} />
            </div>
            <div>
              <span>Drafts on Page</span>
              <strong>{draftCount}</strong>
            </div>
          </div>

        </div>

        {/* Product Table */}
        <div className="products-table-card">

          <div className="products-toolbar">
            <div>
              <h2>All Products</h2>
              <p>View and manage your store products.</p>
            </div>

            <div className="products-filters">

              <div className="product-search">
                <Search size={17} />

                <input
                  placeholder="Search products or SKU..."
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
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <button
                className="product-refresh-btn"
                onClick={loadProducts}
                disabled={loading}
                title="Refresh"
              >
                <RefreshCw size={17} />
              </button>

            </div>
          </div>

          {error && (
            <div className="product-error">
              {error}
              <button onClick={loadProducts}>Retry</button>
            </div>
          )}

          <div className="products-table-wrapper">
            <table className="products-table">

              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>CATEGORY</th>
                  <th>BRAND</th>
                  <th>SKU</th>
                  <th>PRICE</th>
                  <th>STOCK</th>
                  <th>STATUS</th>
                  <th>CREATED DATE</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="9" className="product-empty">
                      Loading products...
                    </td>
                  </tr>
                ) : products.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="product-empty">
                      No products found.
                    </td>
                  </tr>
                ) : (
                  products.map((product) => {
                    const image = getProductImage(product);
                    const variant = getDefaultVariant(product);
                    const stock = variant?.inventory?.available_stock;

                    return (
                      <tr key={product.id}>
                        <td>
                          <div className="product-name-cell">
                            <div className="product-table-image">
                              {image ? (
                                <img
                                  src={getImageUrl(image)}
                                  alt={product.name}
                                />
                              ) : (
                                <ImageIcon size={19} />
                              )}
                            </div>

                            <div>
                              <strong>{product.name}</strong>
                              <small>{product.slug || "—"}</small>
                            </div>
                          </div>
                        </td>

                        <td>
                          {product.categories?.name || "—"}
                        </td>

                        <td>
                          {product.brands?.name || "—"}
                        </td>

                        <td>
                          {variant?.sku || "—"}
                          {product.product_variants?.length > 1 && (
                            <small className="product-variant-count">
                              +{product.product_variants.length - 1} variants
                            </small>
                          )}
                        </td>

                        <td>
                          {formatPrice(
                            variant?.sale_price ?? variant?.price
                          )}
                        </td>

                        <td>
                          {stock ?? "—"}
                        </td>

                        <td>
                          <button
                            className={`product-status product-status-${(
                              product.status || "draft"
                            ).toLowerCase()}`}
                            onClick={() => handleStatus(product)}
                            disabled={
                              actionLoading === String(product.id) ||
                              product.status === "ARCHIVED"
                            }
                            title="Click to toggle Active / Inactive"
                          >
                            {product.status || "UNKNOWN"}
                          </button>
                        </td>

                        <td>{formatDate(product.created_at)}</td>

                        <td>
                          <div className="product-actions">

                            <button
                              title="View"
                              onClick={() =>
                                navigate(`/admin/products/${product.id}`)
                              }
                            >
                              <Eye size={16} />
                            </button>

                            <button
                              title="Edit"
                              onClick={() =>
                                navigate(
                                  `/admin/products/${product.id}/edit`
                                )
                              }
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              title="Archive"
                              className="product-delete-action"
                              onClick={() => handleDelete(product)}
                              disabled={
                                actionLoading === String(product.id)
                              }
                            >
                              <Trash2 size={16} />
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

          {/* Pagination */}
          <div className="products-pagination">

            <span>
              Showing {products.length} of {total} products
            </span>

            <div>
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
    </AdminLayout>
  );
}
