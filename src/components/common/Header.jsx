import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { CartIcon, MenuIcon, SearchIcon, UserIcon, ArrowIcon } from "../icons/Icons.jsx";
import { img } from "../../data/assets.js";
import { useStore } from "../../context/StoreContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { SHOPIFY_ACCOUNT_URL } from "../../lib/shopify/index.js";
import ProductCard from "../shop/ProductCard.jsx";

export default function Header() {
  const { products } = useStore();
  const { cartCount, openCart, toggleMenu, isMenuOpen } = useCart();
  const { isLoggedIn, customer, isCustomerAuthConfigured, login, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isCatalogHovered, setIsCatalogHovered] = useState(false);
  const [isSearchHovered, setIsSearchHovered] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const isCatalogActive = pathname === "/shop" || pathname === "/skin-care";

  const userFirstName =
    customer?.firstName ||
    customer?.name?.split(" ")[0] ||
    customer?.email?.split("@")[0] ||
    "Account";
  const userInitial = userFirstName.charAt(0).toUpperCase();

  const handleGuestLoginClick = () => {
    if (isCustomerAuthConfigured) {
      login({ returnTo: pathname || "/" }).catch(() => {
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
    setIsUserMenuOpen(false);
    await logout();
    navigate("/");
  };

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const searchResults = searchQuery.trim()
    ? products.filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : [];

  return (
    <div className={`header-fixed ${isScrolled ? "is-scrolled" : ""}`}>
      <header className="site-header">
        <nav className={`navbar ${isScrolled ? "is-scrolled" : ""}`}>
          <Link to="/" className="navbar__brand">
            <img className="navbar__logo" src={img("Logo.webp")} alt="SOS - Scent of Surrender" />
          </Link>
          <ul className="navbar__links">
            <li><NavLink to="/" end>Home</NavLink></li>
            <li><NavLink to="/about">About Us</NavLink></li>
            <li
              className="catalog-dropdown-wrapper"
              onMouseEnter={() => setIsCatalogHovered(true)}
              onMouseLeave={() => setIsCatalogHovered(false)}
            >
              <button
                type="button"
                className={`catalog-trigger ${isCatalogActive ? "active" : ""}`}
                aria-expanded={isCatalogHovered}
                onClick={() => setIsCatalogHovered((prev) => !prev)}
              >
                <span>Catalog</span>
                <svg className={`catalog-chevron ${isCatalogHovered ? "is-open" : ""}`} viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {isCatalogHovered && (
                <div className="catalog-mega-menu">
                  <div className="catalog-mega-grid">
                    <Link
                      to="/shop"
                      className="catalog-mega-item"
                      onClick={() => setIsCatalogHovered(false)}
                    >
                      <div className="catalog-mega-thumb">
                        <img src={img("product/product1.webp")} alt="Perfume" />
                      </div>
                      <div className="catalog-mega-info">
                        <strong>Perfume</strong>
                        <span>Signature Luxury Fragrances</span>
                      </div>
                      <ArrowIcon />
                    </Link>
                    <Link
                      to="/skin-care"
                      className="catalog-mega-item"
                      onClick={() => setIsCatalogHovered(false)}
                    >
                      <div className="catalog-mega-thumb">
                        <img src={img("pack-1.webp")} alt="Skin Care" />
                      </div>
                      <div className="catalog-mega-info">
                        <strong>Skin Care</strong>
                        <span>Hydrogel Sheet Mask Ritual</span>
                      </div>
                      <ArrowIcon />
                    </Link>
                  </div>
                </div>
              )}
            </li>
            <li><NavLink to="/contact">Contact Us</NavLink></li>
          </ul>
          <div className="navbar__actions">
            <div className="icon-group">
              <div
                className="search-dropdown-wrapper"
                onMouseEnter={() => setIsSearchHovered(true)}
                onMouseLeave={() => {
                  setIsSearchHovered(false);
                  setSearchQuery("");
                }}
              >
                <button className="icon-btn icon-btn--search" aria-label="Search">
                  <SearchIcon />
                </button>
                {isSearchHovered && (
                  <div className="search-mega-menu">
                    <div className="search-input-wrapper">
                      <SearchIcon size={18} className="search-input-icon" />
                      <input
                        type="text"
                        className="mega-search-input"
                        placeholder="Search fragrances..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        autoFocus
                      />
                    </div>
                    {searchQuery.trim() && (
                      <div className="search-results">
                        {searchResults.length > 0 ? (
                          <>
                            <div className="search-results-grid">
                              {searchResults.slice(0, 4).map((product) => (
                                <ProductCard key={product.id} product={product} variant="search" />
                              ))}
                            </div>
                            <div className="search-results-action" style={{ marginTop: "20px", textAlign: "center" }}>
                              <Link to="/shop" className="btn-gold">
                                Explore Now <ArrowIcon />
                              </Link>
                            </div>
                          </>
                        ) : (
                          <div className="search-no-results">
                            <p>No fragrances found for &quot;{searchQuery}&quot;</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {isLoggedIn ? (
                <div
                  className="sos-user-dropdown"
                  onMouseEnter={() => setIsUserMenuOpen(true)}
                  onMouseLeave={() => setIsUserMenuOpen(false)}
                >
                  <button
                    type="button"
                    className="sos-user-trigger icon-btn--account"
                    aria-expanded={isUserMenuOpen}
                    aria-label={`Account menu for ${customer?.name || userFirstName}`}
                    onClick={() => setIsUserMenuOpen((prev) => !prev)}
                  >
                    <span className="sos-user-trigger__avatar">{userInitial}</span>
                    <span className="sos-user-trigger__name">{userFirstName}</span>
                    <svg
                      className={`sos-user-trigger__chevron ${isUserMenuOpen ? "is-open" : ""}`}
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 6l4 4 4-4"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>

                  {isUserMenuOpen && (
                    <div className="sos-user-mega-menu" role="menu">
                      <div className="sos-user-mega-menu__head">
                        <span className="sos-user-mega-menu__avatar">{userInitial}</span>
                        <div className="sos-user-mega-menu__info">
                          <strong>{customer?.name || userFirstName}</strong>
                          {customer?.email && <span>{customer.email}</span>}
                        </div>
                      </div>

                      <div className="sos-user-mega-menu__actions">
                        <Link
                          to="/account"
                          className="sos-user-mega-menu__primary"
                          onClick={() => setIsUserMenuOpen(false)}
                          role="menuitem"
                        >
                          <span>My Account</span>
                          <ArrowIcon />
                        </Link>
                        <button
                          type="button"
                          className="sos-user-mega-menu__logout"
                          onClick={handleLogoutClick}
                          role="menuitem"
                        >
                          Logout
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className="icon-btn icon-btn--account"
                  aria-label="Sign in"
                  title="Sign in or create an account"
                  onClick={handleGuestLoginClick}
                >
                  <UserIcon />
                </button>
              )}

              <button
                className="icon-btn icon-btn--cart"
                aria-label="Cart"
                onClick={openCart}
              >
                <CartIcon />
                {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
              </button>
            </div>
            <span className="navbar__divider" />
            <Link to="/shop" className="btn-pill">Shop Now</Link>
            <button
              className={`icon-btn hamburger ${isMenuOpen ? "is-open" : ""}`}
              aria-label={isMenuOpen ? "Close menu" : "Menu"}
              aria-expanded={isMenuOpen}
              onClick={toggleMenu}
            >
              <MenuIcon isOpen={isMenuOpen} />
            </button>
          </div>
        </nav>
      </header>
    </div>
  );
}
