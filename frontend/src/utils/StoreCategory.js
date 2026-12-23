
// Legacy fashion records may use Women, Men or Kids as their category.
export function matchesStoreCategory(product, category) {
  const normalize = value => String(value ?? "").trim().toLowerCase();
  const actual = normalize(product?.category);
  const wanted = normalize(category);
  if (actual === wanted) return true;
  return wanted === "fashion" && ["women", "men", "kids", "womens", "mens"].includes(actual);
}
