import { resolveMediaUrl } from "./api.js";

/**
 * Return a stable product identifier string for routing and storage keys.
 */
export function getProductId(product) {
  return String(product?.product_id ?? product?.id ?? "");
}

/**
 * Return the display name for a product object.
 */
export function getProductName(product) {
  return product?.product_name || product?.name || "ZAYLO Product";
}

/**
 * Return the selling price as a finite number.
 */
export function getProductPrice(product) {
  return Number(product?.selling_price ?? product?.present_price ?? product?.price ?? 0);
}

/**
 * Return the MRP / original price as a finite number.
 */
export function getActualPrice(product) {
  return Number(product?.mrp ?? product?.actual_price ?? product?.oldPrice ?? 0);
}

/**
 * Return available stock count.
 */
export function getProductStock(product) {
  const raw = product?.stock_quantity ?? product?.stock;
  if (raw === undefined || raw === null || raw === "") {
    return product?.in_stock === false ? 0 : 10;
  }
  return Number(raw);
}

/**
 * Collect and resolve all product image URLs without duplicates.
 */
export function getProductImages(product) {
  const images = [];

  if (product?.image && typeof product.image === "string") {
    images.push(product.image);
  }

  if (Array.isArray(product?.images)) {
    images.push(...product.images);
  } else if (typeof product?.images === "string") {
    images.push(
      ...product.images
        .split(",")
        .map((img) => img.trim())
        .filter(Boolean)
    );
  }

  if (Array.isArray(product?.product_images)) {
    product.product_images.forEach((item) => {
      if (typeof item === "string") {
        images.push(item);
      } else if (item?.image) {
        images.push(item.image);
      }
    });
  }

  return [
    ...new Set(
      images
        .filter((img) => typeof img === "string" && img.trim() !== "")
        .map((img) => resolveMediaUrl(img))
        .filter(Boolean)
    ),
  ];
}

/**
 * Calculate percentage discount from MRP and selling price.
 */
export function calculateDiscount(price, oldPrice) {
  const current = Number(price);
  const original = Number(oldPrice);

  if (!original || original <= current) return 0;

  return Math.round(((original - current) / original) * 100);
}
