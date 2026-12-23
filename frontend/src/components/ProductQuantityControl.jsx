import React from "react";
import { useOutletContext } from "react-router-dom";
import { Minus, Plus } from "lucide-react";
import { getProductId, getProductStock } from "../utils/productHelpers.js";
import "./ProductQuantityControl.css";

export default function ProductQuantityControl({ product }) {
  const context = useOutletContext() || {};
  const { cart = [], addToCart, updateCartQty } = context;
  const id = getProductId(product);
  const item = cart.find((entry) => getProductId(entry) === id);
  const quantity = Number(item?.quantity || 0);
  const stock = getProductStock(product);

  const increase = () => {
    if (!id || stock <= quantity) return;
    if (quantity === 0) addToCart?.(product);
    else updateCartQty?.(id, quantity + 1);
  };
  const decrease = () => {
    if (quantity <= 0) return;
    updateCartQty?.(id, quantity - 1);
  };

  return (
    <div className="product-quantity-control" aria-label={`Quantity ${quantity}`}>
      <button type="button" onClick={decrease} disabled={quantity === 0} aria-label="Decrease quantity"><Minus size={15} /></button>
      <span aria-live="polite">{quantity}</span>
      <button type="button" onClick={increase} disabled={stock <= quantity} aria-label="Increase quantity"><Plus size={15} /></button>
    </div>
  );
}
