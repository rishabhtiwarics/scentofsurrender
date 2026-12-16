import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "../components/shop/ProductCard.jsx";
import { img } from "../data/assets.js";
import { ArrowIcon, TrashIcon } from "../components/icons/Icons.jsx";
import {
  ShoppingBag,
  ShieldCheck,
  Truck,
  Tag,
  CheckCircle2,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
} from "../components/common/Icons.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useStore } from "../context/StoreContext.jsx";

const FREE_SHIPPING_THRESHOLD = 2000;

const cartBenefits = [
  { title: "Complimentary Shipping", text: "On all orders above ₹2,000", icon: Truck },
  { title: "Free Samples", text: "2 luxury samples with every order", icon: Tag },
  { title: "Secure Checkout", text: "100% encrypted Shopify checkout", icon: ShieldCheck },
  { title: "Authentic Products", text: "100% original crafted fragrances", icon: CheckCircle2 },
];

export default function Cart() {
  const {
    cartItems,
    cartCount,
    cartSubtotal,
    cartTotal,
    cartDiscountAmount,
    appliedDiscountCodes,
    updateQuantity,
    removeFromCart,
    applyDiscountCode,
    checkout,
    cartLoading,
    cartError,
    isShopifyCart,
  } = useCart();

  const { products } = useStore();

  const [coupon, setCoupon] = useState("");
  const [demoDiscount, setDemoDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState("");
  const [couponOk, setCouponOk] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const res = await applyDiscountCode(coupon);
    setCouponOk(Boolean(res?.ok));
    setCouponMsg(res?.message || "");
    if (res?.demoDiscountPercent) {
      setDemoDiscount(Math.round((cartSubtotal * res.demoDiscountPercent) / 100));
    } else if (!isShopifyCart && !res?.ok) {
      setDemoDiscount(0);
    }
  };

  const activeDiscount = isShopifyCart ? cartDiscountAmount : demoDiscount;
  const shipping = cartSubtotal >= FREE_SHIPPING_THRESHOLD || cartSubtotal === 0 ? 0 : 150;
  const finalTotal = isShopifyCart
    ? Math.max(0, cartTotal + shipping)
    : Math.max(0, cartSubtotal - activeDiscount + shipping);

  const shippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - cartSubtotal);
  const shippingProgress = Math.min(100, Math.round((cartSubtotal / FREE_SHIPPING_THRESHOLD) * 100));
  const freeShippingUnlocked = shippingRemaining === 0 && cartSubtotal > 0;

  const recommendedProducts = useMemo(() => {
    const inBagHandles = new Set(
      cartItems.map((item) => item.productHandle || item.id)
    );
    const filtered = products.filter(
      (p) => !inBagHandles.has(p.handle || p.id)
    );
    return filtered.length >= 4 ? filtered : products;
  }, [products, cartItems]);

  const getVisibleSlides = () => {
    if (typeof window === "undefined") return 4;
    if (window.innerWidth < 480) return 1;
    if (window.innerWidth < 768) return 2;
    if (window.innerWidth < 1024) return 3;
    return 4;
  };

  const [visibleSlides, setVisibleSlides] = useState(getVisibleSlides);
  const [recIndex, setRecIndex] = useState(0);
  const [recPaused, setRecPaused] = useState(false);
  const touchStartXRef = useRef(null);

  useEffect(() => {
    const onResize = () => setVisibleSlides(getVisibleSlides());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const maxRecIndex = Math.max(0, recommendedProducts.length - visibleSlides);

  useEffect(() => {
    setRecIndex((prev) => Math.min(prev, maxRecIndex));
  }, [maxRecIndex]);

  useEffect(() => {
    if (recPaused || maxRecIndex === 0) return undefined;
    const timer = window.setInterval(() => {
      setRecIndex((prev) => (prev >= maxRecIndex ? 0 : prev + 1));
    }, 3000);
    return () => window.clearInterval(timer);
  }, [recPaused, maxRecIndex]);

  const slideRecPrev = () => {
    setRecIndex((prev) => (prev <= 0 ? maxRecIndex : prev - 1));
  };

  const slideRecNext = () => {
    setRecIndex((prev) => (prev >= maxRecIndex ? 0 : prev + 1));
  };

  const handleRecTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
    setRecPaused(true);
  };

  const handleRecTouchEnd = (e) => {
    if (touchStartXRef.current !== null) {
      const delta = e.changedTouches[0].clientX - touchStartXRef.current;
      if (delta > 45) slideRecPrev();
      else if (delta < -45) slideRecNext();
    }
    touchStartXRef.current = null;
    setRecPaused(false);
  };

  return (
    <main className="sos-cart-page">
      <section className="sos-cart__section">
        <div className="sos-cart__container">
          <div className="sos-cart__top-header">
            <nav className="sos-cart__breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span>/</span>
              <span>Cart</span>
            </nav>

            <div className="sos-cart__title-bar">
              <div>
                <span className="sos-cart__eyebrow-pill">Shopping Bag</span>
                <h1>
                  Your Cart
                  {cartCount > 0 && (
                    <span> ({cartCount} {cartCount === 1 ? "item" : "items"})</span>
                  )}
                </h1>
              </div>

              {cartItems.length > 0 && (
                <Link to="/shop" className="sos-cart__continue-link">
                  <ArrowIcon />
                  <span>Continue Shopping</span>
                </Link>
              )}
            </div>
          </div>

          {cartError && (
            <div className="sos-cart__alert" role="alert">
              {cartError}
            </div>
          )}

          {cartItems.length === 0 ? (
            <div className="sos-cart__empty">
              <div className="sos-cart__empty-content">
                <div className="sos-cart__empty-kicker">
                  <span className="sos-cart__empty-badge">
                    <ShoppingBag size={16} />
                  </span>
                  <span>Curated For You</span>
                </div>
                <h2>Your Scent Ritual Awaits</h2>
                <p>
                  Your shopping bag is currently empty. Explore our small-batch alcohol-free
                  fragrances and multi-zone hydrogel skin care crafted for lasting presence.
                </p>

                <div className="sos-cart__empty-actions">
                  <Link to="/shop" className="sos-cart__empty-btn-primary">
                    <span>Explore Perfumes</span>
                    <ArrowIcon />
                  </Link>
                  <Link to="/skin-care" className="sos-cart__empty-btn-secondary">
                    <span>Shop Skin Care</span>
                    <ArrowIcon />
                  </Link>
                </div>

                <div className="sos-cart__empty-perks">
                  <span>
                    <Truck size={14} />
                    Free Express Shipping above ₹2,000
                  </span>
                  <span>
                    <Tag size={14} />
                    2 Luxury Samples Included
                  </span>
                  <span>
                    <ShieldCheck size={14} />
                    Secure Shopify Checkout
                  </span>
                </div>
              </div>

              <div className="sos-cart__empty-visual" aria-hidden="true">
                <div className="sos-cart__empty-card-back">
                  <img src={img("sos-800_jpg.webp")} alt="" />
                </div>
                <div className="sos-cart__empty-card-front">
                  <img src={img("Untitled_design_8.webp")} alt="" />
                  <div className="sos-cart__empty-card-caption">
                    <span>SOS Archive</span>
                    <strong>Signature Fragrances</strong>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Upgraded Luxury Shipping Progress Card */}
              <div className={`sos-cart__shipping-card ${freeShippingUnlocked ? "is-unlocked" : ""}`}>
                <div className="sos-cart__shipping-left">
                  <div className="sos-cart__shipping-icon">
                    {freeShippingUnlocked ? <CheckCircle2 size={20} /> : <Truck size={20} />}
                  </div>
                  <div className="sos-cart__shipping-text">
                    <span className="sos-cart__shipping-kicker">
                      {freeShippingUnlocked ? "Delivery Perk Unlocked" : "Express Delivery Goal"}
                    </span>
                    <p>
                      {freeShippingUnlocked ? (
                        <>
                          You&apos;ve unlocked <strong>Complimentary Express Shipping</strong> on this order.
                        </>
                      ) : (
                        <>
                          Add <strong>₹{Math.round(shippingRemaining).toLocaleString("en-IN")}</strong>{" "}
                          more for <strong>Complimentary Express Shipping</strong>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="sos-cart__shipping-right">
                  <div className="sos-cart__shipping-meta">
                    <span className="sos-cart__shipping-amount">
                      ₹{Math.min(Math.round(cartSubtotal), FREE_SHIPPING_THRESHOLD).toLocaleString("en-IN")} / ₹{FREE_SHIPPING_THRESHOLD.toLocaleString("en-IN")}
                    </span>
                    <span className={`sos-cart__shipping-badge ${freeShippingUnlocked ? "is-unlocked" : ""}`}>
                      {freeShippingUnlocked ? "FREE UNLOCKED" : `${shippingProgress}%`}
                    </span>
                  </div>
                  <div className="sos-cart__shipping-track" aria-hidden="true">
                    <div
                      className="sos-cart__shipping-fill"
                      style={{ width: `${shippingProgress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className={`sos-cart__grid ${cartLoading ? "is-syncing" : ""}`}>
                {/* Left Column: Cart Items */}
                <div className="sos-cart__items-col">
                  <div className="sos-cart__items-list">
                    {cartItems.map((item) => {
                      const productHref = item.productHandle
                        ? `/product/${item.productHandle}`
                        : "/shop";
                      const lineTotal = Math.round(
                        (item.priceNumber || 0) * item.quantity
                      ).toLocaleString("en-IN");

                      return (
                        <article key={item.id} className="sos-cart-item">
                          <Link to={productHref} className="sos-cart-item__media">
                            <img src={item.src} alt={item.name} />
                          </Link>

                          <div className="sos-cart-item__body">
                            <div className="sos-cart-item__top">
                              <div className="sos-cart-item__info">
                                <Link to={productHref} className="sos-cart-item__title">
                                  {item.name}
                                </Link>
                                <div className="sos-cart-item__meta-row">
                                  {item.size && (
                                    <span className="sos-cart-item__size-badge">{item.size}</span>
                                  )}
                                  <span className="sos-cart-item__unit">
                                    Unit: {item.price}
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                className="sos-cart-item__remove"
                                onClick={() => removeFromCart(item.id)}
                                disabled={cartLoading}
                                aria-label={`Remove ${item.name}`}
                                title="Remove item"
                              >
                                <TrashIcon />
                                <span>Remove</span>
                              </button>
                            </div>

                            <div className="sos-cart-item__bottom">
                              <div className="sos-cart-item__qty">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                  disabled={cartLoading}
                                  aria-label="Decrease quantity"
                                >
                                  <Minus size={14} />
                                </button>
                                <strong>{item.quantity}</strong>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                  disabled={cartLoading}
                                  aria-label="Increase quantity"
                                >
                                  <Plus size={14} />
                                </button>
                              </div>

                              <div className="sos-cart-item__total">
                                <span>Subtotal</span>
                                <strong>₹{lineTotal}</strong>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>

                {/* Right Column: Order Summary */}
                <aside className="sos-cart__summary-col" aria-label="Order summary">
                  <div className="sos-cart__summary-card">
                    <div className="sos-cart__summary-head">
                      <span className="sos-cart__eyebrow">Summary</span>
                      <h3>Order Summary</h3>
                    </div>

                    <div className="sos-cart__summary-rows">
                      <div className="sos-cart__summary-row">
                        <span>Subtotal ({cartCount} {cartCount === 1 ? "item" : "items"})</span>
                        <strong>₹{Math.round(cartSubtotal).toLocaleString("en-IN")}</strong>
                      </div>

                      {activeDiscount > 0 && (
                        <div className="sos-cart__summary-row is-discount">
                          <span>
                            Discount
                            {appliedDiscountCodes.length > 0
                              ? ` (${appliedDiscountCodes.join(", ")})`
                              : " (SOS10)"}
                          </span>
                          <strong>-₹{Math.round(activeDiscount).toLocaleString("en-IN")}</strong>
                        </div>
                      )}

                      <div className="sos-cart__summary-row">
                        <span>Estimated Shipping</span>
                        <strong className={shipping === 0 ? "is-free" : ""}>
                          {shipping === 0 ? "FREE" : `₹${shipping}`}
                        </strong>
                      </div>
                    </div>

                    <form onSubmit={handleApplyCoupon} className="sos-cart__coupon-form">
                      <input
                        type="text"
                        value={coupon}
                        onChange={(e) => setCoupon(e.target.value)}
                        placeholder="Promo / Discount code"
                        aria-label="Promo code"
                      />
                      <button type="submit" disabled={cartLoading}>
                        {cartLoading ? "..." : "Apply"}
                      </button>
                    </form>
                    {couponMsg && (
                      <p className={`sos-cart__coupon-msg ${couponOk ? "is-success" : "is-error"}`}>
                        {couponMsg}
                      </p>
                    )}

                    <div className="sos-cart__summary-total">
                      <div>
                        <span>Estimated Total</span>
                        <small>Taxes calculated at Shopify checkout</small>
                      </div>
                      <strong>₹{Math.round(finalTotal).toLocaleString("en-IN")}</strong>
                    </div>

                    <button
                      type="button"
                      className="sos-cart__checkout-btn"
                      disabled={cartLoading}
                      onClick={checkout}
                    >
                      <span>{cartLoading ? "Syncing Bag..." : "Proceed to Checkout"}</span>
                      <ArrowIcon />
                    </button>

                    <div className="sos-cart__summary-trust">
                      <span>
                        <ShieldCheck size={15} />
                        256-bit Encrypted Shopify Checkout
                      </span>
                      <span>
                        <Tag size={15} />
                        Complimentary Luxury Gift Packaging
                      </span>
                      <span>
                        <Truck size={15} />
                        Express Pan-India Delivery
                      </span>
                    </div>
                  </div>
                </aside>
              </div>
            </>
          )}
        </div>
      </section>

      {recommendedProducts.length > 0 && (
        <section className="sos-cart__recommended">
          <div className="sos-cart__container">
            <div className="sos-cart__rec-head">
              <div>
                <span className="sos-cart__eyebrow">Complete Your Ritual</span>
                <h2>You May Also Like</h2>
              </div>
              <div className="sos-cart__rec-controls">
                <div className="sos-cart__rec-arrows">
                  <button
                    type="button"
                    className="sos-cart__rec-arrow"
                    onClick={slideRecPrev}
                    aria-label="Previous fragrance"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    className="sos-cart__rec-arrow"
                    onClick={slideRecNext}
                    aria-label="Next fragrance"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
                <Link to="/shop" className="sos-cart__rec-link">
                  <span>View All</span>
                  <ArrowIcon />
                </Link>
              </div>
            </div>
            <div
              className="sos-cart__rec-carousel"
              onMouseEnter={() => setRecPaused(true)}
              onMouseLeave={() => setRecPaused(false)}
              onTouchStart={handleRecTouchStart}
              onTouchEnd={handleRecTouchEnd}
            >
              <div
                className="sos-cart__rec-track"
                style={{
                  "--rec-visible": visibleSlides,
                  transform: `translate3d(calc(-${recIndex} * (100% + var(--rec-gap)) / var(--rec-visible)), 0, 0)`,
                }}
              >
                {recommendedProducts.map((product) => (
                  <div className="sos-cart__rec-slide" key={product.id}>
                    <ProductCard product={product} variant="shop" />
                  </div>
                ))}
              </div>
            </div>

            {maxRecIndex > 0 && (
              <div className="sos-cart__rec-dots" role="tablist" aria-label="Carousel pages">
                {Array.from({ length: maxRecIndex + 1 }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={recIndex === idx}
                    aria-label={`Slide ${idx + 1}`}
                    className={`sos-cart__rec-dot ${recIndex === idx ? "is-active" : ""}`}
                    onClick={() => setRecIndex(idx)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <section className="benefits-strip shop-benefits" aria-label="Shopping benefits">
        <div className="container benefits-grid">
          {cartBenefits.map(({ title, text, icon: Icon }) => (
            <div className="benefit-item" key={title}>
              <span className="benefit-icon">
                <Icon size={24} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
