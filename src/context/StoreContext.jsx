import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { products as localRawProducts } from "../data/assets.js";
import {
  fetchCollections,
  fetchCollectionProducts,
  fetchProductByHandle,
  fetchProducts,
  isShopifyConfigured,
  SHOPIFY_COLLECTION_HANDLES,
  formatSymbolMoney,
} from "../lib/shopify/index.js";

const StoreContext = createContext(null);

function normalizeLocalProduct(item) {
  const priceNumber =
    typeof item.price === "number"
      ? item.price
      : parseInt(String(item.price || "0").replace(/[^0-9]/g, ""), 10) || 1999;
  const price50 = Math.round(priceNumber * 0.5);

  return {
    ...item,
    handle: item.id,
    priceNumber,
    symbolPrice: formatSymbolMoney(priceNumber, "INR"),
    compareAtPriceNumber: priceNumber + 500,
    compareAtPrice: formatSymbolMoney(priceNumber + 500, "INR"),
    currencyCode: "INR",
    images: item.src ? [item.src, item.src, item.src] : [],
    hoverSrc: null,
    tags: ["Floral", "Woody", "Long-lasting"],
    badge: "Signature Collection",
    availableForSale: true,
    sizeOptions: ["50ml", "100ml"],
    variants: [
      {
        id: `${item.id}-50ml`,
        title: "50ml",
        availableForSale: true,
        priceNumber: price50,
        price: `Rs. ${price50.toLocaleString("en-IN")}`,
        symbolPrice: formatSymbolMoney(price50, "INR"),
        compareAtPriceNumber: Math.round((priceNumber + 500) * 0.5),
        compareAtPrice: formatSymbolMoney(Math.round((priceNumber + 500) * 0.5), "INR"),
        currencyCode: "INR",
        image: item.src,
      },
      {
        id: `${item.id}-100ml`,
        title: "100ml",
        availableForSale: true,
        priceNumber,
        price: `Rs. ${priceNumber.toLocaleString("en-IN")}`,
        symbolPrice: formatSymbolMoney(priceNumber, "INR"),
        compareAtPriceNumber: priceNumber + 500,
        compareAtPrice: formatSymbolMoney(priceNumber + 500, "INR"),
        currencyCode: "INR",
        image: item.src,
      },
    ],
    defaultVariantId: `${item.id}-100ml`,
    rating: 5,
    isShopify: false,
  };
}

const fallbackProducts = localRawProducts.map(normalizeLocalProduct);

export function StoreProvider({ children }) {
  const [products, setProducts] = useState(fallbackProducts);
  const [collections, setCollections] = useState([]);
  const [collectionProductsMap, setCollectionProductsMap] = useState({});
  const [newArrivals, setNewArrivals] = useState(fallbackProducts.slice(0, 5));
  const [bestSellers, setBestSellers] = useState(fallbackProducts.slice(0, 4));
  const [loading, setLoading] = useState(isShopifyConfigured);
  const [error, setError] = useState(null);
  const [source, setSource] = useState("local");

  const loadStoreData = useCallback(async () => {
    if (!isShopifyConfigured) {
      setProducts(fallbackProducts);
      setNewArrivals(fallbackProducts.slice(0, 5));
      setBestSellers(fallbackProducts.slice(0, 4));
      setSource("local");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [allProducts, allCollections, newArrivalRes, bestSellerRes] =
        await Promise.all([
          fetchProducts({ first: 50 }),
          fetchCollections(20).catch(() => []),
          fetchCollectionProducts(SHOPIFY_COLLECTION_HANDLES.newArrivals, 12).catch(
            () => ({ collection: null, products: [] })
          ),
          fetchCollectionProducts(SHOPIFY_COLLECTION_HANDLES.bestSellers, 12).catch(
            () => ({ collection: null, products: [] })
          ),
        ]);

      if (allProducts.length > 0) {
        setProducts(allProducts);
        setCollections(allCollections);
        setNewArrivals(
          newArrivalRes.products.length > 0
            ? newArrivalRes.products
            : allProducts.slice(0, 5)
        );
        setBestSellers(
          bestSellerRes.products.length > 0
            ? bestSellerRes.products
            : allProducts.slice(0, 4)
        );
        setCollectionProductsMap((prev) => ({
          ...prev,
          ...(newArrivalRes.products.length
            ? { [SHOPIFY_COLLECTION_HANDLES.newArrivals]: newArrivalRes.products }
            : {}),
          ...(bestSellerRes.products.length
            ? { [SHOPIFY_COLLECTION_HANDLES.bestSellers]: bestSellerRes.products }
            : {}),
        }));
        setSource("shopify");
      } else {
        setProducts(fallbackProducts);
        setNewArrivals(fallbackProducts.slice(0, 5));
        setBestSellers(fallbackProducts.slice(0, 4));
        setSource("local");
      }
    } catch (err) {
      console.error("[Shopify StoreContext] Failed to fetch store data:", err);
      setError(err.message || "Failed to connect to Shopify store.");
      setProducts(fallbackProducts);
      setNewArrivals(fallbackProducts.slice(0, 5));
      setBestSellers(fallbackProducts.slice(0, 4));
      setSource("local");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStoreData();
  }, [loadStoreData]);

  const getProductByHandle = useCallback(
    async (handle) => {
      if (!handle) return null;
      const existing = products.find((p) => p.handle === handle || p.id === handle);
      if (existing) return existing;

      if (isShopifyConfigured) {
        try {
          const fetched = await fetchProductByHandle(handle);
          if (fetched) {
            setProducts((prev) =>
              prev.some((p) => p.id === fetched.id) ? prev : [...prev, fetched]
            );
            return fetched;
          }
        } catch (err) {
          console.error(`[Shopify StoreContext] Failed to fetch product "${handle}":`, err);
        }
      }
      return null;
    },
    [products]
  );

  const loadCollectionProducts = useCallback(
    async (handle) => {
      if (!handle || !isShopifyConfigured) return [];
      if (collectionProductsMap[handle]) {
        return collectionProductsMap[handle];
      }
      try {
        const res = await fetchCollectionProducts(handle, 50);
        setCollectionProductsMap((prev) => ({
          ...prev,
          [handle]: res.products,
        }));
        return res.products;
      } catch (err) {
        console.error(`[Shopify StoreContext] Failed to fetch collection "${handle}":`, err);
        return [];
      }
    },
    [collectionProductsMap]
  );

  const value = useMemo(
    () => ({
      products,
      collections,
      collectionProductsMap,
      newArrivals,
      bestSellers,
      loading,
      error,
      source,
      isShopifyConfigured,
      refreshStore: loadStoreData,
      getProductByHandle,
      loadCollectionProducts,
    }),
    [
      products,
      collections,
      collectionProductsMap,
      newArrivals,
      bestSellers,
      loading,
      error,
      source,
      loadStoreData,
      getProductByHandle,
      loadCollectionProducts,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return context;
}
