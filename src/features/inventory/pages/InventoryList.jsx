
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Package,
  Boxes,
  Lock,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  ChevronLeft,
  ChevronRight,
  X,
  Clock,
} from "lucide-react";

import AdminLayout from "../../../layouts/AdminLayout";
import inventoryService from "../services/inventoryService";
import "../inventory.css";
import api from "../../../lib/axios";

const PAGE_LIMIT = 10;


const getImageUrl = (url) => {
  if (!url) return "";

  if (url.startsWith("http")) return url;

  const backendOrigin = (api.defaults.baseURL || "").replace(
    /\/api\/v1\/?$/,
    ""
  );

  return `${backendOrigin}${url.startsWith("/") ? "" : "/"}${url}`;
};

const formatDate = (value) => {
  if (!value) return "-";

  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getStockStatus = (inventory) => {
  const available = Number(inventory?.available_stock ?? 0);
  const reorder = Number(inventory?.reorder_level ?? 0);

  if (available <= 0) {
    return { label: "Out of Stock", className: "out" };
  }

  if (available <= reorder) {
    return { label: "Low Stock", className: "low" };
  }

  return { label: "In Stock", className: "in" };
};

function StockAdjustmentModal({
  selected,
  onClose,
  onSubmit,
  saving,
}) {
  const [direction, setDirection] = useState("IN");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");

  const available = Number(selected?.inventory?.available_stock ?? 0);

  const handleSubmit = (event) => {
    event.preventDefault();

    const qty = Number(quantity);

    if (!Number.isFinite(qty) || qty <= 0) {
      window.alert("Please enter a valid quantity.");
      return;
    }

    if (direction === "OUT" && qty > available) {
      window.alert(`Only ${available} units are available.`);
      return;
    }

    if (!reason.trim()) {
      window.alert("Please enter a reason.");
      return;
    }

    onSubmit({
      direction,
      adjustment_quantity: qty,
      reason: reason.trim(),
      idempotency_key: `INV-${Date.now()}-${selected.id}`,
    });
  };

  return (
    <div className="inventory-modal-backdrop" onClick={onClose}>
      <div
        className="inventory-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="inventory-modal-header">
          <div>
            <h2>Adjust Stock</h2>
            <p>{selected?.productName}</p>
          </div>

          <button className="inventory-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="inventory-selected-info">
          <div>
            <span>Variant</span>
            <strong>{selected?.variantName}</strong>
          </div>
          <div>
            <span>SKU</span>
            <strong>{selected?.sku}</strong>
          </div>
          <div>
            <span>Current Available</span>
            <strong>{available}</strong>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="inventory-form-label">Adjustment Type</label>

          <div className="inventory-direction-options">
            <button
              type="button"
              className={direction === "IN" ? "selected in" : ""}
              onClick={() => setDirection("IN")}
            >
              <ArrowDownToLine size={18} />
              Stock IN
            </button>

            <button
              type="button"
              className={direction === "OUT" ? "selected out" : ""}
              onClick={() => setDirection("OUT")}
            >
              <ArrowUpFromLine size={18} />
              Stock OUT
            </button>
          </div>

          <label className="inventory-form-label" htmlFor="stock-quantity">
            Quantity *
          </label>

          <input
            id="stock-quantity"
            type="number"
            min="0.001"
            step="0.001"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            placeholder="Enter quantity"
            required
          />

          <label className="inventory-form-label" htmlFor="stock-reason">
            Reason *
          </label>

          <textarea
            id="stock-reason"
            rows="3"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={
              direction === "IN"
                ? "Example: Purchase stock received"
                : "Example: Damaged stock removed"
            }
            required
          />

          <div className="inventory-modal-actions">
            <button
              type="button"
              className="inventory-secondary-btn"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className={`inventory-submit-btn ${direction.toLowerCase()}`}
              disabled={saving}
            >
              {saving
                ? "Processing..."
                : direction === "IN"
                ? "Add Stock"
                : "Remove Stock"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MovementHistoryModal({ selected, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response =
        await inventoryService.getMovementHistory(
          selected.productId,
          selected.id,
          { page, limit: 10 }
        );

      const root = response?.data ?? response;

      setItems(root?.items ?? []);
      setTotalPages(Number(root?.pagination?.totalPages ?? 1));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load movement history."
      );
    } finally {
      setLoading(false);
    }
  }, [selected, page]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className="inventory-modal-backdrop" onClick={onClose}>
      <div
        className="inventory-modal inventory-history-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="inventory-modal-header">
          <div>
            <h2>Stock Movement History</h2>
            <p>{selected.productName} · {selected.sku}</p>
          </div>

          <button className="inventory-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {error && <div className="inventory-error">{error}</div>}

        <div className="inventory-history-list">
          {loading ? (
            <div className="inventory-empty">Loading history...</div>
          ) : items.length === 0 ? (
            <div className="inventory-empty">No stock movements found.</div>
          ) : (
            items.map((item) => (
              <div className="inventory-history-item" key={item.id}>
                <div
                  className={`inventory-history-icon ${
                    item.available_delta >= 0 ? "in" : "out"
                  }`}
                >
                  {Number(item.available_delta) >= 0 ? (
                    <ArrowDownToLine size={18} />
                  ) : (
                    <ArrowUpFromLine size={18} />
                  )}
                </div>

                <div className="inventory-history-content">
                  <div className="inventory-history-top">
                    <strong>{item.movement_type.replaceAll("_", " ")}</strong>
                    <strong
                      className={
                        Number(item.available_delta) >= 0
                          ? "text-green"
                          : "text-red"
                      }
                    >
                      {Number(item.available_delta) > 0 ? "+" : ""}
                      {item.available_delta}
                    </strong>
                  </div>

                  <p>{item.reason || "No reason provided"}</p>

                  <div className="inventory-history-meta">
                    <span>
                      By: {item.users?.name || "Unknown"}
                    </span>
                    <span>{formatDate(item.created_at)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="inventory-history-footer">
          <button
            disabled={page <= 1 || loading}
            onClick={() => setPage((value) => value - 1)}
          >
            <ChevronLeft size={17} />
          </button>

          <span>{page} / {totalPages}</span>

          <button
            disabled={page >= totalPages || loading}
            onClick={() => setPage((value) => value + 1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function InventoryList() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState(null);
  const [historySelected, setHistorySelected] = useState(null);

  const loadInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await inventoryService.getProducts({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
      });

      const root = response?.data ?? response;

      setProducts(root?.items ?? []);
      setTotal(Number(root?.pagination?.total ?? 0));
      setTotalPages(Number(root?.pagination?.totalPages ?? 1));
    } catch (err) {
      setProducts([]);
      setError(
        err.response?.data?.message ||
          "Unable to load inventory."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(loadInventory, 300);
    return () => clearTimeout(timer);
  }, [loadInventory]);

  const rows = useMemo(() => {
    return products.flatMap((product) =>
      (product.product_variants || []).map((variant) => ({
        ...variant,
        productId: product.id,
        productName: product.name,
        productImage:
          product.product_images?.find((image) => image.is_primary)
            ?.image_url ||
          product.product_images?.[0]?.image_url ||
          "",
        categoryName: product.categories?.name || "-",
        brandName: product.brands?.name || "-",
        inventory: variant.inventory || {},
      }))
    );
  }, [products]);

  const filteredRows = useMemo(() => {
    if (!stockFilter) return rows;

    return rows.filter((row) => {
      const status = getStockStatus(row.inventory).label;
      return status === stockFilter;
    });
  }, [rows, stockFilter]);

  const stats = useMemo(() => {
    return rows.reduce(
      (result, row) => {
        const available = Number(row.inventory.available_stock ?? 0);
        const reserved = Number(row.inventory.reserved_stock ?? 0);
        const reorder = Number(row.inventory.reorder_level ?? 0);

        result.variants += 1;
        result.available += available;
        result.reserved += reserved;

        if (available <= reorder) result.lowStock += 1;
        if (available <= 0) result.outOfStock += 1;

        return result;
      },
      {
        variants: 0,
        available: 0,
        reserved: 0,
        lowStock: 0,
        outOfStock: 0,
      }
    );
  }, [rows]);

  const handleAdjustment = async (payload) => {
    try {
      setSaving(true);

      await inventoryService.adjustStock(
        selected.productId,
        selected.id,
        payload
      );

      setSelected(null);
      await loadInventory();

      window.alert("Stock adjusted successfully.");
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
          "Unable to adjust stock."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="inventory-page">
        <div className="inventory-heading">
          <div>
            <h1>Inventory Management</h1>
            <p>Track stock levels and manage product inventory.</p>
          </div>

          <button
            className="inventory-refresh-btn"
            onClick={loadInventory}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        <div className="inventory-stats">
          <div className="inventory-stat-card">
            <div className="inventory-stat-icon blue">
              <Package size={21} />
            </div>
            <div>
              <span>Variants on Page</span>
              <strong>{stats.variants}</strong>
            </div>
          </div>

          <div className="inventory-stat-card">
            <div className="inventory-stat-icon green">
              <Boxes size={21} />
            </div>
            <div>
              <span>Available Stock</span>
              <strong>{stats.available}</strong>
            </div>
          </div>

          <div className="inventory-stat-card">
            <div className="inventory-stat-icon purple">
              <Lock size={21} />
            </div>
            <div>
              <span>Reserved Stock</span>
              <strong>{stats.reserved}</strong>
            </div>
          </div>

          <div className="inventory-stat-card">
            <div className="inventory-stat-icon orange">
              <AlertTriangle size={21} />
            </div>
            <div>
              <span>Low / Out of Stock</span>
              <strong>{stats.lowStock}</strong>
            </div>
          </div>
        </div>

        <div className="inventory-table-card">
          <div className="inventory-toolbar">
            <div>
              <h3>Product Stock</h3>
              <p>View and update stock for each product variant.</p>
            </div>

            <div className="inventory-toolbar-actions">
              <div className="inventory-search">
                <Search size={17} />
                <input
                  placeholder="Search product or SKU..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <select
                value={stockFilter}
                onChange={(event) => setStockFilter(event.target.value)}
              >
                <option value="">All Stock</option>
                <option value="In Stock">In Stock</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>
          </div>

          {error && <div className="inventory-error">{error}</div>}

          <div className="inventory-table-scroll">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>SKU / VARIANT</th>
                  <th>AVAILABLE</th>
                  <th>RESERVED</th>
                  <th>REORDER LEVEL</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="inventory-empty">
                      Loading inventory...
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="inventory-empty">
                      No inventory records found.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => {
                    const status = getStockStatus(row.inventory);

                    return (
                      <tr key={row.id}>
                        <td>
                          <div className="inventory-product-cell">
                            <div className="inventory-product-image">
                              {row.productImage ? (
                                <img
                                  src={getImageUrl(row.productImage)}
                                  alt={row.productName}
                                />
                              ) : (
                                <Package size={21} />
                              )}
                            </div>

                            <div>
                              <strong>{row.productName}</strong>
                              <span>{row.brandName}</span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <strong>{row.sku}</strong>
                          <span className="inventory-subtext">
                            {row.variant_name || "Default"}
                          </span>
                        </td>

                        <td>
                          <strong className="inventory-stock-number">
                            {row.inventory.available_stock ?? 0}
                          </strong>
                        </td>

                        <td>{row.inventory.reserved_stock ?? 0}</td>

                        <td>{row.inventory.reorder_level ?? 0}</td>

                        <td>
                          <span className={`inventory-status ${status.className}`}>
                            {status.label}
                          </span>
                        </td>

                        <td>
                          <div className="inventory-row-actions">
                            <button
                              title="Adjust Stock"
                              className="inventory-adjust-btn"
                              onClick={() => setSelected(row)}
                            >
                              <ArrowDownToLine size={16} />
                              Adjust
                            </button>

                            <button
                              title="Movement History"
                              className="inventory-history-btn"
                              onClick={() => setHistorySelected(row)}
                            >
                              <History size={17} />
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

          <div className="inventory-footer">
            <span>
              Showing {filteredRows.length} variants · {total} products
            </span>

            <div className="inventory-pagination">
              <button
                disabled={page <= 1 || loading}
                onClick={() => setPage((value) => value - 1)}
              >
                <ChevronLeft size={17} />
              </button>

              <span>{page} / {totalPages}</span>

              <button
                disabled={page >= totalPages || loading}
                onClick={() => setPage((value) => value + 1)}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>

        <div className="inventory-note">
          <Clock size={16} />
          Stock values are loaded from your product inventory records.
        </div>
      </div>

      {selected && (
        <StockAdjustmentModal
          selected={selected}
          saving={saving}
          onClose={() => !saving && setSelected(null)}
          onSubmit={handleAdjustment}
        />
      )}

      {historySelected && (
        <MovementHistoryModal
          selected={historySelected}
          onClose={() => setHistorySelected(null)}
        />
      )}
    </AdminLayout>
  );
}
