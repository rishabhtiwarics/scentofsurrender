/**
 * Format Shopify MoneyV2 amount cleanly for display.
 */
export function formatMoney(amount, currencyCode = "INR") {
  const num = Number(amount);
  if (Number.isNaN(num)) return "Rs. 0";

  if (currencyCode === "INR") {
    return `Rs. ${Math.round(num).toLocaleString("en-IN")}`;
  }

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: num % 1 === 0 ? 0 : 2,
    }).format(num);
  } catch {
    return `${currencyCode} ${num.toLocaleString("en-IN")}`;
  }
}

/**
 * Format price with symbol (e.g., ₹1,999) for product cards & detail pages.
 */
export function formatSymbolMoney(amount, currencyCode = "INR") {
  const num = Number(amount);
  if (Number.isNaN(num)) return "₹0";

  if (currencyCode === "INR") {
    return `₹${Math.round(num).toLocaleString("en-IN")}`;
  }

  return formatMoney(amount, currencyCode);
}

/**
 * Normalize a Shopify Storefront API Product node into the app's unified product shape.
 */
export function normalizeShopifyProduct(node) {
  if (!node) return null;

  const images = (node.images?.edges || []).map((e) => e.node?.url).filter(Boolean);
  const featuredImage = node.featuredImage?.url || images[0] || "";
  const variants = (node.variants?.edges || []).map(({ node: v }) => {
    const priceNumber = Number(v.price?.amount || 0);
    const compareAtNumber = v.compareAtPrice?.amount ? Number(v.compareAtPrice.amount) : null;
    const currencyCode = v.price?.currencyCode || "INR";

    return {
      id: v.id,
      title: v.title,
      availableForSale: v.availableForSale,
      quantityAvailable: v.quantityAvailable,
      selectedOptions: v.selectedOptions || [],
      priceNumber,
      price: formatMoney(priceNumber, currencyCode),
      symbolPrice: formatSymbolMoney(priceNumber, currencyCode),
      compareAtPriceNumber: compareAtNumber,
      compareAtPrice: compareAtNumber ? formatSymbolMoney(compareAtNumber, currencyCode) : null,
      currencyCode,
      image: v.image?.url || featuredImage,
    };
  });

  const defaultVariant = variants.find((v) => v.availableForSale) || variants[0] || null;
  const minPrice = Number(node.priceRange?.minVariantPrice?.amount || defaultVariant?.priceNumber || 0);
  const currencyCode = node.priceRange?.minVariantPrice?.currencyCode || defaultVariant?.currencyCode || "INR";
  const compareAtMin = Number(node.compareAtPriceRange?.minVariantPrice?.amount || 0);
  const compareAtPriceNumber =
    compareAtMin > minPrice
      ? compareAtMin
      : defaultVariant?.compareAtPriceNumber > minPrice
      ? defaultVariant.compareAtPriceNumber
      : null;

  const sizeOption = (node.options || []).find(
    (opt) => /size|volume|ml|pack|weight/i.test(opt.name)
  ) || (node.options || []).find((opt) => opt.name !== "Title");

  const sizeValues = sizeOption
    ? sizeOption.values
    : variants
        .map((v) => v.title)
        .filter((title) => title && title !== "Default Title");

  return {
    id: node.handle,
    handle: node.handle,
    shopifyId: node.id,
    name: node.title,
    price: formatMoney(minPrice, currencyCode),
    symbolPrice: formatSymbolMoney(minPrice, currencyCode),
    priceNumber: minPrice,
    compareAtPriceNumber,
    compareAtPrice: compareAtPriceNumber ? formatSymbolMoney(compareAtPriceNumber, currencyCode) : null,
    currencyCode,
    src: featuredImage,
    hoverSrc: images[1] || null,
    images: images.length > 0 ? images : featuredImage ? [featuredImage] : [],
    note: node.description || "",
    descriptionHtml: node.descriptionHtml || "",
    productType: node.productType || "",
    vendor: node.vendor || "",
    tags: node.tags || [],
    badge: node.productType || "Signature Collection",
    availableForSale: node.availableForSale ?? true,
    createdAt: node.createdAt,
    options: node.options || [],
    sizeOptions: sizeValues,
    variants,
    defaultVariantId: defaultVariant?.id || null,
    rating: 5,
    isShopify: true,
  };
}

/**
 * Normalize a Shopify Collection node.
 */
export function normalizeShopifyCollection(node) {
  if (!node) return null;
  return {
    id: node.id,
    handle: node.handle,
    title: node.title,
    description: node.description || "",
    image: node.image?.url || "",
  };
}

/**
 * Normalize a Shopify Cart object into the shape CartContext & Cart UI expect.
 */
export function normalizeShopifyCart(cart) {
  if (!cart) return null;

  const currencyCode = cart.cost?.subtotalAmount?.currencyCode || "INR";
  const subtotalAmount = Number(cart.cost?.subtotalAmount?.amount || 0);
  const totalAmount = Number(cart.cost?.totalAmount?.amount || subtotalAmount);
  const discountAmount = Math.max(0, subtotalAmount - totalAmount);

  const lines = (cart.lines?.edges || []).map(({ node: line }) => {
    const merch = line.merchandise || {};
    const product = merch.product || {};
    const unitPrice = Number(
      line.cost?.amountPerQuantity?.amount || merch.price?.amount || 0
    );
    const lineCurrency =
      line.cost?.amountPerQuantity?.currencyCode || merch.price?.currencyCode || currencyCode;

    return {
      id: line.id,
      lineId: line.id,
      merchandiseId: merch.id,
      variantId: merch.id,
      productHandle: product.handle || "",
      name: product.title || merch.title || "Product",
      price: formatMoney(unitPrice, lineCurrency),
      priceNumber: unitPrice,
      currencyCode: lineCurrency,
      src: merch.image?.url || product.featuredImage?.url || "",
      quantity: line.quantity,
      size: merch.title && merch.title !== "Default Title" ? merch.title : "",
    };
  });

  return {
    id: cart.id,
    checkoutUrl: cart.checkoutUrl,
    totalQuantity: cart.totalQuantity || lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotalAmount,
    totalAmount,
    discountAmount,
    currencyCode,
    discountCodes: cart.discountCodes || [],
    lines,
  };
}
