import {
  shopifyFetch,
  isShopifyConfigured,
  SHOPIFY_STORE_DOMAIN,
  SHOPIFY_ACCOUNT_URL,
  SHOPIFY_COLLECTION_HANDLES,
} from "./client.js";
import {
  GET_PRODUCTS_QUERY,
  GET_PRODUCT_BY_HANDLE_QUERY,
  GET_COLLECTIONS_QUERY,
  GET_COLLECTION_PRODUCTS_QUERY,
  GET_CART_QUERY,
  CART_CREATE_MUTATION,
  CART_LINES_ADD_MUTATION,
  CART_LINES_UPDATE_MUTATION,
  CART_LINES_REMOVE_MUTATION,
  CART_DISCOUNT_CODES_UPDATE_MUTATION,
} from "./queries.js";
import {
  normalizeShopifyProduct,
  normalizeShopifyCollection,
  normalizeShopifyCart,
  formatMoney,
  formatSymbolMoney,
} from "./mappers.js";

export {
  isShopifyConfigured,
  SHOPIFY_STORE_DOMAIN,
  SHOPIFY_ACCOUNT_URL,
  SHOPIFY_COLLECTION_HANDLES,
  formatMoney,
  formatSymbolMoney,
};

export {
  isCustomerAuthConfigured,
  SHOPIFY_CUSTOMER_CLIENT_ID,
  getRedirectUri,
  getLogoutUri,
  startShopifyCustomerLogin,
  completeShopifyCustomerCallback,
  logoutShopifyCustomer,
  fetchCustomerAccountProfile,
  updateCustomerAccountName,
} from "./customerAuth.js";

// ============================================================================
// Products & Collections
// ============================================================================

export async function fetchProducts({ first = 50, sortKey = "CREATED_AT", reverse = true, query } = {}) {
  const data = await shopifyFetch({
    query: GET_PRODUCTS_QUERY,
    variables: { first, sortKey, reverse, query },
  });
  return (data.products?.edges || []).map(({ node }) => normalizeShopifyProduct(node)).filter(Boolean);
}

export async function fetchProductByHandle(handle) {
  if (!handle) return null;
  const data = await shopifyFetch({
    query: GET_PRODUCT_BY_HANDLE_QUERY,
    variables: { handle },
  });
  return normalizeShopifyProduct(data.product);
}

export async function fetchCollections(first = 20) {
  const data = await shopifyFetch({
    query: GET_COLLECTIONS_QUERY,
    variables: { first },
  });
  return (data.collections?.edges || []).map(({ node }) => normalizeShopifyCollection(node)).filter(Boolean);
}

export async function fetchCollectionProducts(handle, first = 50) {
  if (!handle) return { collection: null, products: [] };
  const data = await shopifyFetch({
    query: GET_COLLECTION_PRODUCTS_QUERY,
    variables: { handle, first },
  });
  const col = data.collection;
  if (!col) return { collection: null, products: [] };

  return {
    collection: normalizeShopifyCollection(col),
    products: (col.products?.edges || []).map(({ node }) => normalizeShopifyProduct(node)).filter(Boolean),
  };
}

// ============================================================================
// Cart & Hosted Checkout
// ============================================================================

function checkUserErrors(userErrors, fallbackMsg) {
  if (userErrors && userErrors.length > 0) {
    throw new Error(userErrors.map((e) => e.message).join(", ") || fallbackMsg);
  }
}

export async function getCart(cartId) {
  if (!cartId) return null;
  const data = await shopifyFetch({
    query: GET_CART_QUERY,
    variables: { cartId },
  });
  return normalizeShopifyCart(data.cart);
}

export async function createCart({ lines = [], buyerIdentity } = {}) {
  const input = { lines };
  if (buyerIdentity) {
    input.buyerIdentity = buyerIdentity;
  }
  const data = await shopifyFetch({
    query: CART_CREATE_MUTATION,
    variables: { input },
  });
  checkUserErrors(data.cartCreate?.userErrors, "Unable to create cart.");
  return normalizeShopifyCart(data.cartCreate?.cart);
}

export async function addCartLines(cartId, lines) {
  const data = await shopifyFetch({
    query: CART_LINES_ADD_MUTATION,
    variables: { cartId, lines },
  });
  checkUserErrors(data.cartLinesAdd?.userErrors, "Unable to add item to cart.");
  return normalizeShopifyCart(data.cartLinesAdd?.cart);
}

export async function updateCartLines(cartId, lines) {
  const data = await shopifyFetch({
    query: CART_LINES_UPDATE_MUTATION,
    variables: { cartId, lines },
  });
  checkUserErrors(data.cartLinesUpdate?.userErrors, "Unable to update cart.");
  return normalizeShopifyCart(data.cartLinesUpdate?.cart);
}

export async function removeCartLines(cartId, lineIds) {
  const data = await shopifyFetch({
    query: CART_LINES_REMOVE_MUTATION,
    variables: { cartId, lineIds },
  });
  checkUserErrors(data.cartLinesRemove?.userErrors, "Unable to remove item from cart.");
  return normalizeShopifyCart(data.cartLinesRemove?.cart);
}

export async function applyCartDiscountCodes(cartId, discountCodes) {
  const data = await shopifyFetch({
    query: CART_DISCOUNT_CODES_UPDATE_MUTATION,
    variables: { cartId, discountCodes },
  });
  checkUserErrors(data.cartDiscountCodesUpdate?.userErrors, "Unable to apply discount code.");
  return normalizeShopifyCart(data.cartDiscountCodesUpdate?.cart);
}
