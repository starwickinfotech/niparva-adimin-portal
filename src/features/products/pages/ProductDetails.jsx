
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import AdminLayout from "../../../layouts/AdminLayout";
import api from "../../../lib/axios";
import productService from "../services/productService";

import "./product-details.css";

const emptyForm = {
    name: "",
    slug: "",
    category_id: "",
    brand_id: "",
    short_description: "",
    description: "",
    tax_code: "",
    tax_rate: 0,
    status: "DRAFT",
    is_featured: false,
};

const emptyVariantForm = {
    variant_name: "",
    sku: "",
    barcode: "",
    option1_name: "Size",
    option1_value: "",
    option2_name: "Color",
    option2_value: "",
    option3_name: "",
    option3_value: "",
    price: "",
    sale_price: "",
    cost_price: "",
    weight_grams: "",
    opening_stock: 0,
    reorder_level: 0,
    status: "ACTIVE",
};

const extractItems = (response) => {
    const candidates = [
        response?.data?.data?.items,
        response?.data?.items,
        response?.data?.data,
        response?.data,
        response?.items,
        response,
    ];

    for (const candidate of candidates) {
        if (Array.isArray(candidate)) return candidate;
    }

    return [];
};

const getImageUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;

    const baseURL = api.defaults.baseURL || "";
    const origin = baseURL.replace(/\/api\/v1\/?$/, "");

    return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
};

