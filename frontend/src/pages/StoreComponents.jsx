
import React, { useEffect, useMemo, useState } from "react";

import {
  ShoppingBag,
  Package,
  Trash2,
  ImagePlus,
  Save,
  X,
  CheckCircle2,
  ClipboardList,
  ArrowUpDown,
  Tag,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Upload,
  Images,
  Clock,
} from "lucide-react";

import {
  fetchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../utils/store.js";

import "./StoreComponents.css";
import { useTranslation } from "react-i18next";

const MIN_PRODUCT_IMAGES = 3;
const MAX_PRODUCT_IMAGES = 6;

const DEFAULT_PLATFORMS = [
  "ZayloPe",
  "Amazon",
  "Flipkart",
  "Meesho",
  "Myntra",
  "Ajio",
];

const categoryOptions = [
  "Fashion",
  "Footwear",
  "Electronics",
  "Home & Living",
  "Beauty",
  "Accessories",
  "Mobiles",
  "Kitchen",
];

const subcategoryOptions = {
  Fashion: ["Men", "Women", "Kids"],
  Footwear: ["Men", "Women", "Kids"],
  Electronics: ["Mobiles", "Laptops", "Headphones", "Cameras"],
  "Home & Living": ["Living Room", "Bedroom", "Kitchen", "Home Decor"],
  Beauty: ["Skincare", "Makeup", "Haircare", "Fragrance"],
  Accessories: ["Bags", "Watches", "Jewellery", "Sunglasses"],
  Mobiles: ["Smartphones", "Tablets", "Mobile Accessories"],
  Kitchen: ["Cookware", "Appliances", "Storage"],
};

const categoryTranslationKeys = {
  Fashion: "fashion",
  Footwear: "footwear",
  Electronics: "electronics",
  "Home & Living": "homeLiving",
  Beauty: "beauty",
  Accessories: "accessories",
  Mobiles: "mobiles",
  Kitchen: "kitchen",
};

const subcategoryTranslationKeys = {
  Men: "men",
  Women: "women",
  Kids: "kids",
  Mobiles: "mobiles",
  Laptops: "laptops",
  Headphones: "headphones",
  Cameras: "cameras",
  "Living Room": "livingRoom",
  Bedroom: "bedroom",
  Kitchen: "kitchen",
  "Home Decor": "homeDecor",
  Skincare: "skincare",
  Makeup: "makeup",
  Haircare: "haircare",
  Fragrance: "fragrance",
  Bags: "bags",
  Watches: "watches",
  Jewellery: "jewellery",
  Sunglasses: "sunglasses",
  Smartphones: "smartphones",
  Tablets: "tablets",
  "Mobile Accessories": "mobileAccessories",
  Cookware: "cookware",
  Appliances: "appliances",
  Storage: "storage",
};

const translateCategory = (category, t) =>
  t(categoryTranslationKeys[category] || category);

const translateSubcategory = (subcategory, t) =>
  t(subcategoryTranslationKeys[subcategory] || subcategory);

const productTypeTranslationKeys = {
  "Regular Product": "regularProduct",
  "New Arrival": "newArrival",
  Trending: "trending",
  "Flash Deal": "flashDeal",
  "Top Deals Today": "topDealsToday",
  "Best Seller": "bestSeller",
};

const translateProductType = (type, t) =>
  t(productTypeTranslationKeys[type] || "regularProduct");

// ==========================================
// PRODUCT HELPERS
// ==========================================

const getPrice = (product) =>
  Number(product?.selling_price || product?.present_price || 0);

const getActualPrice = (product) =>
  Number(product?.mrp || product?.actual_price || 0);

const getStock = (product) =>
  Number(product?.stock_quantity ?? product?.stock ?? 0);

const getDiscount = (product) => {
  const actual = getActualPrice(product);
  const selling = getPrice(product);

  return actual > selling && actual > 0
    ? Math.round(((actual - selling) / actual) * 100)
    : 0;
};

const getUploadedImageRecords = (product) =>
  Array.isArray(product?.product_images)
    ? product.product_images
    : [];

const getImages = (product) => {
  const urlImages = Array.isArray(product?.images)
    ? product.images
    : typeof product?.images === "string"
      ? product.images.split(",").map((item) => item.trim()).filter(Boolean)
      : [];

  const uploadedImages = getUploadedImageRecords(product)
    .map((item) => item?.image)
    .filter(Boolean);

  return [...new Set([...uploadedImages, ...urlImages])];
};

// ==========================================
// FLASH DEAL DATE & TIME HELPERS
// ==========================================

const getLocalDateTimeValue = (dateValue) => {
  if (!dateValue) return "";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

const formatFlashDealDateTime = (dateValue) => {
  if (!dateValue) return "";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const getFlashDealState = (product) => {
  if (!product?.is_flash_deal) return "disabled";

  const start = product.flash_deal_start
    ? new Date(product.flash_deal_start).getTime()
    : NaN;

  const end = product.flash_deal_end
    ? new Date(product.flash_deal_end).getTime()
    : NaN;

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return "incomplete";
  }

  const now = Date.now();

  if (now < start) return "scheduled";
  if (now >= end) return "expired";

  return "active";
};

const getFlashDealStateFromForm = (form) => {
  if (form.type !== "Flash Deal") return "disabled";

  if (!form.flash_deal_start || !form.flash_deal_end) {
    return "incomplete";
  }

  const start = new Date(form.flash_deal_start).getTime();
  const end = new Date(form.flash_deal_end).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return "incomplete";
  }

  const now = Date.now();

  if (now < start) return "scheduled";
  if (now >= end) return "expired";

  return "active";
};

const getFlashDealStatusLabel = (state) => {
  switch (state) {
    case "scheduled":
      return "Scheduled";
    case "active":
      return "Active";
    case "expired":
      return "Expired";
    case "incomplete":
      return "Schedule incomplete";
    default:
      return "";
  }
};

// ==========================================
// PRODUCT TYPE MAPPING
// ==========================================

const getProductType = (product) => {
  if (product?.product_type) return product.product_type;
  if (product?.is_best_seller) return "Best Seller";
  if (product?.is_trending) return "Trending";
  if (product?.is_flash_deal) return "Flash Deal";
  if (product?.is_today_top_deal) return "Top Deals Today";

  return "Regular Product";
};

const getProductTypeFlags = (type) => ({
  is_trending: type === "Trending",
  is_flash_deal: type === "Flash Deal",
  is_today_top_deal: type === "Top Deals Today",
  is_best_seller: type === "Best Seller",
});

// ==========================================
// EMPTY PRODUCT FORM
// ==========================================

const emptyProductForm = () => ({
  type: "Regular Product",
  product_name: "",
  description: "",
  imageUrls: "",
  newImages: [],
  existingImages: [],
  deletedImageIds: [],
  mrp: "",
  selling_price: "",
  flash_deal_price: "",
  flash_deal_start: "",
  flash_deal_end: "",
  category: "Fashion",
  subcategory: "Men",
  stock: "",
  fabric_type: "",
  sizes: "",
  affiliate_marketing: "No",
  affiliate_platform: "ZayloPe",
  commission_type: "Percentage",
  commission_value: "",
  custom_platforms: [],
  published: true,
});

// ==========================================
// IMAGE HELPERS
// ==========================================

const getFormImageCount = (form) => {
  const existingCount = form.existingImages.length;
  const newCount = form.newImages.length;

  const urlCount = (form.imageUrls || "")
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean).length;

  return existingCount + newCount + urlCount;
};

