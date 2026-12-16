import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { img } from "../data/assets.js";
import {
  addCartLines,
  applyCartDiscountCodes,
  createCart,
  getCart,
  isShopifyConfigured,
  removeCartLines,
  updateCartLines,
} from "../lib/shopify/index.js";

const CartContext = createContext(null);
const CART_ID_STORAGE_KEY = "sos_shopify_cart_id";
const LOCAL_CART_STORAGE_KEY = "sos_local_cart_items";

const defaultDemoCart = [
  {
    id: "liquid-gold-eau-de-parfum",
    name: "Liquid Gold Eau de Parfum",
    price: "Rs. 1,999",
    priceNumber: 1999,
    src: img("product/product1.webp"),
    quantity: 1,
    size: "100ml",
  },
  {
    id: "noir-surrender",
    name: "Noir Surrender",
    price: "Rs. 1,799",
    priceNumber: 1799,
    src: img("product/product2.webp"),
    quantity: 1,
    size: "100ml",
  },
];

function isShopifyGid(id) {
  return typeof id === "string" && id.startsWith("gid://shopify/");
}

function resolveShopifyVariantId(product) {
  if (!product) return null;
  if (isShopifyGid(product.variantId)) return product.variantId;
  if (isShopifyGid(product.merchandiseId)) return product.merchandiseId;

  if (Array.isArray(product.variants) && product.variants.length > 0) {
    if (product.size) {
      const matched = product.variants.find(
        (v) =>
          v.title?.toLowerCase() === String(product.size).toLowerCase() ||
          v.selectedOptions?.some(
            (opt) => opt.value?.toLowerCase() === String(product.size).toLowerCase()
          )
      );
      if (matched && isShopifyGid(matched.id)) return matched.id;
    }
    const available = product.variants.find((v) => v.availableForSale && isShopifyGid(v.id));
    if (available) return available.id;
    if (isShopifyGid(product.variants[0]?.id)) return product.variants[0].id;
  }

  if (isShopifyGid(product.defaultVariantId)) return product.defaultVariantId;
  return null;
}

function readLocalCart() {
  try {
    const raw = localStorage.getItem(LOCAL_CART_STORAGE_KEY);
    if (!raw) return defaultDemoCart;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaultDemoCart;
  } catch {
    return defaultDemoCart;
  }
}

