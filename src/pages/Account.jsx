import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { SHOPIFY_ACCOUNT_URL } from "../lib/shopify/index.js";
import { ArrowIcon } from "../components/icons/Icons.jsx";
import {
  User,
  Mail,
  ShieldCheck,
  ShoppingBag,
  Truck,
  MapPinned,
  CheckCircle2,
  LogInIcon,
} from "../components/common/Icons.jsx";

export default function Account() {
  const {
    customer,
    isLoggedIn,
    loading,
    authError,
    isCustomerAuthConfigured,
    login,
    updateName,
    logout,
  } = useAuth();
  const { cartCount, openCart } = useCart();

  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    if (customer) {
      setFirstName(customer.firstName || "");
      setLastName(customer.lastName || "");
    }
  }, [customer]);

  const handleSignIn = async () => {
    setLocalError("");
    setBusy(true);
    try {
      if (isCustomerAuthConfigured) {
        await login({ returnTo: "/account" });
      } else if (SHOPIFY_ACCOUNT_URL && SHOPIFY_ACCOUNT_URL !== "#") {
        window.location.href = SHOPIFY_ACCOUNT_URL;
      } else {
        setLocalError("Shopify Customer Account API is not configured yet.");
        setBusy(false);
      }
    } catch (err) {
      setLocalError(err.message || "Unable to open Shopify sign-in.");
      setBusy(false);
    }
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    setSaveMsg("");
    setLocalError("");
    setBusy(true);
    try {
      await updateName({ firstName, lastName });
      setEditingName(false);
      setSaveMsg("Your profile name has been updated.");
    } catch (err) {
      setLocalError(err.message || "Could not update profile.");
    } finally {
      setBusy(false);
    }
  };

  const displayName =
    customer?.firstName ||
    customer?.name?.split(" ")[0] ||
    customer?.email?.split("@")[0] ||
    "Member";

  const avatarInitial = (customer?.firstName || customer?.name || customer?.email || "S")
    .charAt(0)
    .toUpperCase();

  const ordersCount = customer?.orders?.length || 0;

  return (
    <main className="sos-acct-page">
      <section className="sos-acct__section">
        <div className="sos-acct__container">
          <nav className="sos-acct__breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>My Account</span>
          </nav>

          {(localError || authError) && (
            <div className="sos-cart__alert" role="alert">
              {localError || authError}
            </div>
          )}

          {loading ? (
            <div className="sos-acct__state-card">
              <div className="sos-acct__state-icon">
                <User size={26} />
              </div>
              <span className="sos-acct__pill">Member Lounge</span>
              <h1>Loading Your Account...</h1>
              <p>Fetching your Scent of Surrender profile and order history.</p>
            </div>
          ) : !isLoggedIn ? (
            <div className="sos-acct__state-card">
              <div className="sos-acct__state-icon">
                <ShieldCheck size={28} />
              </div>
              <span className="sos-acct__pill">Scent of Surrender</span>
              <h1>Sign In to Your Account</h1>
              <p>
                Access your saved profile, track orders in real time, and enjoy seamless express
                checkout with Shopify passwordless verification.
              </p>
              <button
                type="button"
                className="sos-acct__gold-btn"
                onClick={handleSignIn}
                disabled={busy}
              >
                <LogInIcon size={17} />
                <span>{busy ? "Opening Shopify..." : "Sign In or Create Account"}</span>
                <ArrowIcon />
              </button>
            </div>
          ) : (
            <>
              {/* Light-Luxury Champagne Welcome Banner (No Black) */}
              <div className="sos-acct__hero">
                <div className="sos-acct__hero-left">
                  <div className="sos-acct__monogram" aria-hidden="true">
                    {avatarInitial}
                  </div>
                  <div className="sos-acct__hero-copy">
                    <span className="sos-acct__pill">Member Lounge</span>
                    <h1>Welcome back, {displayName}</h1>
                    {customer.email && (
                      <p className="sos-acct__hero-email">
                        <Mail size={14} />
                        <span>{customer.email}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="sos-acct__hero-right">
                  <div className="sos-acct__stats">
                    <div className="sos-acct__stat-box">
                      <span>Orders</span>
                      <strong>{ordersCount}</strong>
                    </div>
                    <button
                      type="button"
                      className="sos-acct__stat-box sos-acct__stat-box--btn"
                      onClick={openCart}
                    >
                      <span>In Bag</span>
                      <strong>{cartCount}</strong>
                    </button>
                  </div>

                  <button
                    type="button"
                    className="sos-acct__logout-btn"
                    onClick={logout}
                  >
                    Logout
                  </button>
                </div>
              </div>

              {/* 2-Column Light-Luxury Dashboard */}
              <div className="sos-acct__grid">
                {/* Left Column: Profile & Address */}
                <aside className="sos-acct__col-side">
                  <div className="sos-acct__card">
                    <div className="sos-acct__card-head">
                      <div>
                        <span className="sos-acct__kicker">Personal Details</span>
                        <h2>Profile</h2>
                      </div>
                      {!editingName && (
                        <button
                          type="button"
                          className="sos-acct__text-btn"
                          onClick={() => {
                            setSaveMsg("");
                            setEditingName(true);
                          }}
                        >
                          Edit
                        </button>
                      )}
                    </div>

                    {saveMsg && (
                      <div className="sos-acct__success">
                        <CheckCircle2 size={15} />
                        <span>{saveMsg}</span>
                      </div>
                    )}

                    {editingName ? (
                      <form className="sos-acct__form" onSubmit={handleSaveName}>
                        <label>
                          <span>First Name</span>
                          <input
                            type="text"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            placeholder="Enter first name"
                          />
                        </label>
                        <label>
                          <span>Last Name</span>
                          <input
                            type="text"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            placeholder="Enter last name"
                          />
                        </label>
                        <div className="sos-acct__form-actions">
                          <button
                            type="submit"
                            className="sos-acct__gold-btn sos-acct__gold-btn--sm"
                            disabled={busy}
                          >
                            {busy ? "Saving..." : "Save Changes"}
                          </button>
                          <button
                            type="button"
                            className="sos-acct__outline-btn"
                            onClick={() => setEditingName(false)}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="sos-acct__info-list">
                        <div className="sos-acct__info-row">
                          <span className="sos-acct__info-icon">
                            <User size={15} />
                          </span>
                          <div>
                            <small>Full Name</small>
                            <strong>{customer.name || "Not set yet"}</strong>
                          </div>
                        </div>

                        <div className="sos-acct__info-row">
                          <span className="sos-acct__info-icon">
                            <Mail size={15} />
                          </span>
                          <div>
                            <small>Email Address</small>
                            <strong>{customer.email || "—"}</strong>
                          </div>
                        </div>

                        {customer.phone && (
                          <div className="sos-acct__info-row">
                            <span className="sos-acct__info-icon">
                              <ShieldCheck size={15} />
                            </span>
                            <div>
                              <small>Phone</small>
                              <strong>{customer.phone}</strong>
                            </div>
                          </div>
                        )}

                        <div className="sos-acct__info-row">
                          <span className="sos-acct__info-icon">
                            <MapPinned size={15} />
                          </span>
                          <div>
                            <small>Saved Address</small>
                            <strong>
                              {customer.defaultAddress
                                ? [
                                    customer.defaultAddress.address1,
                                    customer.defaultAddress.address2,
                                    customer.defaultAddress.city,
                                    customer.defaultAddress.zoneCode,
                                    customer.defaultAddress.zip,
                                    customer.defaultAddress.territoryCode,
                                  ]
                                    .filter(Boolean)
                                    .join(", ")
                                : "Added automatically at checkout"}
                            </strong>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Quick Links Card */}
                  <div className="sos-acct__card sos-acct__quick-card">
                    <span className="sos-acct__kicker">Quick Actions</span>
                    <div className="sos-acct__quick-links">
                      <Link to="/shop" className="sos-acct__quick-link">
                        <span>Explore Fragrances</span>
                        <ArrowIcon />
                      </Link>
                      <Link to="/skin-care" className="sos-acct__quick-link">
                        <span>Hydrogel Skin Care</span>
                        <ArrowIcon />
                      </Link>
                      <Link to="/cart" className="sos-acct__quick-link">
                        <span>View Shopping Cart ({cartCount})</span>
                        <ArrowIcon />
                      </Link>
                    </div>
                  </div>
                </aside>

                {/* Right Column: Order History */}
                <div className="sos-acct__col-main">
                  <div className="sos-acct__card">
                    <div className="sos-acct__card-head">
                      <div>
                        <span className="sos-acct__kicker">Purchases &amp; Tracking</span>
                        <h2>Order History</h2>
                      </div>
                      <Link to="/shop" className="sos-acct__shop-link">
                        <span>Continue Shopping</span>
                        <ArrowIcon />
                      </Link>
                    </div>

                    {ordersCount === 0 ? (
                      <div className="sos-acct__empty-orders">
                        <div className="sos-acct__empty-icon">
                          <ShoppingBag size={26} />
                        </div>
                        <h3>No Orders Placed Yet</h3>
                        <p>
                          Once you order your signature fragrance, live shipment updates and order
                          receipts will appear right here.
                        </p>
                        <Link to="/shop" className="sos-acct__gold-btn sos-acct__gold-btn--sm">
                          <span>Discover Fragrances</span>
                          <ArrowIcon />
                        </Link>
                      </div>
                    ) : (
                      <div className="sos-acct__orders-list">
                        {customer.orders.map((order) => (
                          <article key={order.id} className="sos-acct__order-card">
                            <div className="sos-acct__order-head">
                              <div>
                                <h3>Order {order.name}</h3>
                                <time dateTime={order.processedAt}>
                                  {new Date(order.processedAt).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </time>
                              </div>
                              <div className="sos-acct__order-meta">
                                <strong>{order.totalPrice}</strong>
                                <div className="sos-acct__order-badges">
                                  <span className="sos-acct__badge">{order.financialStatus}</span>
                                  <span className="sos-acct__badge sos-acct__badge--soft">
                                    {order.fulfillmentStatus}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {order.lineItems?.length > 0 && (
                              <div className="sos-acct__order-items">
                                {order.lineItems.map((item, idx) => (
                                  <div className="sos-acct__order-item" key={`${order.id}-${idx}`}>
                                    {item.image && <img src={item.image} alt={item.title} />}
                                    <span>
                                      {item.title} <em>× {item.quantity}</em>
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {order.statusPageUrl && (
                              <div className="sos-acct__order-foot">
                                <a
                                  href={order.statusPageUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="sos-acct__track-btn"
                                >
                                  <Truck size={15} />
                                  <span>Track Order</span>
                                  <ArrowIcon />
                                </a>
                              </div>
                            )}
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