export default function ProductDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [product, setProduct] = useState(null);
    const [form, setForm] = useState(emptyForm);

    const [categories, setCategories] = useState([]);
    const [brands, setBrands] = useState([]);

    const [variants, setVariants] = useState([]);
    const [images, setImages] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [variantSaving, setVariantSaving] = useState(null);
    const [variantFilter, setVariantFilter] = useState("ALL");

    const filteredVariants = variants.filter((variant) => {
        if (variantFilter === "ALL") return true;
        return variant.status === variantFilter;
    });

    // Add variant modal states
    const [showVariantModal, setShowVariantModal] = useState(false);
    const [variantForm, setVariantForm] = useState(emptyVariantForm);
    const [addingVariant, setAddingVariant] = useState(false);

    // Load product, categories and brands
    const loadProduct = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const results = await Promise.allSettled([
                productService.getById(id),
                api.get("/categories", {
                    params: { page: 1, limit: 100 },
                }),
                api.get("/brands", {
                    params: { page: 1, limit: 100 },
                }),
            ]);

            if (results[0].status === "rejected") {
                throw results[0].reason;
            }

            const data = results[0].value?.data;

            if (!data || !data.id) {
                throw new Error("Product not found.");
            }

            setProduct(data);

            setForm({
                name: data.name || "",
                slug: data.slug || "",
                category_id: data.category_id || "",
                brand_id: data.brand_id || "",
                short_description: data.short_description || "",
                description: data.description || "",
                tax_code: data.tax_code || "",
                tax_rate: data.tax_rate ?? 0,
                status: data.status || "DRAFT",
                is_featured: Boolean(data.is_featured),
            });

            setVariants(data.product_variants || []);
            setImages(data.product_images || []);

            if (results[1].status === "fulfilled") {
                const categoryItems = extractItems(results[1].value);

                setCategories(
                    categoryItems.filter(
                        (item) => item.status === "ACTIVE"
                    )
                );
            } else {
                console.error("CATEGORY API ERROR:", results[1].reason);
                setCategories([]);
            }

            if (results[2].status === "fulfilled") {
                const brandItems = extractItems(results[2].value);

                setBrands(
                    brandItems.filter(
                        (item) => item.status === "ACTIVE"
                    )
                );
            } else {
                console.error("BRAND API ERROR:", results[2].reason);
                setBrands([]);
            }
        } catch (err) {
            console.error("PRODUCT DETAILS ERROR:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load product."
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        loadProduct();
    }, [loadProduct]);

    // Basic form change
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    // Save product details
    const handleSave = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                ...form,
                category_id: Number(form.category_id),
                brand_id: form.brand_id
                    ? Number(form.brand_id)
                    : null,
                tax_rate: Number(form.tax_rate),
            };

            await productService.update(id, payload);

            setSuccess("Product details updated successfully.");

            await loadProduct();
        } catch (err) {
            console.error("PRODUCT UPDATE ERROR:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update product."
            );
        } finally {
            setSaving(false);
        }
    };

    // Upload product images
    const handleImageUpload = async (e) => {
        const files = Array.from(e.target.files || []);

        if (!files.length) return;

        try {
            setUploading(true);
            setError("");
            setSuccess("");

            await productService.uploadImages(
                id,
                files,
                images.length === 0
            );

            setSuccess("Product images uploaded successfully.");

            await loadProduct();
        } catch (err) {
            console.error("IMAGE UPLOAD ERROR:", err);

            setError(
                err.response?.data?.message ||
                "Unable to upload images."
            );
        } finally {
            setUploading(false);
            e.target.value = "";
        }
    };

    // Set primary image
    const handleSetPrimary = async (imageId) => {
        try {
            setError("");
            setSuccess("");

            await api.patch(
                `/products/${id}/images/${imageId}/primary`
            );

            setSuccess("Primary image updated.");

            await loadProduct();
        } catch (err) {
            console.error("PRIMARY IMAGE ERROR:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update primary image."
            );
        }
    };

    // Delete image
    const handleDeleteImage = async (imageId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this image?"
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await api.delete(
                `/products/${id}/images/${imageId}`
            );

            setSuccess("Image deleted successfully.");

            await loadProduct();
        } catch (err) {
            console.error("DELETE IMAGE ERROR:", err);

            setError(
                err.response?.data?.message ||
                "Unable to delete image."
            );
        }
    };

    // Update existing variant field
    const updateVariantField = (variantId, field, value) => {
        setVariants((prev) =>
            prev.map((variant) =>
                variant.id === variantId
                    ? { ...variant, [field]: value }
                    : variant
            )
        );
    };

    // Save existing variant
    const handleVariantSave = async (variant) => {
        const regularPrice = Number(variant.price);
        const salePrice =
            variant.sale_price === "" || variant.sale_price == null
                ? null
                : Number(variant.sale_price);

        if (!Number.isFinite(regularPrice) || regularPrice < 0) {
            setError("Please enter a valid regular price.");
            return;
        }

        if (
            salePrice !== null &&
            (!Number.isFinite(salePrice) || salePrice < 0)
        ) {
            setError("Please enter a valid sale price.");
            return;
        }

        if (salePrice !== null && salePrice > regularPrice) {
            setError("Sale price cannot be greater than regular price.");
            return;
        }

        if (variant.is_default && variant.status !== "ACTIVE") {
            setError("The default variant must remain active. Set another default first.");
            return;
        }

        try {
            setVariantSaving(variant.id);
            setError("");
            setSuccess("");

            const payload = {
                sku: variant.sku,
                variant_name: variant.variant_name,
                barcode: variant.barcode || null,

                option1_name: variant.option1_name || null,
                option1_value: variant.option1_value || null,

                option2_name: variant.option2_name || null,
                option2_value: variant.option2_value || null,

                option3_name: variant.option3_name || null,
                option3_value: variant.option3_value || null,

                price: Number(variant.price),

                sale_price:
                    variant.sale_price === "" ||
                    variant.sale_price == null
                        ? null
                        : Number(variant.sale_price),

                cost_price:
                    variant.cost_price === "" ||
                    variant.cost_price == null
                        ? null
                        : Number(variant.cost_price),

                weight_grams:
                    variant.weight_grams === "" ||
                    variant.weight_grams == null
                        ? null
                        : Number(variant.weight_grams),

                status: variant.status,
                is_default: Boolean(variant.is_default),
            };

            await api.put(
                `/products/${id}/variants/${variant.id}`,
                payload
            );

            setSuccess("Variant updated successfully.");

            await loadProduct();
        } catch (err) {
            console.error("VARIANT UPDATE ERROR:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update variant."
            );
        } finally {
            setVariantSaving(null);
        }
    };



