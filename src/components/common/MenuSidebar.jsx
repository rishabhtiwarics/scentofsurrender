import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ArrowIcon, CartIcon, CloseIcon } from "../icons/Icons.jsx";
import { img } from "../../data/assets.js";
import { useCart } from "../../context/CartContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { SHOPIFY_ACCOUNT_URL } from "../../lib/shopify/index.js";

export default function MenuSidebar() {
  const { isMenuOpen, closeMenu, cartCount } = useCart();
  const { isLoggedIn, customer, isCustomerAuthConfigured, login, logout } = useAuth();
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const navigate = useNavigate();

  const userFirstName =
    customer?.firstName ||
    customer?.name?.split(" ")[0] ||
    customer?.email?.split("@")[0] ||
    "Member";
  const userInitial = userFirstName.charAt(0).toUpperCase();

  const handleSignInClick = () => {
    closeMenu();
    if (isCustomerAuthConfigured) {
      login({ returnTo: window.location.pathname || "/" }).catch(() => {
        if (SHOPIFY_ACCOUNT_URL && SHOPIFY_ACCOUNT_URL !== "#") {
          window.location.href = SHOPIFY_ACCOUNT_URL;
        }
      });
      return;
    }
    if (SHOPIFY_ACCOUNT_URL && SHOPIFY_ACCOUNT_URL !== "#") {
      window.location.href = SHOPIFY_ACCOUNT_URL;
    }
  };

  const handleLogoutClick = async () => {
    closeMenu();
    await logout();
    navigate("/");
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isMenuOpen ? "is-visible" : ""}`}
        onClick={closeMenu}
        aria-hidden="true"
      />
      <aside
        className={`menu-sidebar ${isMenuOpen ? "is-open" : ""}`}
        aria-label="Navigation Menu"
      >
        <div className="menu-sidebar__top">
          <Link to="/" onClick={closeMenu} className="menu-sidebar__brand">
            <img
              src={img("Logo.webp")}
              alt="SOS - Scent of Surrender"
              className="menu-sidebar__logo"
            />
          </Link>
          <button
            type="button"
            className="icon-btn menu-sidebar__close"
            onClick={closeMenu}
            aria-label="Close menu"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="menu-sidebar__main">
          <nav className="menu-sidebar__nav">
            <ul>
              <li>
                <NavLink to="/" end onClick={closeMenu} className="menu-sidebar__link">
                  <span>Home</span>
                  <ArrowIcon />
                </NavLink>
              </li>
              <li>
                <NavLink to="/about" onClick={closeMenu} className="menu-sidebar__link">
                  <span>About Us</span>
                  <ArrowIcon />
                </NavLink>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsCatalogOpen((prev) => !prev)}
                  className="menu-sidebar__link menu-sidebar__catalog-btn"
                  aria-expanded={isCatalogOpen}
                >
                  <span>Catalog</span>
                  <svg className={`catalog-chevron ${isCatalogOpen ? "is-open" : ""}`} viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {isCatalogOpen && (
                  <ul className="menu-sidebar__sublinks">
                    <li>
                      <NavLink to="/shop" onClick={closeMenu} className="menu-sidebar__sublink">
                        <span>Perfume</span>
                        <ArrowIcon />
                      </NavLink>
                    </li>
                    <li>
                      <NavLink to="/skin-care" onClick={closeMenu} className="menu-sidebar__sublink">
                        <span>Skin Care</span>
                        <ArrowIcon />
                      </NavLink>
                    </li>
                  </ul>
                )}
              </li>
              <li>
                <NavLink to="/contact" onClick={closeMenu} className="menu-sidebar__link">
                  <span>Contact Us</span>
                  <ArrowIcon />
                </NavLink>
              </li>
              {!isLoggedIn && (
                <li>
                  <button
                    type="button"
                    onClick={handleSignInClick}
                    className="menu-sidebar__link menu-sidebar__catalog-btn"
                  >
                    <span>Sign In</span>
                    <ArrowIcon />
                  </button>
                </li>
              )}
            </ul>
          </nav>
        </div>

        {isLoggedIn && (
          <div className="sos-sidebar-user">
            <div className="sos-sidebar-user__head">
              <span className="sos-sidebar-user__avatar">{userInitial}</span>
              <div className="sos-sidebar-user__info">
                <strong>{customer?.name || userFirstName}</strong>
                {customer?.email && <span>{customer.email}</span>}
              </div>
            </div>
            <div className="sos-sidebar-user__actions">
              <Link
                to="/account"
                onClick={closeMenu}
                className="sos-sidebar-user__acct-btn"
              >
                My Account
              </Link>
              <button
                type="button"
                onClick={handleLogoutClick}
                className="sos-sidebar-user__logout-btn"
              >
                Logout
              </button>
            </div>
          </div>
        )}

        <div className="menu-sidebar__bottom">
          <Link
            to="/cart"
            className="menu-sidebar__cart-trigger"
            onClick={closeMenu}
          >
            <div className="menu-sidebar__cart-label">
              <CartIcon />
              <span>Cart ({cartCount})</span>
            </div>
            <span className="menu-sidebar__cart-action">
              <span>View Cart</span>
              <ArrowIcon />
            </span>
          </Link>
        </div>
      </aside>
    </>
  );
}
