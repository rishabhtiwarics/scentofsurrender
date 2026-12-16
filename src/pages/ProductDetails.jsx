import React, { useState, useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useStore } from "../context/StoreContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import BottleSizeOptions from "../components/shop/BottleSizeOptions.jsx";
import ProductBenefit from "../components/shop/ProductBenefit.jsx";
import { formatSymbolMoney } from "../lib/shopify/index.js";
import {
  ChevronLeft,
  ChevronRight,
  Star,
  Minus,
  Plus,
  ShoppingBag,
  ShieldCheck,
  Banknote,
  MapPinned,
  Truck,
} from "../components/common/Icons.jsx";

export default function ProductDetails() {
  const { id } = useParams();
  const { products, getProductByHandle } = useStore();
  const { addToCart, buyNow, inCart, cartLoading } = useCart();

  const [fetchedProduct, setFetchedProduct] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedBottleOption, setSelectedBottle] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [showSticky, setShowSticky] = useState(false);

  const product = useMemo(() => {
    if (fetchedProduct && (fetchedProduct.id === id || fetchedProduct.handle === id)) {
      return fetchedProduct;
    }
    return products.find((p) => p.id === id || p.handle === id) || products[0];
  }, [fetchedProduct, products, id]);

  useEffect(() => {
    let active = true;
    setActiveImage(0);
    setQuantity(1);
    if (id && !products.some((p) => p.id === id || p.handle === id)) {
      getProductByHandle(id).then((found) => {
        if (active && found) setFetchedProduct(found);
      });
    }
    return () => {
      active = false;
    };
  }, [id, products, getProductByHandle]);

  const bottleOptions = useMemo(() => {
    if (product?.sizeOptions && product.sizeOptions.length > 0) {
      return product.sizeOptions;
    }
    return ["50ml", "100ml"];
  }, [product]);

  useEffect(() => {
    if (bottleOptions.length > 0) {
      const preferred = bottleOptions.includes("100ml") ? "100ml" : bottleOptions[0];
      setSelectedBottle(preferred);
    }
  }, [product?.id, bottleOptions]);

  const selectedVariant = useMemo(() => {
    if (!product?.variants?.length) return null;
    if (selectedBottleOption) {
      const match = product.variants.find(
        (v) =>
          v.title?.toLowerCase() === selectedBottleOption.toLowerCase() ||
          v.selectedOptions?.some(
            (opt) => opt.value?.toLowerCase() === selectedBottleOption.toLowerCase()
          )
      );
      if (match) return match;
    }
    return product.variants.find((v) => v.availableForSale) || product.variants[0];
  }, [product, selectedBottleOption]);

  const images = useMemo(() => {
    if (product?.images && product.images.length > 0) {
      return product.images;
    }
    return product?.src ? [product.src] : [];
  }, [product]);

  const selectedImage = images[activeImage] || selectedVariant?.image || product?.src || "";
  const visibleThumbnails = images.slice(0, 6);
  const thumbnailStart = 0;

  useEffect(() => {
    const handleScroll = () => {
      setShowSticky(window.scrollY > 400);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!product) return null;

  const moveMainImage = (dir) => {
    setActiveImage((prev) => {
      const next = prev + dir;
      if (next < 0) return images.length - 1;
      if (next >= images.length) return 0;
      return next;
    });
  };

  const selectImage = (index) => {
    setActiveImage(index);
  };

  const currencyCode = selectedVariant?.currencyCode || product.currencyCode || "INR";
  const displayedPriceNumber = selectedVariant?.priceNumber ?? product.priceNumber ?? 1499;
  const displayedOldPriceNumber =
    selectedVariant?.compareAtPriceNumber ?? product.compareAtPriceNumber ?? null;
  const isAvailable = selectedVariant ? selectedVariant.availableForSale : product.availableForSale !== false;
  const activeCartKey = selectedVariant?.id || product.id;

  const buildCartPayload = () => ({
    ...product,
    variantId: selectedVariant?.id || product.defaultVariantId,
    price: selectedVariant?.price || product.price,
    priceNumber: displayedPriceNumber,
    src: selectedVariant?.image || product.src,
    quantity,
    size: selectedBottleOption || selectedVariant?.title || "",
  });

  const addQuantityToCart = () => {
    addToCart(buildCartPayload());
  };

  const handleBuyNow = () => {
    buyNow(buildCartPayload());
  };

  const tags = product.tags?.length ? product.tags : ["Floral", "Woody", "Long-lasting"];

  return (
    <main className="product-details-page">
      <section className="container shop-main-section">
        <div className="product-pagination">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/shop">Shop</Link>
          <span>/</span>
          <span>{product.name}</span>
        </div>

        <div className="product-detail">
          <div className="product-gallery">
            <img className="product-gallery-main" src={selectedImage} alt={product.name} />
            {images.length > 1 && (
              <>
                {activeImage > 0 && (
                  <button
                    className="product-gallery-nav previous"
                    type="button"
                    onClick={() => moveMainImage(-1)}
                    aria-label="Previous product image"
                  >
                    <ChevronLeft size={23} />
                  </button>
                )}
                {activeImage < images.length - 1 && (
                  <button
                    className="product-gallery-nav next"
                    type="button"
                    onClick={() => moveMainImage(1)}
                    aria-label="Next product image"
                  >
                    <ChevronRight size={23} />
                  </button>
                )}
                <div className="product-gallery-thumbs">
                  <div className="thumbnail-list">
                    {visibleThumbnails.map((image, offset) => {
                      const index = thumbnailStart + offset;
                      return (
                        <button
                          type="button"
                          className={activeImage === index ? "active" : ""}
                          onClick={() => selectImage(index)}
                          key={`${image}-${index}`}
                          aria-label={`View ${product.name} image ${index + 1}`}
                        >
                          <img src={image} alt="" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
          <div className="product-detail-info">
            <span className="eyebrow">{product.badge || "Signature Collection"}</span>
            <h1>{product.name}</h1>
            <div className="product-detail-meta">
              <span className="detail-rating">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star key={index} size={15} fill={index < 5 ? "currentColor" : "none"} />
                ))}
                <strong>5.0</strong>
              </span>
              <span className="detail-stock">
                <i />
                {isAvailable ? "In Stock" : "Out of Stock"}
              </span>
            </div>

            <div className="price big">
              <strong>{formatSymbolMoney(displayedPriceNumber, currencyCode)}</strong>
              {displayedOldPriceNumber && displayedOldPriceNumber > displayedPriceNumber && (
                <del>{formatSymbolMoney(displayedOldPriceNumber, currencyCode)}</del>
              )}
            </div>

            {bottleOptions.length > 0 && (
              <BottleSizeOptions
                options={bottleOptions}
                selected={selectedBottleOption}
                onSelect={setSelectedBottle}
              />
            )}

            <div className="product-description-detailed">
              {product.descriptionHtml ? (
                <div dangerouslySetInnerHTML={{ __html: product.descriptionHtml }} />
              ) : (
                <>
                  <p>
                    In a world that never stops chasing, Scent of Surrender invites you to
                    pause… and power up.
                  </p>
                  <p>
                    Crafted for the modern explorer, {product.name} is a bold yet mysterious
                    fragrance that blends deep woods, warm spice, and sensual musk into an
                    unforgettable signature scent. It&apos;s not just perfume — it&apos;s an
                    attitude.
                  </p>
                  <p>
                    This fragrance is for the man who walks alone, but never unnoticed.
                    <br />
                    For the one who surrenders to the moment… yet commands every room.
                  </p>
                  <p>
                    <strong>Dark. Magnetic. Timeless.</strong>
                  </p>

                  <h4>Fragrance Profile</h4>
                  <p>
                    <strong>Fragrance Family:</strong> Woody Oriental / Spicy Amber
                  </p>
                  <p>
                    <strong>Top Notes:</strong> Bergamot • Black Pepper • Fresh Citrus
                  </p>
                  <p>
                    <strong>Heart Notes:</strong> Lavender • Cardamom • Smoky Incense
                  </p>
                  <p>
                    <strong>Base Notes:</strong> Amber • Patchouli • Sandalwood • Musk • Vanilla
                  </p>
                </>
              )}
            </div>

            <div className="product-tags">
              {tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>

            <div className="product-purchase-row">
              <div className="product-quantity">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                >
                  <Minus size={17} />
                </button>
                <strong>{quantity}</strong>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((current) => current + 1)}
                >
                  <Plus size={17} />
                </button>
              </div>
              <button
                className="primary-btn"
                disabled={!isAvailable || cartLoading}
                onClick={addQuantityToCart}
              >
                <ShoppingBag size={18} />
                {cartLoading
                  ? "Adding..."
                  : !isAvailable
                  ? "Sold Out"
                  : inCart(activeCartKey)
                  ? "Add Another"
                  : "Add to Cart"}
              </button>
              <button
                type="button"
                className="light-btn product-buy-now"
                disabled={!isAvailable || cartLoading}
                onClick={handleBuyNow}
              >
                Buy Now
              </button>
            </div>

            <div className="prepaid-offer">Get extra 5% off on prepaid orders</div>
          </div>
        </div>

        <div className="product-benefits-fullwidth">
          <ProductBenefit icon={ShieldCheck} text="Secure Transaction" />
          <ProductBenefit icon={Banknote} text="Pay on Delivery" />
          <ProductBenefit icon={MapPinned} text="Easy Order Tracking" />
          <ProductBenefit icon={Truck} text="Free Delivery" />
        </div>
      </section>

      <div className={`product-section__sticky-product ${showSticky ? "show" : ""}`}>
        <div className="container sticky-product-inner">
          <img src={selectedImage} alt="" />
          <div className="sticky-product-copy">
            <strong>{product.name}</strong>
            <span>{formatSymbolMoney(displayedPriceNumber, currencyCode)}</span>
          </div>
          <div className="sticky-product-quantity">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQuantity((current) => Math.max(1, current - 1))}
            >
              <Minus size={16} />
            </button>
            <strong>{quantity}</strong>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQuantity((current) => current + 1)}
            >
              <Plus size={16} />
            </button>
          </div>
          <button
            type="button"
            className="primary-btn sticky-product-add"
            disabled={!isAvailable || cartLoading}
            onClick={addQuantityToCart}
          >
            <ShoppingBag size={17} />
            {!isAvailable ? "Sold Out" : inCart(activeCartKey) ? "Add Another" : "Add to Cart"}
          </button>
        </div>
      </div>
    </main>
  );
}
