
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Upload,
  X,
  Save,
  Package,
} from "lucide-react";

import AdminLayout from "../../../layouts/AdminLayout";
import categoryService from "../../categories/services/categoryService";
import brandService from "../../brands/services/brandService";
import productService from "../services/productService";

import "./product-create.css";

// -------------------- HELPERS --------------------

const createEmptyVariant = (isDefault = false) => ({
  variant_name: "Default",
  sku: "",
  barcode: "",
  option1_name: "",
  option1_value: "",
  option2_name: "",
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
  is_default: isDefault,
});

// Supports different API response structures.
const extractItems = (response) => {
  const candidates = [
    response,
    response?.data,
    response?.items,
    response?.data?.items,
    response?.data?.categories,
    response?.data?.brands,
    response?.categories,
    response?.brands,
    response?.data?.rows,
    response?.rows,
    response?.data?.data,
    response?.data?.data?.items,
  ];

  return candidates.find(Array.isArray) || [];
};

const isActive = (item) => {
  if (!item.status) return true;
  return String(item.status).toUpperCase() === "ACTIVE";
};

const makeSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// -------------------- COMPONENT --------------------

const ProductCreate = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [masterLoading, setMasterLoading] = useState(true);

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);

  const [categoryError, setCategoryError] = useState("");
  const [brandError, setBrandError] = useState("");

  const [form, setForm] = useState({
    name: "",
    slug: "",
    category_id: "",
    brand_id: "",
    short_description: "",
    description: "",
    tax_code: "",
    tax_rate: "0",
    is_featured: false,
    status: "DRAFT",
  });

  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const [variants, setVariants] = useState([
    createEmptyVariant(true),
  ]);

  const [images, setImages] = useState([]);
  const [imageError, setImageError] = useState("");

  // -------------------- LOAD CATEGORIES & BRANDS --------------------

  useEffect(() => {
    loadMasterData();
  }, []);

  const loadMasterData = async () => {
    setMasterLoading(true);
    setCategoryError("");
    setBrandError("");

    // Load each API independently.
    const results = await Promise.allSettled([
      categoryService.getCategories({ page: 1, limit: 100 }),
      brandService.getAll({ page: 1, limit: 100 }),
    ]);

    // CATEGORY RESPONSE
    if (results[0].status === "fulfilled") {
      const response = results[0].value;

      console.log("CATEGORY API RESPONSE:", response);

      const items = extractItems(response);
      console.log("CATEGORY ITEMS:", items);

      const activeItems = items.filter(isActive);

      setCategories(activeItems);

      if (activeItems.length === 0) {
        setCategoryError("No active categories found.");
      }
    } else {
      console.error("CATEGORY API ERROR:", results[0].reason);
      console.error(
        "CATEGORY ERROR RESPONSE:",
        results[0].reason?.response?.data
      );

      setCategories([]);
      setCategoryError(
        results[0].reason?.response?.data?.message ||
        results[0].reason?.message ||
        "Unable to load categories."
      );
    }

    // BRAND RESPONSE
    if (results[1].status === "fulfilled") {
      const response = results[1].value;

      console.log("BRAND API RESPONSE:", response);

      const items = extractItems(response);
      console.log("BRAND ITEMS:", items);

      const activeItems = items.filter(isActive);

      setBrands(activeItems);

      if (activeItems.length === 0) {
        setBrandError("No active brands found.");
      }
    } else {
      console.error("BRAND API ERROR:", results[1].reason);
      console.error(
        "BRAND ERROR RESPONSE:",
        results[1].reason?.response?.data
      );

      setBrands([]);
      setBrandError(
        results[1].reason?.response?.data?.message ||
        results[1].reason?.message ||
        "Unable to load brands."
      );
    }

    setMasterLoading(false);
  };

  // -------------------- IMAGE PREVIEW --------------------

  const selectedImageUrls = useMemo(
    () => images.map((file) => URL.createObjectURL(file)),
    [images]
  );

  useEffect(() => {
    return () => {
      selectedImageUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selectedImageUrls]);

  // -------------------- BASIC INFORMATION --------------------

  const handleBasicChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => {
      const updated = { ...previous, [name]: value };

      if (name === "name" && !slugManuallyEdited) {
        updated.slug = makeSlug(value);
      }

      return updated;
    });
  };

  const handleSlugChange = (event) => {
    setSlugManuallyEdited(true);

    setForm((previous) => ({
      ...previous,
      slug: makeSlug(event.target.value),
    }));
  };

  // -------------------- VARIANTS --------------------

  const handleVariantChange = (index, field, value) => {
    setVariants((previous) =>
      previous.map((variant, variantIndex) =>
        variantIndex === index
          ? { ...variant, [field]: value }
          : variant
      )
    );
  };

  const addVariant = () => {
    setVariants((previous) => [
      ...previous,
      createEmptyVariant(false),
    ]);
  };

  const removeVariant = (index) => {
    if (variants.length === 1) {
      alert("At least one product variant is required.");
      return;
    }

    setVariants((previous) => {
      const updated = previous.filter(
        (_, variantIndex) => variantIndex !== index
      );

      if (!updated.some((item) => item.is_default)) {
        updated[0].is_default = true;
      }

      return updated;
    });
  };

  const setDefaultVariant = (index) => {
    setVariants((previous) =>
      previous.map((variant, variantIndex) => ({
        ...variant,
        is_default: variantIndex === index,
      }))
    );
  };

  // -------------------- PRODUCT IMAGES --------------------

  const handleImageSelect = (event) => {
    const selectedFiles = Array.from(event.target.files || []);

    setImageError("");

    const allowedFiles = selectedFiles.filter((file) =>
      file.type.startsWith("image/")
    );

    if (allowedFiles.length !== selectedFiles.length) {
      setImageError("Please select image files only.");
    }

    const combined = [...images, ...allowedFiles];

    if (combined.length > 10) {
      setImageError("Maximum 10 images are allowed.");
      setImages(combined.slice(0, 10));
    } else {
      setImages(combined);
    }

    event.target.value = "";
  };

  const removeImage = (index) => {
    setImages((previous) =>
      previous.filter((_, imageIndex) => imageIndex !== index)
    );
  };

  // -------------------- VALIDATION --------------------

  const validateForm = () => {
    if (!form.name.trim()) {
      alert("Please enter product name.");
      return false;
    }

    if (!form.slug.trim()) {
      alert("Please enter product slug.");
      return false;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) {
      alert("Slug must contain lowercase letters, numbers and hyphens only.");
      return false;
    }

    if (!form.category_id) {
      alert("Please select a category.");
      return false;
    }

    if (!variants.length) {
      alert("At least one variant is required.");
      return false;
    }

    const skuValues = variants.map((item) =>
      item.sku.trim().toLowerCase()
    );

    if (skuValues.some((sku) => !sku)) {
      alert("Please enter SKU for every variant.");
      return false;
    }

    if (new Set(skuValues).size !== skuValues.length) {
      alert("Duplicate SKU values are not allowed.");
      return false;
    }

    if (
      variants.some(
        (item) => item.price === "" || Number(item.price) < 0
      )
    ) {
      alert("Please enter a valid price for every variant.");
      return false;
    }

    if (variants.some(
      (item) =>
        item.sale_price !== "" &&
        Number(item.sale_price) < 0
    )) {
      alert("Sale price cannot be negative.");
      return false;
    }

    if (variants.filter((item) => item.is_default).length !== 1) {
      alert("Please select exactly one default variant.");
      return false;
    }

    const taxRate = Number(form.tax_rate);

    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
      alert("GST rate must be between 0 and 100.");
      return false;
    }

    if (masterLoading) {
      alert("Please wait until categories and brands finish loading.");
      return false;
    }

    return true;
  };

  // -------------------- VARIANT PAYLOAD --------------------

  const buildVariantPayload = (variant) => ({
    variant_name: variant.variant_name.trim() || "Default",
    sku: variant.sku.trim(),
    barcode: variant.barcode.trim() || null,

    option1_name: variant.option1_name.trim() || null,
    option1_value: variant.option1_value.trim() || null,
    option2_name: variant.option2_name.trim() || null,
    option2_value: variant.option2_value.trim() || null,
    option3_name: variant.option3_name.trim() || null,
    option3_value: variant.option3_value.trim() || null,

    price: Number(variant.price),
    sale_price:
      variant.sale_price === "" ? null : Number(variant.sale_price),
    cost_price:
      variant.cost_price === "" ? null : Number(variant.cost_price),
    weight_grams:
      variant.weight_grams === "" ? null : Number(variant.weight_grams),

    opening_stock: Number(variant.opening_stock || 0),
    reorder_level: Number(variant.reorder_level || 0),

    status: variant.status,
    is_default: Boolean(variant.is_default),
  });

  // -------------------- CREATE PRODUCT --------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validateForm()) return;

    setLoading(true);

    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        category_id: Number(form.category_id),
        brand_id: form.brand_id ? Number(form.brand_id) : null,

        short_description: form.short_description.trim() || null,
        description: form.description.trim() || null,
        tax_code: form.tax_code.trim() || null,
        tax_rate: Number(form.tax_rate),

        is_featured: form.is_featured,
        status: form.status,

        variants: variants.map(buildVariantPayload),
      };

      console.log("CREATE PRODUCT PAYLOAD:", payload);

      const createResponse = await productService.create(payload);

      console.log("CREATE PRODUCT RESPONSE:", createResponse);

      const product =
        createResponse?.data?.product ||
        createResponse?.data?.item ||
        createResponse?.data;

      const productId = product?.id;

      if (!productId) {
        throw new Error(
          "Product was created, but product ID was not returned. Check Product List before trying again."
        );
      }

      // Upload images after product creation.
      if (images.length > 0) {
        await productService.uploadImages(productId, images, true);
      }

      alert("Product created successfully!");

      navigate("/admin/products");
    } catch (error) {
      console.error("PRODUCT CREATION ERROR:", error);
      console.error("PRODUCT API RESPONSE:", error.response?.data);

      alert(
        error.response?.data?.message ||
        error.message ||
        "Unable to create product."
      );
    } finally {
      setLoading(false);
    }
  };

  // -------------------- UI --------------------

  return (
    <AdminLayout>
      <div className="product-create-page">

        {/* HEADER */}
        <div className="product-create-header">
          <div>
            <button
              type="button"
              className="product-back-btn"
              onClick={() => navigate("/admin/products")}
            >
              <ArrowLeft size={17} />
              Back to Products
            </button>

            <h1>Create Product</h1>
            <p>Add product information, images, variants and stock.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>

          {/* BASIC INFORMATION */}
          <section className="product-form-card">
            <div className="product-section-heading">
              <div className="product-section-icon">
                <Package size={19} />
              </div>

              <div>
                <h2>Basic Information</h2>
                <p>Enter the main product details.</p>
              </div>
            </div>

            <div className="product-form-grid">

              <div className="product-field">
                <label>Product Name <span>*</span></label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleBasicChange}
                  placeholder="Enter product name"
                  required
                />
              </div>

              <div className="product-field">
                <label>Product Slug <span>*</span></label>
                <input
                  value={form.slug}
                  onChange={handleSlugChange}
                  placeholder="product-name"
                  required
                />
                <small>URL-friendly name using lowercase letters.</small>
              </div>

              {/* CATEGORY DROPDOWN */}
              <div className="product-field">
                <label>Category <span>*</span></label>

                <select
                  name="category_id"
                  value={form.category_id}
                  onChange={handleBasicChange}
                  required
                  disabled={masterLoading || categories.length === 0}
                >
                  <option value="">
                    {masterLoading
                      ? "Loading categories..."
                      : categories.length === 0
                        ? "No categories available"
                        : "Select category"}
                  </option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                {categoryError && (
                  <small className="product-image-error">
                    {categoryError}
                  </small>
                )}
              </div>

              {/* BRAND DROPDOWN */}
              <div className="product-field">
                <label>Brand</label>

                <select
                  name="brand_id"
                  value={form.brand_id}
                  onChange={handleBasicChange}
                  disabled={masterLoading}
                >
                  <option value="">No Brand</option>

                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>

                {brandError && (
                  <small className="product-image-error">
                    {brandError}
                  </small>
                )}
              </div>

              <div className="product-field product-field-full">
                <label>Short Description</label>
                <input
                  name="short_description"
                  value={form.short_description}
                  onChange={handleBasicChange}
                  placeholder="Enter a short product description"
                  maxLength={500}
                />
              </div>

              <div className="product-field product-field-full">
                <label>Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleBasicChange}
                  placeholder="Enter complete product description"
                  rows={5}
                />
              </div>

            </div>

            <button
              type="button"
              className="product-add-variant-btn"
              style={{ marginTop: 18 }}
              onClick={loadMasterData}
              disabled={masterLoading}
            >
              {masterLoading ? "Loading..." : "Refresh Categories & Brands"}
            </button>
          </section>

          {/* TAX INFORMATION */}
          <section className="product-form-card">
            <div className="product-section-heading">
              <div>
                <h2>Tax Information</h2>
                <p>Configure HSN and GST details.</p>
              </div>
            </div>

            <div className="product-form-grid">
              <div className="product-field">
                <label>HSN / Tax Code</label>
                <input
                  name="tax_code"
                  value={form.tax_code}
                  onChange={handleBasicChange}
                  placeholder="Enter HSN code"
                />
              </div>

              <div className="product-field">
                <label>GST Rate (%)</label>
                <input
                  type="number"
                  name="tax_rate"
                  value={form.tax_rate}
                  onChange={handleBasicChange}
                  min="0"
                  max="100"
                  step="0.01"
                />
              </div>

              <div className="product-field product-featured-field">
                <label>Featured Product</label>

                <label className="product-switch">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        is_featured: event.target.checked,
                      }))
                    }
                  />

                  <span className="product-switch-slider" />
                  <span>Show as featured</span>
                </label>
              </div>
            </div>
          </section>

          {/* PRODUCT IMAGES */}
          <section className="product-form-card">
            <div className="product-section-heading">
              <div>
                <h2>Product Images</h2>
                <p>Upload up to 10 product images. First image will be primary.</p>
              </div>
            </div>

            <label className="product-image-upload">
              <Upload size={24} />
              <strong>Click to upload images</strong>
              <span>PNG, JPG, JPEG or WEBP · Maximum 10 images</span>

              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageSelect}
              />
            </label>

            {imageError && (
              <p className="product-image-error">{imageError}</p>
            )}

            {images.length > 0 && (
              <div className="product-image-preview-grid">
                {images.map((file, index) => (
                  <div
                    className="product-image-preview"
                    key={`${file.name}-${index}`}
                  >
                    <img
                      src={selectedImageUrls[index]}
                      alt={file.name}
                    />

                    {index === 0 && (
                      <span className="product-primary-label">
                        Primary
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      aria-label="Remove image"
                    >
                      <X size={15} />
                    </button>

                    <small>{file.name}</small>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* PRODUCT VARIANTS */}
          <section className="product-form-card">
            <div className="product-section-heading product-variant-heading">
              <div>
                <h2>Product Variants</h2>
                <p>Add SKU, pricing and initial stock for each variant.</p>
              </div>

              <button
                type="button"
                className="product-add-variant-btn"
                onClick={addVariant}
              >
                <Plus size={16} />
                Add Variant
              </button>
            </div>

            {variants.map((variant, index) => (
              <div className="product-variant-card" key={index}>

                <div className="product-variant-card-header">
                  <div>
                    <h3>Variant {index + 1}</h3>

                    {variant.is_default && (
                      <span className="product-default-label">
                        Default Variant
                      </span>
                    )}
                  </div>

                  <div className="product-variant-actions">
                    <label className="product-default-checkbox">
                      <input
                        type="radio"
                        name="default_variant"
                        checked={variant.is_default}
                        onChange={() => setDefaultVariant(index)}
                      />
                      Default
                    </label>

                    {variants.length > 1 && (
                      <button
                        type="button"
                        className="product-remove-variant"
                        onClick={() => removeVariant(index)}
                        title="Remove variant"
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="product-form-grid">

                  <div className="product-field">
                    <label>Variant Name</label>
                    <input
                      value={variant.variant_name}
                      onChange={(event) =>
                        handleVariantChange(
                          index,
                          "variant_name",
                          event.target.value
                        )
                      }
                      placeholder="Example: Large / Red"
                    />
                  </div>

                  <div className="product-field">
                    <label>SKU <span>*</span></label>
                    <input
                      value={variant.sku}
                      onChange={(event) =>
                        handleVariantChange(index, "sku", event.target.value)
                      }
                      placeholder="Enter unique SKU"
                      required
                    />
                  </div>

                  <div className="product-field">
                    <label>Barcode</label>
                    <input
                      value={variant.barcode}
                      onChange={(event) =>
                        handleVariantChange(
                          index,
                          "barcode",
                          event.target.value
                        )
                      }
                      placeholder="Enter barcode"
                    />
                  </div>

                  <div className="product-field">
                    <label>Price (₹) <span>*</span></label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={variant.price}
                      onChange={(event) =>
                        handleVariantChange(index, "price", event.target.value)
                      }
                      placeholder="0.00"
                      required
                    />
                  </div>

                  <div className="product-field">
                    <label>Sale Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={variant.sale_price}
                      onChange={(event) =>
                        handleVariantChange(
                          index,
                          "sale_price",
                          event.target.value
                        )
                      }
                      placeholder="Optional"
                    />
                  </div>

                  <div className="product-field">
                    <label>Cost Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={variant.cost_price}
                      onChange={(event) =>
                        handleVariantChange(
                          index,
                          "cost_price",
                          event.target.value
                        )
                      }
                      placeholder="Optional"
                    />
                  </div>

                  <div className="product-field">
                    <label>Weight (grams)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={variant.weight_grams}
                      onChange={(event) =>
                        handleVariantChange(
                          index,
                          "weight_grams",
                          event.target.value
                        )
                      }
                      placeholder="Optional"
                    />
                  </div>

                </div>

                <div className="product-variant-subheading">
                  Variant Options <span>(Optional)</span>
                </div>

                <div className="product-form-grid product-options-grid">
                  {[1, 2, 3].map((optionNumber) => (
                    <React.Fragment key={optionNumber}>

                      <div className="product-field">
                        <label>Option {optionNumber} Name</label>
                        <input
                          value={variant[`option${optionNumber}_name`]}
                          onChange={(event) =>
                            handleVariantChange(
                              index,
                              `option${optionNumber}_name`,
                              event.target.value
                            )
                          }
                          placeholder="Example: Color"
                        />
                      </div>

                      <div className="product-field">
                        <label>Option {optionNumber} Value</label>
                        <input
                          value={variant[`option${optionNumber}_value`]}
                          onChange={(event) =>
                            handleVariantChange(
                              index,
                              `option${optionNumber}_value`,
                              event.target.value
                            )
                          }
                          placeholder="Example: Red"
                        />
                      </div>

                    </React.Fragment>
                  ))}
                </div>

                <div className="product-variant-subheading">
                  Initial Inventory
                </div>

                <div className="product-form-grid">

                  <div className="product-field">
                    <label>Opening Stock</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={variant.opening_stock}
                      onChange={(event) =>
                        handleVariantChange(
                          index,
                          "opening_stock",
                          event.target.value
                        )
                      }
                    />
                  </div>

                  <div className="product-field">
                    <label>Reorder Level</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={variant.reorder_level}
                      onChange={(event) =>
                        handleVariantChange(
                          index,
                          "reorder_level",
                          event.target.value
                        )
                      }
                    />
                  </div>

                  <div className="product-field">
                    <label>Variant Status</label>
                    <select
                      value={variant.status}
                      onChange={(event) =>
                        handleVariantChange(
                          index,
                          "status",
                          event.target.value
                        )
                      }
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                      <option value="ARCHIVED">Archived</option>
                    </select>
                  </div>

                </div>
              </div>
            ))}
          </section>

          {/* PRODUCT STATUS */}
          <section className="product-form-card">
            <div className="product-section-heading">
              <div>
                <h2>Product Status</h2>
                <p>Choose the product's current status.</p>
              </div>
            </div>

            <div className="product-field product-status-field">
              <label>Status</label>

              <select
                name="status"
                value={form.status}
                onChange={handleBasicChange}
              >
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </section>

          {/* FORM ACTIONS */}
          <div className="product-create-footer">
            <button
              type="button"
              className="product-cancel-btn"
              onClick={() => navigate("/admin/products")}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="product-submit-btn"
              disabled={loading || masterLoading}
            >
              <Save size={17} />
              {loading ? "Creating Product..." : "Create Product"}
            </button>
          </div>

        </form>
      </div>
    </AdminLayout>
  );
};

export default ProductCreate;