export function CartProvider({ children }) {
  const [shopifyCart, setShopifyCart] = useState(null);
  const [localCartItems, setLocalCartItems] = useState(() =>
    isShopifyConfigured ? [] : readLocalCart()
  );
  const [cartLoading, setCartLoading] = useState(false);
  const [cartError, setCartError] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);
  const toggleCart = () => setIsCartOpen((v) => !v);

  const openMenu = () => setIsMenuOpen(true);
  const closeMenu = () => setIsMenuOpen(false);
  const toggleMenu = () => setIsMenuOpen((v) => !v);

  useEffect(() => {
    if (!isShopifyConfigured) {
      try {
        localStorage.setItem(LOCAL_CART_STORAGE_KEY, JSON.stringify(localCartItems));
      } catch {
        // ignore storage quota issues
      }
    }
  }, [localCartItems]);

  useEffect(() => {
    if (!isShopifyConfigured) return;

    let active = true;
    async function hydrateCart() {
      const savedCartId = localStorage.getItem(CART_ID_STORAGE_KEY);
      if (!savedCartId) return;

      setCartLoading(true);
      try {
        const cart = await getCart(savedCartId);
        if (!active) return;
        if (cart) {
          setShopifyCart(cart);
        } else {
          localStorage.removeItem(CART_ID_STORAGE_KEY);
        }
      } catch (err) {
        console.error("[Shopify Cart] Failed to restore cart:", err);
        localStorage.removeItem(CART_ID_STORAGE_KEY);
      } finally {
        if (active) setCartLoading(false);
      }
    }

    hydrateCart();
    return () => {
      active = false;
    };
  }, []);

  const addLocalItem = useCallback((product) => {
    const qtyToAdd = Math.max(1, Number(product.quantity) || 1);
    setLocalCartItems((prev) => {
      const existing = prev.find(
        (item) =>
          (item.id === product.id && (!product.size || item.size === product.size)) ||
          (item.name === product.name && (!product.size || item.size === product.size))
      );
      if (existing) {
        return prev.map((item) =>
          item === existing ? { ...item, quantity: item.quantity + qtyToAdd } : item
        );
      }
      const rawPrice =
        typeof product.priceNumber === "number"
          ? product.priceNumber
          : typeof product.price === "number"
          ? product.price
          : parseInt(String(product.price || "0").replace(/[^0-9]/g, ""), 10) || 1999;

      return [
        ...prev,
        {
          id: product.variantId || product.id || `prod-${Date.now()}`,
          productHandle: product.handle || product.id,
          name: product.name,
          price: product.price || `Rs. ${rawPrice.toLocaleString("en-IN")}`,
          priceNumber: rawPrice,
          src: product.src,
          quantity: qtyToAdd,
          size: product.size || "100ml",
        },
      ];
    });
  }, []);

  const addToCart = async (product, { openDrawer = true } = {}) => {
    setCartError(null);
    const quantity = Math.max(1, Number(product?.quantity) || 1);
    const variantId = resolveShopifyVariantId(product);

    if (isShopifyConfigured && variantId) {
      setCartLoading(true);
      try {
        const line = { merchandiseId: variantId, quantity };
        let updatedCart;

        if (shopifyCart?.id) {
          updatedCart = await addCartLines(shopifyCart.id, [line]);
        } else {
          updatedCart = await createCart({ lines: [line] });
          if (updatedCart?.id) {
            localStorage.setItem(CART_ID_STORAGE_KEY, updatedCart.id);
          }
        }

        if (updatedCart) {
          setShopifyCart(updatedCart);
        }
        if (openDrawer) setIsCartOpen(true);
        return updatedCart;
      } catch (err) {
        console.error("[Shopify Cart] Add to cart failed:", err);
        setCartError(err.message || "Could not add item to Shopify cart.");
        return null;
      } finally {
        setCartLoading(false);
      }
    }

    addLocalItem(product);
    if (openDrawer) setIsCartOpen(true);
    return null;
  };

  const updateQuantity = async (id, nextQty) => {
    setCartError(null);
    if (nextQty <= 0) {
      return removeFromCart(id);
    }

    if (isShopifyConfigured && shopifyCart?.id && isShopifyGid(id)) {
      setCartLoading(true);
      try {
        const updatedCart = await updateCartLines(shopifyCart.id, [
          { id, quantity: nextQty },
        ]);
        if (updatedCart) setShopifyCart(updatedCart);
      } catch (err) {
        console.error("[Shopify Cart] Update quantity failed:", err);
        setCartError(err.message || "Could not update item quantity.");
      } finally {
        setCartLoading(false);
      }
      return;
    }

    setLocalCartItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: nextQty } : item))
    );
  };

  const removeFromCart = async (id) => {
    setCartError(null);

    if (isShopifyConfigured && shopifyCart?.id && isShopifyGid(id)) {
      setCartLoading(true);
      try {
        const updatedCart = await removeCartLines(shopifyCart.id, [id]);
        if (updatedCart) setShopifyCart(updatedCart);
      } catch (err) {
        console.error("[Shopify Cart] Remove line failed:", err);
        setCartError(err.message || "Could not remove item from cart.");
      } finally {
        setCartLoading(false);
      }
      return;
    }

    setLocalCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const applyDiscountCode = async (code) => {
    const cleaned = (code || "").trim();
    if (!cleaned) {
      return { ok: false, message: "Please enter a promo code." };
    }

    if (isShopifyConfigured && shopifyCart?.id) {
      setCartLoading(true);
      try {
        const updatedCart = await applyCartDiscountCodes(shopifyCart.id, [cleaned]);
        if (updatedCart) {
          setShopifyCart(updatedCart);
          const applied = updatedCart.discountCodes?.find(
            (d) => d.code.toLowerCase() === cleaned.toLowerCase()
          );
          if (applied?.applicable) {
            return { ok: true, message: `Discount code "${applied.code}" applied!` };
          }
          return { ok: false, message: `Discount code "${cleaned}" is not applicable.` };
        }
        return { ok: false, message: "Could not apply discount code." };
      } catch (err) {
        return { ok: false, message: err.message || "Invalid discount code." };
      } finally {
        setCartLoading(false);
      }
    }

    if (cleaned.toUpperCase() === "SOS10") {
      return { ok: true, demoDiscountPercent: 10, message: "10% discount applied successfully!" };
    }
    return { ok: false, message: "Invalid promo code. Try SOS10" };
  };

  const checkout = () => {
    if (shopifyCart?.checkoutUrl) {
      window.location.href = shopifyCart.checkoutUrl;
      return;
    }
    alert(
      "Shopify checkout is ready once you add VITE_SHOPIFY_STORE_DOMAIN and VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN to .env.local."
    );
  };

  const buyNow = async (product) => {
    const updatedCart = await addToCart(product, { openDrawer: false });
    if (updatedCart?.checkoutUrl) {
      window.location.href = updatedCart.checkoutUrl;
      return;
    }
    if (shopifyCart?.checkoutUrl) {
      window.location.href = shopifyCart.checkoutUrl;
      return;
    }
    setIsCartOpen(true);
  };

  const usingShopifyCart = isShopifyConfigured && Boolean(shopifyCart);
  const cartItems = usingShopifyCart ? shopifyCart.lines : localCartItems;
  const cartCount = usingShopifyCart
    ? shopifyCart.totalQuantity
    : localCartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = usingShopifyCart
    ? shopifyCart.subtotalAmount
    : localCartItems.reduce((acc, item) => acc + item.priceNumber * item.quantity, 0);
  const cartTotal = usingShopifyCart ? shopifyCart.totalAmount : cartSubtotal;
  const cartDiscountAmount = usingShopifyCart ? shopifyCart.discountAmount : 0;
  const appliedDiscountCodes = usingShopifyCart
    ? (shopifyCart.discountCodes || []).filter((d) => d.applicable).map((d) => d.code)
    : [];
  const checkoutUrl = shopifyCart?.checkoutUrl || null;

  const inCart = (idOrVariant) => {
    if (!idOrVariant) return false;
    return cartItems.some(
      (item) =>
        item.id === idOrVariant ||
        item.variantId === idOrVariant ||
        item.merchandiseId === idOrVariant ||
        item.productHandle === idOrVariant
    );
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        isCartOpen,
        openCart,
        closeCart,
        toggleCart,
        isMenuOpen,
        openMenu,
        closeMenu,
        toggleMenu,
        updateQuantity,
        removeFromCart,
        addToCart,
        buyNow,
        checkout,
        applyDiscountCode,
        inCart,
        cartCount,
        cartSubtotal,
        cartTotal,
        cartDiscountAmount,
        appliedDiscountCodes,
        checkoutUrl,
        cartLoading,
        cartError,
        isShopifyCart: usingShopifyCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
