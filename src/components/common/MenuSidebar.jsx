import React, { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowIcon, CartIcon, CloseIcon } from "../icons/Icons.jsx";
import { img } from "../../data/assets.js";
import { useCart } from "../../context/CartContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function MenuSidebar() {
  const { isMenuOpen, closeMenu, cartCount } = useCart();
  const { isLoggedIn, customer } = useAuth();
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);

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
              <li>
                <NavLink to="/account" onClick={closeMenu} className="menu-sidebar__link">
                  <span>{isLoggedIn ? `My Account (${customer?.firstName || "Signed In"})` : "Login / Register"}</span>
                  <ArrowIcon />
                </NavLink>
              </li>
            </ul>
          </nav>
        </div>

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
