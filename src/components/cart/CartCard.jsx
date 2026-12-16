import React from "react";
import { TrashIcon } from "../icons/Icons.jsx";
import { useCart } from "../../context/CartContext.jsx";

export default function CartCard({ item }) {
  const { updateQuantity, removeFromCart } = useCart();

  const handleDec = () => updateQuantity(item.id, item.quantity - 1);
  const handleInc = () => updateQuantity(item.id, item.quantity + 1);
  const handleRemove = () => removeFromCart(item.id);

  return (
    <div className="cart-card cart-card--sidebar">
      <div className="cart-card__image-wrap">
        <img src={item.src} alt={item.name} className="cart-card__img" />
      </div>
      <div className="cart-card__details">
        <div className="cart-card__header-row">
          <h4 className="cart-card__title">{item.name}</h4>
          <button
            type="button"
            className="cart-card__remove-btn"
            onClick={handleRemove}
            aria-label={`Remove ${item.name}`}
            title="Remove item"
          >
            <TrashIcon />
          </button>
        </div>
        {item.size && <span className="cart-card__meta">{item.size}</span>}
        <div className="cart-card__bottom-row">
          <span className="cart-card__price">{item.price}</span>
          <div className="cart-card__qty-control">
            <button
              type="button"
              className="cart-card__qty-btn"
              onClick={handleDec}
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="cart-card__qty-num">{item.quantity}</span>
            <button
              type="button"
              className="cart-card__qty-btn"
              onClick={handleInc}
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