const handleArchiveVariant = async (variant) => {
    if (variant.is_default) {
        setError(
            "Default variant cannot be archived. Set another variant as default first."
        );
        return;
    }

    if (Number(variant.inventory?.reserved_stock || 0) > 0) {
        setError(
            "This variant has reserved stock. Complete or release the reservation before archiving."
        );
        return;
    }

    const confirmed = window.confirm(
        `Are you sure you want to archive "${variant.variant_name}" (${variant.sku})?`
    );

    if (!confirmed) return;

    try {
        setVariantSaving(variant.id);
        setError("");
        setSuccess("");

        await api.put(
            `/products/${id}/variants/${variant.id}`,
            {
                status: "ARCHIVED",
            }
        );

        setSuccess("Variant archived successfully.");

        await loadProduct();

    } catch (err) {
        console.error("ARCHIVE VARIANT ERROR:", err);
        console.error("RESPONSE:", err.response?.data);

        setError(
            err.response?.data?.message ||
            "Unable to archive variant."
        );
    } finally {
        setVariantSaving(null);
    }
};


    // Set an active variant as the default variant
    const handleSetDefaultVariant = async (variant) => {
        if (variant.status !== "ACTIVE") {
            setError("Only active variants can be set as the default variant.");
            return;
        }

        if (variant.is_default) return;

        const confirmed = window.confirm(
            `Set "${variant.variant_name}" as the default variant?`
        );
        if (!confirmed) return;

        try {
            setVariantSaving(variant.id);
            setError("");
            setSuccess("");

            await api.put(
                `/products/${id}/variants/${variant.id}`,
                { is_default: true }
            );

            setSuccess("Default variant updated successfully.");
            await loadProduct();
        } catch (err) {
            console.error("SET DEFAULT VARIANT ERROR:", err);
            setError(
                err.response?.data?.message ||
                "Unable to update default variant."
            );
        } finally {
            setVariantSaving(null);
        }
    };

    // Reactivate an archived variant
    const handleReactivateVariant = async (variant) => {
        const confirmed = window.confirm(
            `Reactivate "${variant.variant_name}" (${variant.sku})?`
        );
        if (!confirmed) return;

        try {
            setVariantSaving(variant.id);
            setError("");
            setSuccess("");

            await api.put(
                `/products/${id}/variants/${variant.id}`,
                { status: "ACTIVE" }
            );

            setSuccess("Variant reactivated successfully.");
            await loadProduct();
        } catch (err) {
            console.error("REACTIVATE VARIANT ERROR:", err);
            setError(
                err.response?.data?.message ||
                "Unable to reactivate variant."
            );
        } finally {
            setVariantSaving(null);
        }
    };

    // Add variant form change
    const handleNewVariantChange = (e) => {
        const { name, value } = e.target;

        setVariantForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // Close and reset variant modal
    const closeVariantModal = () => {
        if (addingVariant) return;

        setShowVariantModal(false);
        setVariantForm({ ...emptyVariantForm });
    };

    // Add new product variant

const handleAddVariant = async (e) => {
    e.preventDefault();

    if (addingVariant) return;

    try {
        setAddingVariant(true);
        setError("");
        setSuccess("");

        const sku = variantForm.sku.trim();
        const price = Number(variantForm.price);

        if (!sku) {
            setError("SKU is required.");
            return;
        }

        if (
            variantForm.price === "" ||
            !Number.isFinite(price) ||
            price < 0
        ) {
            setError("Please enter a valid price.");
            return;
        }

        const openingStock = Number(variantForm.opening_stock);
        const reorderLevel = Number(variantForm.reorder_level);

        if (!Number.isInteger(openingStock) || openingStock < 0) {
            setError("Opening stock must be a valid non-negative integer.");
            return;
        }

        if (!Number.isInteger(reorderLevel) || reorderLevel < 0) {
            setError("Reorder level must be a valid non-negative integer.");
            return;
        }

        const nullableNumber = (value) => {
            if (value === "" || value === null || value === undefined) {
                return null;
            }

            const number = Number(value);

            return Number.isFinite(number) && number >= 0
                ? number
                : null;
        };

        const salePrice = nullableNumber(variantForm.sale_price);
        const costPrice = nullableNumber(variantForm.cost_price);
        const weightGrams = nullableNumber(variantForm.weight_grams);

        if (
            variantForm.sale_price !== "" &&
            salePrice === null
        ) {
            setError("Enter a valid sale price.");
            return;
        }

        // Sale price must not exceed regular price.
        if (salePrice !== null && salePrice > price) {
            setError("Sale price cannot be greater than regular price.");
            return;
        }

        if (
            variantForm.cost_price !== "" &&
            costPrice === null
        ) {
            setError("Enter a valid cost price.");
            return;
        }

        if (
            variantForm.weight_grams !== "" &&
            weightGrams === null
        ) {
            setError("Enter a valid weight.");
            return;
        }

        const payload = {
            variant_name:
                variantForm.variant_name.trim() || "Default",

            sku,
            barcode: variantForm.barcode.trim() || null,

            option1_name: variantForm.option1_name.trim() || null,
            option1_value: variantForm.option1_value.trim() || null,

            option2_name: variantForm.option2_name.trim() || null,
            option2_value: variantForm.option2_value.trim() || null,

            option3_name: variantForm.option3_name.trim() || null,
            option3_value: variantForm.option3_value.trim() || null,

            price,
            sale_price: salePrice,
            cost_price: costPrice,
            weight_grams: weightGrams,

            opening_stock: openingStock,
            reorder_level: reorderLevel,

            status: variantForm.status,
            is_default: false,
        };

        await api.post(`/products/${id}/variants`, payload);

        setShowVariantModal(false);
        setVariantForm({ ...emptyVariantForm });

        setSuccess("New variant added successfully.");

        await loadProduct();

    } catch (err) {
        console.error("ADD VARIANT ERROR:", err);
        console.error("ADD VARIANT RESPONSE:", err.response?.data);

        setError(
            err.response?.data?.message ||
            "Unable to add product variant."
        );
    } finally {
        setAddingVariant(false);
    }
};


    if (loading) {
        return (
            <AdminLayout>
                <div className="pd-loading">
                    Loading product details...
                </div>
            </AdminLayout>
        );
    }

    if (!product) {
        return (
            <AdminLayout>
                <div className="pd-page">
                    <p className="pd-error">
                        {error || "Product not found."}
                    </p>

                    <button
                        onClick={() => navigate("/admin/products")}
                    >
                        Back to Products
                    </button>
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <div className="pd-page">

                {/* Header */}
                <div className="pd-header">
                    <div>
                        <button
                            className="pd-back-btn"
                            onClick={() => navigate("/admin/products")}
                        >
                            ← Back to Products
                        </button>

                        <h2>Product Details</h2>

                        <p>
                            View and manage product information
                        </p>
                    </div>

                    <span
                        className={`pd-status ${product.status?.toLowerCase()}`}
                    >
                        {product.status}
                    </span>
                </div>

                {/* Alerts */}
                {error && (
                    <div className="pd-alert error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="pd-alert success">
                        {success}
                    </div>
                )}

                {/* Basic Product Information */}
                <form onSubmit={handleSave}>
                    <section className="pd-card">
                        <div className="pd-section-heading">
                            <div>
                                <h3>Basic Information</h3>
                                <p>
                                    Update product name and description
                                </p>
                            </div>
                        </div>

                        <div className="pd-form-grid">
                            <div className="pd-field">
                                <label>Product Name *</label>
                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="pd-field">
                                <label>Slug *</label>
                                <input
                                    name="slug"
                                    value={form.slug}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="pd-field">
                                <label>Category *</label>
                                <select
                                    name="category_id"
                                    value={form.category_id}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">
                                        Select Category
                                    </option>

                                    {categories.map((item) => (
                                        <option
                                            key={item.id}
                                            value={item.id}
                                        >
                                            {item.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="pd-field">
                                <label>Brand</label>
                                <select
                                    name="brand_id"
                                    value={form.brand_id}
                                    onChange={handleChange}
                                >
                                    <option value="">
                                        No Brand
                                    </option>

                                    {brands.map((item) => (
                                        <option
                                            key={item.id}
                                            value={item.id}
                                        >
                                            {item.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="pd-field">
                                <label>Tax Code / HSN</label>
                                <input
                                    name="tax_code"
                                    value={form.tax_code}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="pd-field">
                                <label>Tax Rate (%)</label>
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    name="tax_rate"
                                    value={form.tax_rate}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="pd-field">
                                <label>Status</label>
                                <select
                                    name="status"
                                    value={form.status}
                                    onChange={handleChange}
                                >
                                    {[
                                        "DRAFT",
                                        "ACTIVE",
                                        "INACTIVE",
                                        "ARCHIVED",
                                    ].map((status) => (
                                        <option
                                            key={status}
                                            value={status}
                                        >
                                            {status}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="pd-field pd-checkbox-field">
                                <label>
                                    <input
                                        type="checkbox"
                                        name="is_featured"
                                        checked={form.is_featured}
                                        onChange={handleChange}
                                    />
                                    Featured Product
                                </label>
                            </div>

                            <div className="pd-field pd-full">
                                <label>Short Description</label>
                                <textarea
                                    name="short_description"
                                    rows="2"
                                    value={form.short_description}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="pd-field pd-full">
                                <label>Description</label>
                                <textarea
                                    name="description"
                                    rows="5"
                                    value={form.description}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div className="pd-actions">
                            <button
                                type="submit"
                                disabled={saving}
                            >
                                {saving
                                    ? "Saving..."
                                    : "Save Product Details"}
                            </button>
                        </div>
                    </section>
                </form>

                {/* Product Images */}
                <section className="pd-card">
                    <div className="pd-section-heading">
                        <div>
                            <h3>Product Images</h3>
                            <p>
                                Upload images and choose the primary image
                            </p>
                        </div>

                        <label className="pd-upload-btn">
                            {uploading ? "Uploading..." : "+ Add Images"}

                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                disabled={uploading}
                                onChange={handleImageUpload}
                                hidden
                            />
                        </label>
                    </div>

                    {images.length === 0 ? (
                        <div className="pd-empty">
                            No product images uploaded.
                        </div>
                    ) : (
                        <div className="pd-image-grid">
                            {images.map((image) => (
                                <div
                                    className="pd-image-item"
                                    key={image.id}
                                >
                                    <img
                                        src={getImageUrl(image.image_url)}
                                        alt={
                                            image.alt_text ||
                                            product.name
                                        }
                                    />

                                    {image.is_primary && (
                                        <span className="pd-primary-tag">
                                            Primary
                                        </span>
                                    )}

                                    <div className="pd-image-actions">
                                        {!image.is_primary && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleSetPrimary(image.id)
                                                }
                                            >
                                                Set Primary
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            className="danger"
                                            onClick={() =>
                                                handleDeleteImage(image.id)
                                            }
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Product Variants */}
                <section className="pd-card">
                    <div className="pd-section-heading">
                        <div>
                            <h3>Product Variants</h3>
                            <p>
                                Manage SKU, barcode, pricing and stock
                            </p>
                        </div>

                        <div className="pd-variant-heading-actions">
                            <span className="pd-count">
                                {variants.length} Variants
                            </span>

                            <button
                                type="button"
                                className="pd-add-variant-btn"
                                onClick={() => {
                                    setError("");
                                    setVariantForm({
                                        ...emptyVariantForm,
                                    });
                                    setShowVariantModal(true);
                                }}
                            >
                                + Add Variant
                            </button>
                        </div>
                    </div>

                    <div className="pd-variant-toolbar">
                        <div className="pd-variant-filter">
                            <label htmlFor="variant-status-filter">
                                Filter by status
                            </label>
                            <select
                                id="variant-status-filter"
                                value={variantFilter}
                                onChange={(e) => setVariantFilter(e.target.value)}
                            >
                                <option value="ALL">All Variants</option>
                                <option value="ACTIVE">Active</option>
                                <option value="INACTIVE">Inactive</option>
                                <option value="ARCHIVED">Archived</option>
                            </select>
                        </div>

                        <span className="pd-variant-result-count">
                            Showing {filteredVariants.length} of {variants.length} variants
                        </span>
                    </div>

                    {variants.length === 0 ? (
                        <div className="pd-empty">
                            No variants available. Add your first variant.
                        </div>
                    ) : filteredVariants.length === 0 ? (
                        <div className="pd-empty">
                            No {variantFilter.toLowerCase()} variants found.
                        </div>
                    ) : (
                        filteredVariants.map((variant, index) => {
                            const isArchived = variant.status === "ARCHIVED";
                            const isBusy = variantSaving === variant.id;

                            return (
                                <div
                                    className={`pd-variant-card ${isArchived ? "is-archived" : ""}`}
                                    key={variant.id}
                                >
                                    <div className="pd-variant-heading">
                                        <div className="pd-variant-title-wrap">
                                            <h4>
                                                {variant.variant_name || `Variant ${index + 1}`}
                                                {variant.is_default && (
                                                    <span className="pd-default-tag">
                                                        Default
                                                    </span>
                                                )}
                                            </h4>
                                            <span className={`pd-variant-status ${variant.status?.toLowerCase()}`}>
                                                {variant.status}
                                            </span>
                                        </div>

                                        <span className="pd-variant-id">
                                            ID: {variant.id}
                                        </span>
                                    </div>

                                    <div className="pd-form-grid">
                                        {[
                                            ["variant_name", "Variant Name"],
                                            ["sku", "SKU"],
                                            ["barcode", "Barcode"],
                                            ["option1_name", "Option 1 Name"],
                                            ["option1_value", "Option 1 Value"],
                                            ["option2_name", "Option 2 Name"],
                                            ["option2_value", "Option 2 Value"],
                                            ["option3_name", "Option 3 Name"],
                                            ["option3_value", "Option 3 Value"],
                                        ].map(([field, label]) => (
                                            <div className="pd-field" key={field}>
                                                <label>{label}</label>
                                                <input
                                                    value={variant[field] || ""}
                                                    disabled={isArchived || isBusy}
                                                    onChange={(e) =>
                                                        updateVariantField(
                                                            variant.id,
                                                            field,
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </div>
                                        ))}

                                        {[
                                            ["price", "Regular Price"],
                                            ["sale_price", "Sale Price"],
                                            ["cost_price", "Cost Price"],
                                            ["weight_grams", "Weight (grams)"],
                                        ].map(([field, label]) => (
                                            <div className="pd-field" key={field}>
                                                <label>{label}</label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={variant[field] ?? ""}
                                                    disabled={isArchived || isBusy}
                                                    onChange={(e) =>
                                                        updateVariantField(
                                                            variant.id,
                                                            field,
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </div>
                                        ))}

                                        <div className="pd-field">
                                            <label>Variant Status</label>
                                            <select
                                                value={variant.status}
                                                disabled={isArchived || isBusy}
                                                onChange={(e) =>
                                                    updateVariantField(
                                                        variant.id,
                                                        "status",
                                                        e.target.value
                                                    )
                                                }
                                            >
                                                <option value="ACTIVE">ACTIVE</option>
                                                <option value="INACTIVE">INACTIVE</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="pd-variant-footer">
                                        <div className="pd-stock-summary">
                                            <span>
                                                Available Stock:{" "}
                                                <strong>
                                                    {variant.inventory?.available_stock ?? 0}
                                                </strong>
                                            </span>
                                            <span>
                                                Reserved:{" "}
                                                <strong>
                                                    {variant.inventory?.reserved_stock ?? 0}
                                                </strong>
                                            </span>
                                            <span>
                                                Reorder Level:{" "}
                                                <strong>
                                                    {variant.inventory?.reorder_level ?? 0}
                                                </strong>
                                            </span>
                                        </div>

                                        <div className="pd-variant-actions">
                                            {isArchived ? (
                                                <button
                                                    type="button"
                                                    className="pd-reactivate-btn"
                                                    disabled={isBusy}
                                                    onClick={() => handleReactivateVariant(variant)}
                                                >
                                                    {isBusy ? "Please wait..." : "Reactivate"}
                                                </button>
                                            ) : (
                                                <>
                                                    <button
                                                        type="button"
                                                        className="pd-save-variant-btn"
                                                        disabled={isBusy}
                                                        onClick={() => handleVariantSave(variant)}
                                                    >
                                                        {isBusy ? "Saving..." : "Save Variant"}
                                                    </button>

                                                    {!variant.is_default && (
                                                        <button
                                                            type="button"
                                                            className="pd-default-btn"
                                                            disabled={isBusy || variant.status !== "ACTIVE"}
                                                            onClick={() => handleSetDefaultVariant(variant)}
                                                        >
                                                            Set as Default
                                                        </button>
                                                    )}

                                                    {!variant.is_default && (
                                                        <button
                                                            type="button"
                                                            className="pd-archive-btn"
                                                            disabled={isBusy || Number(variant.inventory?.reserved_stock || 0) > 0}
                                                            title={
                                                                Number(variant.inventory?.reserved_stock || 0) > 0
                                                                    ? "Cannot archive while stock is reserved"
                                                                    : "Archive this variant"
                                                            }
                                                            onClick={() => handleArchiveVariant(variant)}
                                                        >
                                                            Archive Variant
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}

                </section>

                {/* Add Variant Modal */}
                {showVariantModal && (
                    <div
                        className="pd-modal-overlay"
                        onMouseDown={(e) => {
                            if (e.target === e.currentTarget) {
                                closeVariantModal();
                            }
                        }}
                    >
                        <div
                            className="pd-variant-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="pd-add-variant-title"
                        >
                            <div className="pd-modal-header">
                                <div>
                                    <h3 id="pd-add-variant-title">
                                        Add New Variant
                                    </h3>
                                    <p>
                                        Add a new SKU for {product.name}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="pd-modal-close"
                                    onClick={closeVariantModal}
                                    disabled={addingVariant}
                                >
                                    ×
                                </button>
                            </div>

                            <form onSubmit={handleAddVariant}>
                                <div className="pd-modal-body">
                                    <h4>Variant Information</h4>

                                    <div className="pd-form-grid">
                                        <div className="pd-field">
                                            <label>Variant Name</label>
                                            <input
                                                name="variant_name"
                                                value={variantForm.variant_name}
                                                onChange={handleNewVariantChange}
                                                placeholder="Example: Large Red"
                                            />
                                        </div>

                                        <div className="pd-field">
                                            <label>SKU *</label>
                                            <input
                                                name="sku"
                                                value={variantForm.sku}
                                                onChange={handleNewVariantChange}
                                                placeholder="Example: SHIRT-RED-L"
                                                required
                                            />
                                        </div>

                                        <div className="pd-field">
                                            <label>Barcode</label>
                                            <input
                                                name="barcode"
                                                value={variantForm.barcode}
                                                onChange={handleNewVariantChange}
                                                placeholder="Optional barcode"
                                            />
                                        </div>
                                    </div>

                                    <h4>Variant Options</h4>

                                    <div className="pd-form-grid">
                                        {[
                                            ["option1_name", "Option 1 Name"],
                                            ["option1_value", "Option 1 Value"],
                                            ["option2_name", "Option 2 Name"],
                                            ["option2_value", "Option 2 Value"],
                                            ["option3_name", "Option 3 Name"],
                                            ["option3_value", "Option 3 Value"],
                                        ].map(([field, label]) => (
                                            <div
                                                className="pd-field"
                                                key={field}
                                            >
                                                <label>{label}</label>
                                                <input
                                                    name={field}
                                                    value={variantForm[field]}
                                                    onChange={handleNewVariantChange}
                                                    placeholder={label}
                                                />
                                            </div>
                                        ))}
                                    </div>

                                    <h4>Pricing Information</h4>

                                    <div className="pd-form-grid">
                                        {[
                                            ["price", "Regular Price *"],
                                            ["sale_price", "Sale Price"],
                                            ["cost_price", "Cost Price"],
                                            ["weight_grams", "Weight (grams)"],
                                        ].map(([field, label]) => (
                                            <div
                                                className="pd-field"
                                                key={field}
                                            >
                                                <label>{label}</label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    name={field}
                                                    value={variantForm[field]}
                                                    onChange={handleNewVariantChange}
                                                    required={field === "price"}
                                                />
                                            </div>
                                        ))}
                                    </div>

                                    <h4>Inventory Information</h4>

                                    <div className="pd-form-grid">
                                        <div className="pd-field">
                                            <label>Opening Stock</label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                name="opening_stock"
                                                value={variantForm.opening_stock}
                                                onChange={handleNewVariantChange}
                                            />
                                        </div>

                                        <div className="pd-field">
                                            <label>Reorder Level</label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                name="reorder_level"
                                                value={variantForm.reorder_level}
                                                onChange={handleNewVariantChange}
                                            />
                                        </div>

                                        <div className="pd-field">
                                            <label>Status</label>
                                            <select
                                                name="status"
                                                value={variantForm.status}
                                                onChange={handleNewVariantChange}
                                            >
                                                <option value="ACTIVE">
                                                    ACTIVE
                                                </option>
                                                <option value="INACTIVE">
                                                    INACTIVE
                                                </option>
                                                <option value="ARCHIVED">
                                                    ARCHIVED
                                                </option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div className="pd-modal-footer">
                                    <button
                                        type="button"
                                        className="pd-cancel-btn"
                                        onClick={closeVariantModal}
                                        disabled={addingVariant}
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        className="pd-save-variant-btn"
                                        disabled={addingVariant}
                                    >
                                        {addingVariant
                                            ? "Adding..."
                                            : "Add Variant"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

            </div>
        </AdminLayout>
    );
}
