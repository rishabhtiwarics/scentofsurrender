import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowIcon, CloseIcon } from "../icons/Icons.jsx";
import { ShoppingBag, Truck, Tag } from "../common/Icons.jsx";
import { useCart } from "../../context/CartContext.jsx";
import CartCard from "./CartCard.jsx";

export default function CartSidebar() {
  const { isCartOpen, closeCart, cartItems, cartCount, cartSubtotal, checkout, cartLoading } = useCart();
  const navigate = useNavigate();

  const handleGoToCart = () => {
    closeCart();
    navigate("/cart");
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isCartOpen ? "is-visible" : ""}`}
        onClick={closeCart}
        aria-hidden="true"
      />
      <aside
        className={`cart-sidebar ${isCartOpen ? "is-open" : ""}`}
        aria-label="Shopping Cart"
      >
        <div className="cart-sidebar__top">
          <div className="cart-sidebar__title-wrap">
            <h3 className="cart-sidebar__title">Shopping Cart</h3>
            <span className="cart-sidebar__count-badge">{cartCount} items</span>
          </div>
          <button
            type="button"
            className="icon-btn cart-sidebar__close"
            onClick={closeCart}
            aria-label="Close cart"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="cart-sidebar__shipping-strip">
          {cartSubtotal >= 2000 ? (
            <span>🎉 You qualify for <strong>Free Express Shipping</strong>!</span>
          ) : (
            <span>
              Add Rs. {Math.round(2000 - cartSubtotal).toLocaleString("en-IN")} more for <strong>Free Express Shipping</strong>!
            </span>
          )}
        </div>

        <div className={`cart-sidebar__body ${cartItems.length === 0 ? "is-empty" : ""}`}>
          {cartItems.length === 0 ? (
            <div className="cart-sidebar__empty">
              <div className="cart-sidebar__empty-icon-wrap" aria-hidden="true">
                <div className="cart-sidebar__empty-icon">
                  <ShoppingBag size={28} />
                </div>
                <span className="cart-sidebar__empty-dot" />
              </div>

              <span className="cart-sidebar__empty-eyebrow">Shopping Bag</span>
              <h4 className="cart-sidebar__empty-title">Your Bag is Empty</h4>
              <p className="cart-sidebar__empty-text">
                Explore our signature alcohol-free perfumes and luxury skin care rituals crafted to
                leave a lasting impression.
              </p>

              <div className="cart-sidebar__empty-actions">
                <Link to="/shop" className="cart-sidebar__empty-primary" onClick={closeCart}>
                  <span>Discover Fragrances</span>
                  <ArrowIcon />
                </Link>
                <Link to="/skin-care" className="cart-sidebar__empty-secondary" onClick={closeCart}>
                  <span>Explore Skin Care</span>
                </Link>
              </div>

              <div className="cart-sidebar__empty-perks">
                <span>
                  <Truck size={14} />
                  Free Shipping ₹2,000+
                </span>
                <span>
                  <Tag size={14} />
                  2 Free Samples
                </span>
              </div>
            </div>
          ) : (
            <div className="cart-sidebar__items">
              {cartItems.map((item) => (
                <CartCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="cart-sidebar__footer">
            <div className="cart-sidebar__subtotal-row">
              <span className="cart-sidebar__subtotal-label">Subtotal</span>
              <span className="cart-sidebar__subtotal-val">
                Rs. {Math.round(cartSubtotal).toLocaleString("en-IN")}
              </span>
            </div>
            <p className="cart-sidebar__note">Shipping &amp; taxes calculated at checkout.</p>
            <div className="cart-sidebar__actions">
              <button
                type="button"
                className="cart-sidebar__view-btn"
                onClick={handleGoToCart}
              >
                <span>View Full Cart</span>
                <ArrowIcon />
              </button>
              <button
                type="button"
                className="cart-sidebar__checkout-btn"
                disabled={cartLoading}
                onClick={checkout}
              >
                {cartLoading ? "Updating..." : "Checkout Now"}
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
