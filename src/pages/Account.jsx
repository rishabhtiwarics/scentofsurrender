import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { SHOPIFY_ACCOUNT_URL, getRedirectUri } from "../lib/shopify/index.js";
import { ArrowIcon } from "../components/icons/Icons.jsx";
import {
  User,
  ShieldCheck,
  ShoppingBag,
  Truck,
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

  const handleContinueWithShopify = async () => {
    setLocalError("");
    setBusy(true);
    try {
      await login({ returnTo: "/account" });
    } catch (err) {
      setLocalError(err.message || "Unable to connect to Shopify Customer Account API.");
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
      setSaveMsg("Profile updated.");
    } catch (err) {
      setLocalError(err.message || "Could not update profile.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="sos-account-page">
      <section className="sos-account__section">
        <div className="sos-account__container">
          <div className="sos-cart__top-header">
            <nav className="sos-cart__breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span>/</span>
              <span>Account</span>
            </nav>

            <div className="sos-cart__title-bar">
              <div>
                <span className="sos-cart__eyebrow-pill">Member Portal</span>
                <h1>{isLoggedIn ? `Welcome, ${customer.firstName || customer.name}` : "My Account"}</h1>
              </div>

              {isLoggedIn && (
                <button
                  type="button"
                  className="sos-account__logout-btn"
                  onClick={logout}
                >
                  Sign Out
                </button>
              )}
            </div>
          </div>

          {(localError || authError) && (
            <div className="sos-cart__alert" role="alert">
              {localError || authError}
            </div>
          )}

          {loading ? (
            <div className="sos-account__callback-card">
              <p>Loading your Shopify account...</p>
            </div>
          ) : !isLoggedIn ? (
            <div className="sos-account__auth-card">
              <div className="sos-account__auth-copy">
                <div className="sos-account__kicker">
                  <span className="sos-account__kicker-icon">
                    <User size={16} />
                  </span>
                  <span>Shopify Passwordless Access</span>
                </div>

                <h2>Login or Create Your Account</h2>
                <p>
                  Sign in or register seamlessly using a one-time verification code sent to your
                  email — no password to remember. Access your order history, live tracking, and
                  faster checkout.
                </p>

                <div className="sos-account__auth-actions">
                  {isCustomerAuthConfigured ? (
                    <button
                      type="button"
                      className="sos-account__primary-btn"
                      onClick={handleContinueWithShopify}
                      disabled={busy}
                    >
                      <LogInIcon size={17} />
                      <span>{busy ? "Redirecting to Shopify..." : "Continue with Shopify"}</span>
                      <ArrowIcon />
                    </button>
                  ) : (
                    <>
                      <a
                        href={SHOPIFY_ACCOUNT_URL}
                        className="sos-account__primary-btn"
                      >
                        <LogInIcon size={17} />
                        <span>Open Shopify Account</span>
                        <ArrowIcon />
                      </a>
                      <p className="sos-account__setup-hint">
                        Headless OAuth setup: add <code>VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID</code>{" "}
                        to <code>.env.local</code> and whitelist{" "}
                        <code>{getRedirectUri()}</code> as a Callback URI in Shopify Admin →
                        Headless → Customer Account API.
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="sos-account__auth-perks">
                <h3>Member Benefits</h3>
                <ul>
                  <li>
                    <ShieldCheck size={18} />
                    <div>
                      <strong>Passwordless Security</strong>
                      <span>Verified one-time email sign-in powered by Shopify OAuth PKCE.</span>
                    </div>
                  </li>
                  <li>
                    <Truck size={18} />
                    <div>
                      <strong>Live Order Tracking</strong>
                      <span>View past orders, invoices, and real-time delivery status.</span>
                    </div>
                  </li>
                  <li>
                    <ShoppingBag size={18} />
                    <div>
                      <strong>Express Checkout</strong>
                      <span>Saved addresses and faster checkout across devices.</span>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="sos-account__dashboard">
              <aside className="sos-account__profile-card">
                <div className="sos-account__profile-head">
                  <div className="sos-account__avatar-circle">
                    {(customer.firstName || customer.name || "S").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3>{customer.name}</h3>
                    {customer.email && <p>{customer.email}</p>}
                  </div>
                </div>

                {saveMsg && (
                  <p className="sos-account__success-msg">
                    <CheckCircle2 size={14} /> {saveMsg}
                  </p>
                )}

                {editingName ? (
                  <form className="sos-account__edit-form" onSubmit={handleSaveName}>
                    <label>
                      <span>First Name</span>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="First name"
                      />
                    </label>
                    <label>
                      <span>Last Name</span>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Last name"
                      />
                    </label>
                    <div className="sos-account__edit-actions">
                      <button type="submit" className="sos-account__primary-btn" disabled={busy}>
                        {busy ? "Saving..." : "Save Changes"}
                      </button>
                      <button
                        type="button"
                        className="sos-account__ghost-btn"
                        onClick={() => setEditingName(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="sos-account__details-list">
                    {customer.phone && (
                      <div>
                        <span>Phone</span>
                        <strong>{customer.phone}</strong>
                      </div>
                    )}
                    {customer.defaultAddress && (
                      <div>
                        <span>Default Address</span>
                        <strong>
                          {[
                            customer.defaultAddress.address1,
                            customer.defaultAddress.address2,
                            customer.defaultAddress.city,
                            customer.defaultAddress.zoneCode,
                            customer.defaultAddress.zip,
                            customer.defaultAddress.territoryCode,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </strong>
                      </div>
                    )}
                    <button
                      type="button"
                      className="sos-account__ghost-btn"
                      onClick={() => {
                        setSaveMsg("");
                        setEditingName(true);
                      }}
                    >
                      Edit Name
                    </button>
                  </div>
                )}
              </aside>

              <div className="sos-account__orders-card">
                <div className="sos-account__orders-head">
                  <div>
                    <span className="sos-cart__eyebrow">Orders</span>
                    <h2>Order History</h2>
                  </div>
                  <Link to="/shop" className="sos-cart__rec-link">
                    <span>Shop Fragrances</span>
                    <ArrowIcon />
                  </Link>
                </div>

                {!customer.orders || customer.orders.length === 0 ? (
                  <div className="sos-account__no-orders">
                    <ShoppingBag size={28} />
                    <h4>No Orders Yet</h4>
                    <p>When you place an order, its details and tracking link will appear here.</p>
                    <Link to="/shop" className="sos-account__primary-btn">
                      <span>Explore Catalog</span>
                      <ArrowIcon />
                    </Link>
                  </div>
                ) : (
                  <div className="sos-account__orders-list">
                    {customer.orders.map((order) => (
                      <article key={order.id} className="sos-account__order-row">
                        <div className="sos-account__order-top">
                          <div>
                            <strong>Order {order.name}</strong>
                            <span>
                              {new Date(order.processedAt).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                          <div className="sos-account__order-right">
                            <strong>{order.totalPrice}</strong>
                            <span className="sos-account__order-pill">
                              {order.fulfillmentStatus}
                            </span>
                          </div>
                        </div>

                        {order.lineItems?.length > 0 && (
                          <div className="sos-account__order-items">
                            {order.lineItems.map((item, idx) => (
                              <span key={`${order.id}-${idx}`}>
                                {item.title} × {item.quantity}
                              </span>
                            ))}
                          </div>
                        )}

                        {order.statusPageUrl && (
                          <a
                            href={order.statusPageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="sos-account__track-link"
                          >
                            <span>View Order &amp; Tracking</span>
                            <ArrowIcon />
                          </a>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