const getImagePreviewItems = (form) => {
  const existing = form.existingImages.map((item) => ({
    key: `existing-${item.id}`,
    src: item.image,
    kind: "existing",
    id: item.id,
  }));

  const added = form.newImages.map((item, index) => ({
    key: `new-${index}-${item.name}`,
    src: item.preview,
    kind: "new",
    index,
  }));

  const urls = (form.imageUrls || "")
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((url, index) => ({
      key: `url-${index}-${url}`,
      src: url,
      kind: "url",
      url,
    }));

  return [...existing, ...added, ...urls];
};

const makeProductId = () =>
  `ZAYLO-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

// ==========================================
// NORMALIZE PRODUCT FROM BACKEND
// ==========================================

const normalizeProduct = (product) => ({
  ...product,
  stock: getStock(product),
  fabric_type:
    product.quality_fabric_type || product.fabric_type || "",
  flash_deal_price: product.flash_deal_price ?? "",
  flash_deal_start: product.flash_deal_start || "",
  flash_deal_end: product.flash_deal_end || "",
  affiliate_marketing: product.affiliate_enabled ? "Yes" : "No",
  affiliate_platform: product.affiliate_platform || "ZayloPe",
  commission_type: product.commission_type || "Percentage",
  commission_value: product.commission_value ?? "",
  custom_platforms: Array.isArray(product.custom_platforms)
    ? product.custom_platforms
    : [],
  published: Boolean(product.status),
  status: Boolean(product.status),
  status_label: product.status ? "Published" : "Draft",
  type: getProductType(product),
});

// ==========================================
// FORM DATA BUILDER
// ==========================================

function buildProductFormData(form, productId) {
  const data = new FormData();

  data.append("product_id", productId || makeProductId());
  data.append("product_name", form.product_name.trim());
  data.append("description", form.description.trim());
  data.append("category", form.category);
  data.append("subcategory", form.subcategory || "");
  data.append("mrp", String(Number(form.mrp)));
  data.append("selling_price", String(Number(form.selling_price)));
  data.append("stock_quantity", String(Number(form.stock)));
  data.append("quality_fabric_type", form.fabric_type.trim());
  data.append("sizes", form.sizes.trim());
  data.append("product_type", form.type);

  const affiliateEnabled = form.affiliate_marketing === "Yes";

  data.append("affiliate_enabled", String(affiliateEnabled));

  data.append(
    "affiliate_platform",
    affiliateEnabled ? (form.affiliate_platform || "").trim() : ""
  );

  data.append("commission_type", form.commission_type || "Percentage");

  data.append(
    "commission_value",
    String(
      affiliateEnabled ? Number(form.commission_value || 0) : 0
    )
  );

  data.append("status", String(Boolean(form.published)));

  const typeFlags = getProductTypeFlags(form.type);

  data.append("is_trending", String(typeFlags.is_trending));
  data.append("is_flash_deal", String(typeFlags.is_flash_deal));
  data.append("is_today_top_deal", String(typeFlags.is_today_top_deal));
  data.append("is_best_seller", String(typeFlags.is_best_seller));

  // Flash Deal fields are separate from the normal selling price.
  if (form.type === "Flash Deal") {
    data.append("flash_deal_price", String(Number(form.flash_deal_price)));

    data.append(
      "flash_deal_start",
      new Date(form.flash_deal_start).toISOString()
    );

    data.append(
      "flash_deal_end",
      new Date(form.flash_deal_end).toISOString()
    );
  }

  const imageUrls = (form.imageUrls || "")
    .split(/\r?\n|,/)
    .map((url) => url.trim())
    .filter(Boolean);

  data.append("images", imageUrls.join(","));

  form.newImages.forEach((item) => {
    data.append("uploaded_images", item.file);
  });

  if (form.deletedImageIds.length) {
    data.append("delete_image_ids", form.deletedImageIds.join(","));
  }

  return data;
}

// ==========================================
// FORM VALIDATION
// ==========================================

function validateProductForm(form, t) {
  const imageCount = getFormImageCount(form);

  if (imageCount < MIN_PRODUCT_IMAGES) {
    return t("addAtLeastImages", {
      min: MIN_PRODUCT_IMAGES,
      count: imageCount,
    });
  }

  if (imageCount > MAX_PRODUCT_IMAGES) {
    return t("maximumImagesAllowed", {
      max: MAX_PRODUCT_IMAGES,
      count: imageCount,
    });
  }

  if (!form.product_name.trim()) {
    return t("pleaseEnterProductName");
  }

  const actualPrice = Number(form.mrp);
  const sellingPrice = Number(form.selling_price);
  const stock = Number(form.stock);

  if (!Number.isFinite(actualPrice) || actualPrice <= 0) {
    return t("enterValidActualPrice");
  }

  if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
    return t("enterValidPresentPrice");
  }

  if (sellingPrice > actualPrice) {
    return t("presentPriceCannotExceedActual");
  }

  if (!Number.isInteger(stock) || stock < 0) {
    return t("enterValidStockQuantity");
  }

  // Flash Deal validation
  if (form.type === "Flash Deal") {
    const dealPrice = Number(form.flash_deal_price);

    if (!Number.isFinite(dealPrice) || dealPrice <= 0) {
      return "Please enter a valid Flash Deal price.";
    }

    if (dealPrice >= sellingPrice) {
      return "Flash Deal price must be lower than the normal present price.";
    }

    if (!form.flash_deal_start) {
      return "Please select Flash Deal start date and time.";
    }

    if (!form.flash_deal_end) {
      return "Please select Flash Deal end date and time.";
    }

    const startDate = new Date(form.flash_deal_start);
    const endDate = new Date(form.flash_deal_end);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime())
    ) {
      return "Please select valid Flash Deal dates and times.";
    }

    if (endDate.getTime() <= startDate.getTime()) {
      return "Flash Deal end date and time must be after the start date and time.";
    }

    if (endDate.getTime() <= Date.now()) {
      return "Flash Deal end date and time must be in the future.";
    }
  }

  if (form.affiliate_marketing === "Yes") {
    if (!form.affiliate_platform?.trim()) {
      return t("selectAffiliatePlatformError");
    }

    if (!["Percentage", "Fixed"].includes(form.commission_type)) {
      return t("selectValidCommissionType");
    }

    const commission = Number(form.commission_value);

    if (!Number.isFinite(commission) || commission <= 0) {
      return t("commissionGreaterThanZero");
    }

    if (
      form.commission_type === "Percentage" &&
      commission > 100
    ) {
      return t("commissionCannotExceed100");
    }
  }

  return "";
}

// ==========================================
// IMAGE PREVIEW
// ==========================================

function ImagePreviewGrid({ form, onRemove }) {
  const { t } = useTranslation();
  const images = getImagePreviewItems(form);

  if (!images.length) return null;

  return (
    <div className="store-image-preview-grid">
      {images.map((item, index) => (
        <div className="store-image-preview" key={item.key}>
          <img
            src={item.src}
            alt={t("productPreview", { number: index + 1 })}
          />

          <span>
            {index === 0
              ? t("mainImage")
              : t("imageNumber", { number: index + 1 })}
          </span>

          <button
            type="button"
            onClick={() => onRemove(item)}
            aria-label={t("removeImageNumber", {
              number: index + 1,
            })}
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

// ==========================================
// ADD IMAGE FILES
// ==========================================

function addFilesToForm(form, files, t) {
  const currentCount = getFormImageCount(form);
  const remaining = MAX_PRODUCT_IMAGES - currentCount;

  if (files.length > remaining) {
    throw new Error(
      t("onlyMoreImagesCanAdd", {
        remaining,
        max: MAX_PRODUCT_IMAGES,
      })
    );
  }

  const validFiles = files.filter((file) =>
    file.type.startsWith("image/")
  );

  if (validFiles.length !== files.length) {
    throw new Error(t("selectImageFilesOnly"));
  }

  const newImages = validFiles.map((file) => ({
    file,
    name: file.name,
    preview: URL.createObjectURL(file),
  }));

  return {
    ...form,
    newImages: [...form.newImages, ...newImages],
  };
}

// ==========================================
// REMOVE IMAGE
// ==========================================

function removeImageFromForm(form, item) {
  if (item.kind === "existing") {
    return {
      ...form,
      existingImages: form.existingImages.filter(
        (image) => image.id !== item.id
      ),
      deletedImageIds: [...form.deletedImageIds, item.id],
    };
  }

  if (item.kind === "new") {
    const removed = form.newImages[item.index];

    if (removed?.preview) {
      URL.revokeObjectURL(removed.preview);
    }

    return {
      ...form,
      newImages: form.newImages.filter(
        (_, index) => index !== item.index
      ),
    };
  }

  return {
    ...form,
    imageUrls: form.imageUrls
      .split(/\r?\n|,/)
      .map((url) => url.trim())
      .filter((url) => url !== item.url)
      .join("\n"),
  };
}

// ==========================================
// FORM CONVERSION FOR EDIT
// ==========================================

function productToForm(product) {
  const uploadedImages = getUploadedImageRecords(product).map(
    (item) => ({
      id: item.id,
      image: item.image,
    })
  );

  const urlImages = Array.isArray(product.images)
    ? product.images
    : typeof product.images === "string"
      ? product.images.split(",").map((item) => item.trim()).filter(Boolean)
      : [];

  return {
    ...emptyProductForm(),
    type: getProductType(product),
    product_name: product.product_name || "",
    description: product.description || "",
    existingImages: uploadedImages,
    imageUrls: urlImages.join("\n"),
    mrp: String(getActualPrice(product) || ""),
    selling_price: String(getPrice(product) || ""),
    flash_deal_price: String(product.flash_deal_price ?? ""),
    flash_deal_start: getLocalDateTimeValue(product.flash_deal_start),
    flash_deal_end: getLocalDateTimeValue(product.flash_deal_end),
    category: product.category || "Fashion",
    subcategory:
      product.subcategory ||
      subcategoryOptions[product.category]?.[0] ||
      "",
    stock: String(getStock(product)),
    fabric_type:
      product.quality_fabric_type || product.fabric_type || "",
    sizes: Array.isArray(product.sizes)
      ? product.sizes.join(", ")
      : product.sizes || "",
    affiliate_marketing: product.affiliate_enabled ? "Yes" : "No",
    affiliate_platform: product.affiliate_platform || "ZayloPe",
    commission_type: product.commission_type || "Percentage",
    commission_value: product.commission_value ?? "",
    custom_platforms: [],
    published: Boolean(product.status),
  };
}

// ==========================================
// SHARED FORM FIELD HANDLERS
// ==========================================

function useProductFormHandlers(setForm, setError, t) {
  const updateField = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((old) => ({
      ...old,
      [name]: type === "checkbox" ? checked : value,
    }));

    setError("");
  };

  const updateCategory = (event) => {
    const category = event.target.value;

    setForm((old) => ({
      ...old,
      category,
      subcategory: subcategoryOptions[category]?.[0] || "",
    }));

    setError("");
  };

  const addImages = (event) => {
    const files = Array.from(event.target.files || []);

    if (!files.length) return;

    try {
      setForm((old) => addFilesToForm(old, files, t));
      setError("");
    } catch (error) {
      setError(error.message);
    }

    event.target.value = "";
  };

  const removeImage = (item) => {
    setForm((old) => removeImageFromForm(old, item));
    setError("");
  };

  return {
    updateField,
    updateCategory,
    addImages,
    removeImage,
  };
}

// ==========================================
// FLASH DEAL FORM FIELDS
// ==========================================

function FlashDealDateTimeField({ form, updateField }) {
  if (form.type !== "Flash Deal") return null;

  const state = getFlashDealStateFromForm(form);

  return (
    <div className="store-flash-deal-fields store-form-span-2">
      <div className="store-flash-deal-heading">
        <Clock size={20} />

        <div>
          <b>Flash Deal Schedule</b>
          <small>
            Set the special deal price and the exact time when the deal
            starts and ends.
          </small>
        </div>
      </div>

      <label className="store-form-field">
        <span>Flash Deal Price (₹) *</span>

        <input
          type="number"
          name="flash_deal_price"
          min="0.01"
          step="0.01"
          value={form.flash_deal_price || ""}
          onChange={updateField}
          placeholder="Enter Flash Deal price"
          required
        />

        <small>
          This price is separate from the normal present price.
        </small>
      </label>

      <div className="store-flash-deal-date-grid">
        <label className="store-form-field">
          <span>Deal Start Date & Time *</span>

          <input
            type="datetime-local"
            name="flash_deal_start"
            value={form.flash_deal_start || ""}
            onChange={updateField}
            required
          />
        </label>

        <label className="store-form-field">
          <span>Deal End Date & Time *</span>

          <input
            type="datetime-local"
            name="flash_deal_end"
            value={form.flash_deal_end || ""}
            min={form.flash_deal_start || undefined}
            onChange={updateField}
            required
          />
        </label>
      </div>

      <div className="store-flash-deal-preview">
        <Clock size={14} />

        <div>
          <strong>{getFlashDealStatusLabel(state)}</strong>

          {form.flash_deal_start && (
            <small>
              Starts: {formatFlashDealDateTime(form.flash_deal_start)}
            </small>
          )}

          {form.flash_deal_end && (
            <small>
              Ends: {formatFlashDealDateTime(form.flash_deal_end)}
            </small>
          )}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// BRAND
// ==========================================

export function Brand({ light = false }) {
  return (
    <div className={`store-brand ${light ? "store-brand-light" : ""}`}>
      <span className="store-brand-icon">
        <ShoppingBag size={18} />
      </span>
      <span className="store-brand-name">ZAYLO</span>
    </div>
  );
}

// ==========================================
// STAT CARD
// ==========================================

export function Stat({ icon: Icon, label, value, change }) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <i>{Icon ? <Icon size={17} /> : <Package size={17} />}</i>
      </div>
      <strong>{value}</strong>
      <small>{change}</small>
    </article>
  );
}

// ==========================================
// PRODUCT TYPE OPTIONS
// ==========================================

function ProductTypeOptions() {
  const { t } = useTranslation();

  return (
    <>
      <option value="Regular Product">{t("regularProduct")}</option>
      <option value="New Arrival">{t("newArrival")}</option>
      <option value="Trending">{t("trending")}</option>
      <option value="Flash Deal">{t("flashDeal")}</option>
      <option value="Top Deals Today">{t("topDealsToday")}</option>
      <option value="Best Seller">{t("bestSeller")}</option>
    </>
  );
}

// ==========================================
// AFFILIATE MARKETING
// ==========================================

function AffiliateMarketingFields({ form, setForm }) {
  const { t } = useTranslation();
  const [showAddPlatform, setShowAddPlatform] = useState(false);
  const [newPlatform, setNewPlatform] = useState("");

  const platforms = [
    ...DEFAULT_PLATFORMS,
    ...(form.custom_platforms || []),
  ];

  const handleAddPlatform = () => {
    const platform = newPlatform.trim();

    if (!platform) return;

    const existingPlatform = platforms.find(
      (item) => item.toLowerCase() === platform.toLowerCase()
    );

    if (existingPlatform) {
      setForm((prev) => ({
        ...prev,
        affiliate_platform: existingPlatform,
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        custom_platforms: [...(prev.custom_platforms || []), platform],
        affiliate_platform: platform,
      }));
    }

    setNewPlatform("");
    setShowAddPlatform(false);
  };

  return (
    <div className="affiliate-fields store-form-span-2">
      <h3>{t("affiliateMarketing")}</h3>

      <div className="store-form-field">
        <span>{t("affiliateMarketing")}</span>

        <select
          name="affiliate_marketing"
          value={form.affiliate_marketing}
          onChange={(event) => {
            setForm((prev) => ({
              ...prev,
              affiliate_marketing: event.target.value,
            }));
          }}
        >
          <option value="No">{t("no")}</option>
          <option value="Yes">{t("yes")}</option>
        </select>
      </div>

      {form.affiliate_marketing === "Yes" && (
        <>
          <div className="store-form-field">
            <span>{t("affiliatePlatform")}</span>

            <select
              name="affiliate_platform"
              value={form.affiliate_platform || ""}
              onChange={(event) => {
                if (event.target.value === "__add_new_platform__") {
                  setShowAddPlatform(true);
                  return;
                }

                setForm((prev) => ({
                  ...prev,
                  affiliate_platform: event.target.value,
                }));
              }}
            >
              <option value="">{t("selectAffiliatePlatform")}</option>

              {platforms.map((platform) => (
                <option key={platform} value={platform}>
                  {platform}
                </option>
              ))}

              <option value="__add_new_platform__">
                {t("addNewPlatform")}
              </option>
            </select>

            {showAddPlatform && (
              <div className="affiliate-add-platform">
                <input
                  type="text"
                  value={newPlatform}
                  onChange={(event) => setNewPlatform(event.target.value)}
                  placeholder={t("enterNewPlatformName")}
                />

                <button type="button" onClick={handleAddPlatform}>
                  {t("addPlatform")}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowAddPlatform(false);
                    setNewPlatform("");
                  }}
                >
                  {t("cancel")}
                </button>
              </div>
            )}

            {!showAddPlatform && (
              <button
                type="button"
                onClick={() => setShowAddPlatform(true)}
              >
                {t("addNewPlatform")}
              </button>
            )}
          </div>

          <label className="store-form-field">
            <span>{t("commissionType")}</span>

            <select
              name="commission_type"
              value={form.commission_type || "Percentage"}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  commission_type: event.target.value,
                }))
              }
            >
              <option value="Percentage">{t("percentage")}</option>
              <option value="Fixed">{t("fixedAmount")}</option>
            </select>
          </label>

          <label className="store-form-field">
            <span>
              {form.commission_type === "Fixed"
                ? t("fixedCommissionAmount")
                : t("commissionPercentage")}
            </span>

            <input
              type="number"
              name="commission_value"
              min="0"
              step="0.01"
              value={form.commission_value || ""}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  commission_value: event.target.value,
                }))
              }
              placeholder={
                form.commission_type === "Fixed"
                  ? t("enterFixedCommissionAmount")
                  : t("enterCommissionPercentageRange")
              }
            />
          </label>
        </>
      )}
    </div>
  );
}

// ==========================================
// ADD PRODUCT FORM
// ==========================================

export function ProductDetailsForm({
  user,
  creatorRole = "admin",
  onSubmitted,
}) {
  const { t } = useTranslation();
  const [form, setForm] = useState(emptyProductForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [savedProduct, setSavedProduct] = useState(null);

  const {
    updateField,
    updateCategory,
    addImages,
    removeImage,
  } = useProductFormHandlers(setForm, setError, t);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const validationError = validateProductForm(form, t);

    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);

    try {
      const formData = buildProductFormData(form);
      const product = await createProduct(formData);

      setSavedProduct(normalizeProduct(product));

      form.newImages.forEach((item) => {
        URL.revokeObjectURL(item.preview);
      });

      setForm(emptyProductForm());
      setShowSuccess(true);
    } catch (saveError) {
      console.error("Product create error:", saveError);
      setError(saveError.message || t("unableToSaveProduct"));
    } finally {
      setSaving(false);
    }
  };

  const goToProducts = () => {
    setShowSuccess(false);

    if (typeof onSubmitted === "function") {
      onSubmitted(savedProduct);
    }
  };

  const imageCount = getFormImageCount(form);

  return (
    <section className="admin-panel full-panel store-product-form-panel">
      <div className="store-component-heading">
        <div>
          <span className="eyebrow">{t("productManagement")}</span>
          <h2>{t("addNewProduct")}</h2>
          <p>{t("enterProductInformation")}</p>
        </div>

        <span className="store-form-heading-icon">
          <ImagePlus size={21} />
        </span>
      </div>

      <form className="store-product-form" onSubmit={handleSubmit}>
        <div className="store-form-grid">
          <label className="store-form-field">
            <span>{t("productType")} *</span>
            <select
              name="type"
              value={form.type}
              onChange={updateField}
              required
            >
              <ProductTypeOptions />
            </select>
          </label>

          <FlashDealDateTimeField
            form={form}
            updateField={updateField}
          />

          <label className="store-form-field">
            <span>{t("productName")} *</span>
            <input
              name="product_name"
              value={form.product_name}
              onChange={updateField}
              placeholder={t("enterProductName")}
              maxLength={200}
              required
            />
          </label>

          <label className="store-form-field">
            <span>{t("category")} *</span>
            <select
              name="category"
              value={form.category}
              onChange={updateCategory}
              required
            >
              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {translateCategory(category, t)}
                </option>
              ))}
            </select>
          </label>

          <label className="store-form-field">
            <span>{t("subcategory")} *</span>
            <select
              name="subcategory"
              value={form.subcategory}
              onChange={updateField}
              required
            >
              {(subcategoryOptions[form.category] || []).map((item) => (
                <option key={item} value={item}>
                  {translateSubcategory(item, t)}
                </option>
              ))}
            </select>
          </label>

          <div className="store-form-field store-form-span-2 store-image-manager">
            <span>
              {t("productImages")} * (
              {t("minimumImagesMaximum", {
                min: MIN_PRODUCT_IMAGES,
                max: MAX_PRODUCT_IMAGES,
              })}
              )
            </span>

            <label className="store-image-upload">
              <Upload size={19} />
              <b>{t("chooseProductImages")}</b>
              <small>{t("imageFileTypesHelp")}</small>

              <input
                type="file"
                accept="image/*"
                multiple
                onChange={addImages}
                disabled={imageCount >= MAX_PRODUCT_IMAGES}
              />
            </label>

            <label className="store-form-field store-image-url-field">
              <span>{t("addImageUrls")}</span>
              <textarea
                name="imageUrls"
                value={form.imageUrls}
                onChange={updateField}
                rows={3}
                placeholder={t("pasteImageUrls")}
              />
            </label>

            <div className="store-image-count">
              {t("imagesAdded")}:{" "}
              <b>{imageCount}/{MAX_PRODUCT_IMAGES}</b>
              <small>
                {t("addAtLeastImagesToSave", {
                  min: MIN_PRODUCT_IMAGES,
                })}
              </small>
            </div>

            <ImagePreviewGrid form={form} onRemove={removeImage} />

            <small>{t("combineUploadedImagesAndUrls")}</small>
          </div>

          <label className="store-form-field store-form-span-2">
            <span>{t("description")}</span>
            <textarea
              name="description"
              value={form.description}
              onChange={updateField}
              placeholder={t("writeProductDescription")}
              rows={4}
            />
          </label>

          <label className="store-form-field">
            <span>{t("actualPrice")} (₹) *</span>
            <input
              name="mrp"
              type="number"
              min="0.01"
              step="0.01"
              value={form.mrp}
              onChange={updateField}
              placeholder={t("examplePrice")}
              required
            />
          </label>

          <label className="store-form-field">
            <span>{t("presentPrice")} (₹) *</span>
            <input
              name="selling_price"
              type="number"
              min="0.01"
              step="0.01"
              value={form.selling_price}
              onChange={updateField}
              placeholder={t("examplePrice")}
              required
            />
          </label>

          <label className="store-form-field">
            <span>{t("stockQuantity")} *</span>
            <input
              name="stock"
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={updateField}
              placeholder={t("availableQuantity")}
              required
            />
          </label>

          <label className="store-form-field">
            <span>{t("fabricQualityType")}</span>
            <input
              name="fabric_type"
              value={form.fabric_type}
              onChange={updateField}
              placeholder={t("exampleCotton")}
            />
          </label>

          <label className="store-form-field">
            <span>{t("availableSizes")}</span>
            <input
              name="sizes"
              value={form.sizes}
              onChange={updateField}
              placeholder="S, M, L, XL"
            />
            <small>{t("separateSizesWithCommas")}</small>
          </label>

          <AffiliateMarketingFields form={form} setForm={setForm} />

          <label className="store-publish-field store-form-span-2">
            <input
              name="published"
              type="checkbox"
              checked={form.published}
              onChange={updateField}
            />
            <span>
              <b>{t("publishToWebsite")}</b>
              <small>{t("publishedProductsStorefront")}</small>
            </span>
          </label>
        </div>

        {error && (
          <p className="store-form-message store-form-error" role="alert">
            {error}
          </p>
        )}

        <div className="store-form-actions">
          <button className="add-product" type="submit" disabled={saving}>
            <Save size={15} />
            {saving ? t("saving") : t("saveProduct")}
          </button>
        </div>
      </form>

      {showSuccess && (
        <div className="store-success-overlay" role="presentation">
          <section
            className="store-success-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="store-success-title"
          >
            <button
              type="button"
              className="store-success-close"
              onClick={() => setShowSuccess(false)}
              aria-label={t("closeSuccessMessage")}
            >
              <X size={18} />
            </button>

            <div className="store-success-icon">
              <CheckCircle2 size={34} />
            </div>

            <span className="eyebrow">{t("productManagement")}</span>
            <h2 id="store-success-title">
              {t("productSavedSuccessfully")}
            </h2>

            <p>
              <strong>{savedProduct?.product_name}</strong>{" "}
              {savedProduct?.published
                ? t("savedAsPublishedProduct")
                : t("savedAsDraft")}
            </p>

            <div className="store-success-actions">
              <button
                type="button"
                className="store-success-secondary"
                onClick={() => setShowSuccess(false)}
              >
                {t("addAnotherProduct")}
              </button>

              <button
                type="button"
                className="add-product"
                onClick={goToProducts}
              >
                {t("viewProducts")} <ChevronRight size={16} />
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

// ==========================================
// PRODUCT ACTIVITY
// ==========================================

export function AdminProductSubmissions({
  title = "Product activity",
}) {
  const { t } = useTranslation();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    fetchProducts()
      .then((data) => {
        if (active) {
          setProducts(
            Array.isArray(data) ? data.map(normalizeProduct) : []
          );
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="admin-panel full-panel">
      <div className="store-component-heading">
        <div>
          <span className="eyebrow">{t("storeActivity")}</span>
          <h2>
            {title === "Product activity" ? t("productActivity") : title}
          </h2>
          <p>{t("productsSavedInDatabase")}</p>
        </div>

        <span className="store-form-heading-icon">
          <ClipboardList size={21} />
        </span>
      </div>

      {loading ? (
        <div className="store-empty-state">
          <Package size={28} />
          <b>{t("loadingProducts")}</b>
        </div>
      ) : error ? (
        <p className="store-form-message store-form-error">{error}</p>
      ) : products.length === 0 ? (
        <div className="store-empty-state">
          <Package size={28} />
          <b>{t("noProductsYet")}</b>
          <span>{t("productsAddedFromDetailsAppearHere")}</span>
        </div>
      ) : (
        <div className="store-product-list">
          {products.map((product) => {
            const images = getImages(product);
            const flashState = getFlashDealState(product);

            return (
              <article
                className="store-product-row"
                key={product.product_id}
              >
                <div className="store-product-row-image">
                  {images[0] ? (
                    <img
                      src={images[0]}
                      alt={product.product_name || t("product")}
                    />
                  ) : (
                    <Package size={20} />
                  )}
                </div>

                <div className="store-product-row-info">
                  <b>{product.product_name || t("untitledProduct")}</b>
                  <span>
                    {translateCategory(product.category, t)} ·{" "}
                    {translateSubcategory(product.subcategory, t)}
                  </span>
                  <small>
                    ₹{getPrice(product).toLocaleString("en-IN")} ·{" "}
                    {t("stock")}: {getStock(product)} ·{" "}
                    {t("imagesCount", { count: images.length })}
                  </small>

                  {product.type === "Flash Deal" && (
                    <small className="store-flash-deal-list-expiry">
                      <Clock size={12} />
                      {getFlashDealStatusLabel(flashState)}
                      {product.flash_deal_start &&
                        ` · Starts: ${formatFlashDealDateTime(product.flash_deal_start)}`}
                      {product.flash_deal_end &&
                        ` · Ends: ${formatFlashDealDateTime(product.flash_deal_end)}`}
                    </small>
                  )}
                </div>

                <span className="status-pill">
                  {product.status ? t("published") : t("draft")}
                </span>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ==========================================
// ADMIN PRODUCT CARD
// ==========================================

function AdminProductCard({
  product,
  onDelete,
  onEdit,
  confirming = false,
}) {
  const { t } = useTranslation();
  const discount = getDiscount(product);
  const images = getImages(product);
  const flashDeal = product.type === "Flash Deal";
  const flashState = getFlashDealState(product);

  return (
    <article className="admin-product-card">
      <div className="admin-product-card-image">
        {images[0] ? (
          <img
            src={images[0]}
            alt={product.product_name || t("product")}
          />
        ) : (
          <div className="admin-product-no-image">
            <Package size={36} />
            <span>{t("noImage")}</span>
          </div>
        )}

        <span className="admin-product-type">
          {translateProductType(product.type, t)}
        </span>

        {flashDeal && (
          <span
            className={`admin-flash-deal-expiry ${
              flashState === "expired" ? "expired" : ""
            }`}
          >
            <Clock size={12} />
            {getFlashDealStatusLabel(flashState)}
          </span>
        )}

        {discount > 0 && (
          <span className="admin-product-discount">
            {discount}% {t("off")}
          </span>
        )}

        {images.length > 1 && (
          <span className="admin-product-image-count">
            <Images size={12} />{" "}
            {t("photosCount", { count: images.length })}
          </span>
        )}
      </div>

      <div className="admin-product-card-body">
        <div className="admin-product-card-category">
          <Tag size={12} />
          {product.category
            ? translateCategory(product.category, t)
            : t("uncategorized")}
          {product.subcategory &&
            ` / ${translateSubcategory(product.subcategory, t)}`}
        </div>

        <h3>{product.product_name || t("untitledProduct")}</h3>

        <p className="admin-product-description">
          {product.description || t("noDescriptionAdded")}
        </p>

        <div className="admin-product-prices">
          <strong>
            ₹{getPrice(product).toLocaleString("en-IN")}
          </strong>

          {getActualPrice(product) > getPrice(product) && (
            <del>
              ₹{getActualPrice(product).toLocaleString("en-IN")}
            </del>
          )}
        </div>

        {flashDeal && (
          <div className="store-admin-flash-summary">
            <small>
              Flash Deal Price:{" "}
              <strong>
                ₹{Number(product.flash_deal_price || 0).toLocaleString("en-IN")}
              </strong>
            </small>

            {product.flash_deal_start && (
              <small>
                Starts: {formatFlashDealDateTime(product.flash_deal_start)}
              </small>
            )}

            {product.flash_deal_end && (
              <small>
                Ends: {formatFlashDealDateTime(product.flash_deal_end)}
              </small>
            )}
          </div>
        )}

        <div className="admin-product-meta">
          <span>
            {t("stock")}: <b>{getStock(product)}</b>
          </span>
          <span>
            {product.quality_fabric_type ||
              product.fabric_type ||
              t("fabricNotSpecified")}
          </span>
        </div>

        <div className="admin-product-card-footer">
          <span
            className={`admin-product-status ${
              product.status ? "published" : "draft"
            }`}
          >
            <i />
            {product.status ? t("published") : t("draft")}
          </span>

          <div className="admin-product-card-actions">
            <button
              type="button"
              className="admin-product-edit"
              onClick={onEdit}
            >
              <Pencil size={14} /> {t("edit")}
            </button>

            <button
              type="button"
              className={`admin-product-delete ${
                confirming ? "confirming" : ""
              }`}
              onClick={onDelete}
              aria-label={
                confirming
                  ? t("confirmProductDeletion")
                  : t("deleteProductNamed", {
                      name: product.product_name || t("product"),
                    })
              }
              title={confirming ? t("confirmDelete") : t("deleteProduct")}
            >
              {confirming ? (
                <CheckCircle2 size={16} />
              ) : (
                <Trash2 size={16} />
              )}
              {confirming ? t("confirm") : t("delete")}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

// ==========================================
// EDIT PRODUCT MODAL
// ==========================================

function EditProductModal({ product, onClose, onSave }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(() => productToForm(product));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const {
    updateField,
    updateCategory,
    addImages,
    removeImage,
  } = useProductFormHandlers(setForm, setError, t);

  useEffect(() => {
    return () => {
      form.newImages.forEach((item) => {
        URL.revokeObjectURL(item.preview);
      });
    };
  }, [form.newImages]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const validationError = validateProductForm(form, t);

    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);

    try {
      const formData = buildProductFormData(
        form,
        product.product_id
      );

      const updated = await updateProduct(
        product.product_id,
        formData
      );

      onSave(normalizeProduct(updated));
    } catch (saveError) {
      console.error("Product update error:", saveError);
      setError(saveError.message || t("unableToUpdateProduct"));
    } finally {
      setSaving(false);
    }
  };

  const imageCount = getFormImageCount(form);

  return (
    <div
      className="store-edit-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="store-edit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="store-edit-title"
      >
        <div className="store-edit-heading">
          <div>
            <span className="eyebrow">{t("inventoryManagement")}</span>
            <h2 id="store-edit-title">{t("editProduct")}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t("closeEditForm")}
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="store-edit-grid">
            <label className="store-form-field">
              <span>{t("productName")} *</span>
              <input
                name="product_name"
                value={form.product_name}
                onChange={updateField}
                required
              />
            </label>

            <label className="store-form-field">
              <span>{t("productType")}</span>
              <select
                name="type"
                value={form.type}
                onChange={updateField}
              >
                <ProductTypeOptions />
              </select>
            </label>

            <FlashDealDateTimeField
              form={form}
              updateField={updateField}
            />

            <label className="store-form-field">
              <span>{t("category")}</span>
              <select
                name="category"
                value={form.category}
                onChange={updateCategory}
              >
                {categoryOptions.map((item) => (
                  <option key={item} value={item}>
                    {translateCategory(item, t)}
                  </option>
                ))}
              </select>
            </label>

            <label className="store-form-field">
              <span>{t("subcategory")}</span>
              <select
                name="subcategory"
                value={form.subcategory}
                onChange={updateField}
              >
                {(subcategoryOptions[form.category] || []).map((item) => (
                  <option key={item} value={item}>
                    {translateSubcategory(item, t)}
                  </option>
                ))}
              </select>
            </label>

            <label className="store-form-field">
              <span>{t("actualPrice")} (₹) *</span>
              <input
                name="mrp"
                type="number"
                min="0.01"
                step="0.01"
                value={form.mrp}
                onChange={updateField}
                required
              />
            </label>

            <label className="store-form-field">
              <span>{t("presentPrice")} (₹) *</span>
              <input
                name="selling_price"
                type="number"
                min="0.01"
                step="0.01"
                value={form.selling_price}
                onChange={updateField}
                required
              />
            </label>

            <label className="store-form-field">
              <span>{t("stock")} *</span>
              <input
                name="stock"
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={updateField}
                required
              />
            </label>

            <label className="store-form-field">
              <span>{t("fabricQualityType")}</span>
              <input
                name="fabric_type"
                value={form.fabric_type}
                onChange={updateField}
              />
            </label>

            <label className="store-form-field store-form-span-2">
              <span>{t("description")}</span>
              <textarea
                name="description"
                rows={3}
                value={form.description}
                onChange={updateField}
              />
            </label>

            <label className="store-form-field">
              <span>{t("availableSizes")}</span>
              <input
                name="sizes"
                value={form.sizes}
                onChange={updateField}
                placeholder="S, M, L, XL"
              />
            </label>

            <AffiliateMarketingFields form={form} setForm={setForm} />

            <div className="store-form-field store-form-span-2 store-image-manager">
              <span>
                {t("productImages")} * (
                {t("minimumImagesMaximum", {
                  min: MIN_PRODUCT_IMAGES,
                  max: MAX_PRODUCT_IMAGES,
                })}
                )
              </span>

              <label className="store-image-upload compact">
                <Upload size={17} />
                <b>{t("addMoreImages")}</b>
                <small>{t("selectImagesFromComputer")}</small>

                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={addImages}
                  disabled={imageCount >= MAX_PRODUCT_IMAGES}
                />
              </label>

              <label className="store-form-field store-image-url-field">
                <span>{t("imageUrls")}</span>
                <textarea
                  name="imageUrls"
                  value={form.imageUrls}
                  onChange={updateField}
                  rows={3}
                  placeholder={t("pasteImageUrls")}
                />
              </label>

              <div className="store-image-count">
                {t("imagesAdded")}:{" "}
                <b>{imageCount}/{MAX_PRODUCT_IMAGES}</b>
                <small>
                  {t("atLeastImagesRequired", {
                    min: MIN_PRODUCT_IMAGES,
                  })}
                </small>
              </div>

              <ImagePreviewGrid form={form} onRemove={removeImage} />
            </div>

            <label className="store-publish-field store-form-span-2">
              <input
                name="published"
                type="checkbox"
                checked={form.published}
                onChange={updateField}
              />
              <span>
                <b>{t("publishToWebsite")}</b>
                <small>{t("uncheckToSaveAsDraft")}</small>
              </span>
            </label>
          </div>

          {error && (
            <p className="store-form-message store-form-error" role="alert">
              {error}
            </p>
          )}

          <div className="store-edit-actions">
            <button
              type="button"
              className="store-edit-cancel"
              onClick={onClose}
            >
              {t("cancel")}
            </button>

            <button
              className="add-product"
              type="submit"
              disabled={saving}
            >
              <Save size={15} />
              {saving ? t("updating") : t("saveChanges")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

// ==========================================
// ALL PRODUCTS - ADMIN CRUD
// ==========================================

export const CustomerProducts = ({ selectedCategory = "All" }) => {
  const { t } = useTranslation();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [sortOrder, setSortOrder] = useState("ascending");
  const [categoryFilter, setCategoryFilter] = useState(
    selectedCategory === "All" ? "All Categories" : selectedCategory
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [notice, setNotice] = useState("");
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const pageSize = 6;

  const loadProducts = async () => {
    setLoading(true);
    setLoadError("");

    try {
      const data = await fetchProducts();

      setProducts(
        Array.isArray(data) ? data.map(normalizeProduct) : []
      );
    } catch (error) {
      setLoadError(error.message || t("unableToLoadProducts"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    setCategoryFilter(
      selectedCategory === "All" ? "All Categories" : selectedCategory
    );
    setCurrentPage(1);
  }, [selectedCategory]);

const dashboardMainCategories = [
  "Fashion",
  "Footwear",
  "Accessories",
  "Electronics",
];

const filteredProducts = products.filter((product) => {
  if (categoryFilter === "All Categories") return true;

  if (categoryFilter === "Other Products") {
    return !dashboardMainCategories.includes(product.category);
  }

  return product.category === categoryFilter;
});

  const sortedProducts = useMemo(
    () =>
      [...filteredProducts].sort((a, b) => {
        const diff = getPrice(a) - getPrice(b);
        return sortOrder === "ascending" ? diff : -diff;
      }),
    [filteredProducts, sortOrder]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(sortedProducts.length / pageSize)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * pageSize;

  const visibleProducts = sortedProducts.slice(
    startIndex,
    startIndex + pageSize
  );

  const pageNumbers = Array.from(
    { length: Math.min(totalPages, 5) },
    (_, index) =>
      Math.max(1, Math.min(currentPage - 2, totalPages - 4)) + index
  );

  const handleDelete = async (target) => {
    if (!target?.product_id) {
      setNotice(t("productIdMissing"));
      return;
    }

    setDeleting(true);
    setNotice("");

    try {
      await deleteProduct(target.product_id);

      setProducts((old) =>
        old.filter(
          (product) => product.product_id !== target.product_id
        )
      );

      setConfirmDelete(null);
      setNotice(t("productDeletedSuccessfully"));
    } catch (error) {
      setNotice(error.message || t("unableToDeleteProduct"));
    } finally {
      setDeleting(false);
    }
  };

  const handleEditSave = (updatedProduct) => {
    setProducts((old) =>
      old.map((product) =>
        product.product_id === updatedProduct.product_id
          ? updatedProduct
          : product
      )
    );

    setEditingProduct(null);
    setNotice(t("productUpdatedSuccessfully"));
  };

  const handleCategoryChange = (event) => {
    setCategoryFilter(event.target.value);
    setCurrentPage(1);
    setConfirmDelete(null);
  };

  const handleSortChange = (event) => {
    setSortOrder(event.target.value);
    setCurrentPage(1);
  };

  return (
    <section className="admin-panel full-panel admin-products-panel">
      <div className="store-component-heading">
        <div>
          <span className="eyebrow">{t("inventoryManagement")}</span>
          <h2>{t("allProducts")}</h2>
          <p>{t("manageProductsDescription")}</p>
        </div>

        <span className="store-form-heading-icon">
          <ShoppingBag size={21} />
        </span>
      </div>

      <div className="admin-products-toolbar">
        <label className="admin-category-filter">
          <span>{t("category")}</span>

          <select
            value={categoryFilter}
            onChange={handleCategoryChange}
          >
            <option value="All Categories">{t("allCategories")}</option>

            {categoryOptions.map((category) => (
              <option key={category} value={category}>
                {translateCategory(category, t)}
              </option>
            ))}

            {/* ADD HERE */}
            <option value="Other Products">Other Products</option>
</select>
        </label>

        <label className="admin-price-sort">
          <span>
            <ArrowUpDown size={15} /> {t("sortByPrice")}
          </span>

          <select value={sortOrder} onChange={handleSortChange}>
            <option value="ascending">{t("lowToHigh")}</option>
            <option value="descending">{t("highToLow")}</option>
          </select>
        </label>
      </div>

      <div className="admin-products-result-count">
        {t("showingProducts", {
          from: visibleProducts.length ? startIndex + 1 : 0,
          to: Math.min(startIndex + pageSize, sortedProducts.length),
          total: sortedProducts.length,
        })}
      </div>

      {notice && (
        <p
          className="store-form-message store-form-success"
          role="status"
        >
          {notice}
        </p>
      )}

      {loadError && (
        <p
          className="store-form-message store-form-error"
          role="alert"
        >
          {loadError}
          <button type="button" onClick={loadProducts}>
            {t("retry")}
          </button>
        </p>
      )}

      {loading ? (
        <div className="store-empty-state">
          <Package size={28} />
          <b>{t("loadingProductsFromDatabase")}</b>
        </div>
      ) : sortedProducts.length === 0 ? (
        <div className="store-empty-state">
          <Package size={28} />

          <b>
            {products.length === 0
              ? t("noProductsAddedYet")
              : t("noProductsInCategory")}
          </b>

          <span>
            {products.length === 0
              ? t("openProductDetailsFirst")
              : t("chooseAnotherCategory")}
          </span>
        </div>
      ) : (
        <div className="admin-products-grid">
          {visibleProducts.map((product, index) => {
            const key =
              product.product_id ||
              `${product.product_name || "product"}-${startIndex + index}`;

            const confirming = confirmDelete === key;

            return (
              <AdminProductCard
                key={key}
                product={product}
                confirming={confirming}
                onEdit={() => {
                  setEditingProduct(product);
                  setConfirmDelete(null);
                }}
                onDelete={() => {
                  if (confirming) {
                    handleDelete(product);
                  } else {
                    setConfirmDelete(key);
                    setNotice("");
                  }
                }}
              />
            );
          })}
        </div>
      )}

      {confirmDelete && (
        <div className="admin-delete-hint">
          {deleting
            ? t("deletingProduct")
            : t("deleteThisProductConfirm")}

          <button
            type="button"
            onClick={() => setConfirmDelete(null)}
            disabled={deleting}
          >
            {t("cancel")}
          </button>
        </div>
      )}

      {sortedProducts.length > pageSize && (
        <nav
          className="admin-products-pagination"
          aria-label={t("productPages")}
        >
          <button
            type="button"
            className="admin-page-arrow"
            disabled={currentPage === 1}
            onClick={() =>
              setCurrentPage((page) => Math.max(1, page - 1))
            }
          >
            <ChevronLeft size={16} /> {t("previous")}
          </button>

          <div className="admin-page-numbers">
            {pageNumbers.map((page) => (
              <button
                type="button"
                key={page}
                className={currentPage === page ? "active" : ""}
                aria-current={
                  currentPage === page ? "page" : undefined
                }
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="admin-page-arrow"
            disabled={currentPage === totalPages}
            onClick={() =>
              setCurrentPage((page) =>
                Math.min(totalPages, page + 1)
              )
            }
          >
            {t("next")} <ChevronRight size={16} />
          </button>
        </nav>
      )}

      {editingProduct && (
        <EditProductModal
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSave={handleEditSave}
        />
      )}
    </section>
  );
};

// ==========================================
// EMPTY STATE
// ==========================================

export const EmptyState = ({ icon: Icon, title, detail }) => {
  return (
    <div className="store-empty-state">
      <div className="store-empty-icon">
        {Icon && <Icon size={32} />}
      </div>
      <h3>{title}</h3>
      <p>{detail}</p>
    </div>
  );
};

// ==========================================
// EDITABLE PROFILE
// ==========================================

export const EditableProfile = ({ user }) => {
  const [name, setName] = React.useState(user?.name || "");
  const [phone, setPhone] = React.useState(user?.phone || "");
  const [message, setMessage] = React.useState("");

  const handleSave = () => {
    const updatedUser = {
      ...user,
      name: name.trim(),
      phone: phone.trim(),
    };

    sessionStorage.setItem(
      "zaylo_session",
      JSON.stringify(updatedUser)
    );

    setMessage("Profile updated successfully.");
  };

  return (
    <div className="profile-panel">
      <h2>Personal Information</h2>

      <div className="store-form-field">
        <label>Full Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your name"
        />
      </div>

      <div className="store-form-field">
        <label>Email Address</label>
        <input value={user?.email || ""} disabled />
      </div>

      <div className="store-form-field">
        <label>Phone Number</label>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Enter phone number"
        />
      </div>

      <button className="add-product" onClick={handleSave}>
        Save Changes
      </button>

      {message && <p>{message}</p>}
    </div>
  );
};

export const CustomerProductsAdmin = ({ selectedCategory = "All" }) => {
  return <CustomerProducts selectedCategory={selectedCategory} />;
};
