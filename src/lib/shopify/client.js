const rawDomain = (import.meta.env.VITE_SHOPIFY_STORE_DOMAIN || "").trim();
const rawToken = (import.meta.env.VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN || "").trim();
const apiVersion = (import.meta.env.VITE_SHOPIFY_API_VERSION || "2026-10").trim();

export const SHOPIFY_STORE_DOMAIN = rawDomain
  .replace(/^https?:\/\//i, "")
  .replace(/\/+$/, "");

export const SHOPIFY_STOREFRONT_TOKEN = rawToken;
export const SHOPIFY_API_VERSION = apiVersion;

export const SHOPIFY_COLLECTION_HANDLES = {
  newArrivals: (import.meta.env.VITE_SHOPIFY_COLLECTION_NEW_ARRIVALS || "new-arrivals").trim(),
  bestSellers: (import.meta.env.VITE_SHOPIFY_COLLECTION_BEST_SELLERS || "best-sellers").trim(),
};

const isPlaceholder = (value) =>
  !value ||
  value.includes("your-store") ||
  value.includes("your_public_storefront_access_token");

export const isShopifyConfigured =
  !isPlaceholder(SHOPIFY_STORE_DOMAIN) && !isPlaceholder(SHOPIFY_STOREFRONT_TOKEN);

export const SHOPIFY_ENDPOINT = isShopifyConfigured
  ? `https://${SHOPIFY_STORE_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`
  : "";

const customAccountUrl = (import.meta.env.VITE_SHOPIFY_ACCOUNT_URL || "").trim();

export const SHOPIFY_ACCOUNT_URL =
  customAccountUrl ||
  (SHOPIFY_STORE_DOMAIN && !isPlaceholder(SHOPIFY_STORE_DOMAIN)
    ? `https://${SHOPIFY_STORE_DOMAIN}/account`
    : "#");

/**
 * Execute a GraphQL request against the Shopify Storefront API.
 */
export async function shopifyFetch({ query, variables = {} }) {
  if (!isShopifyConfigured) {
    throw new Error(
      "Shopify Storefront API is not configured. Add VITE_SHOPIFY_STORE_DOMAIN and VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN to .env."
    );
  }

  const response = await fetch(SHOPIFY_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": SHOPIFY_STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `Shopify API error (${response.status}): ${errorText || response.statusText}`
    );
  }

  const json = await response.json();

  if (json.errors && json.errors.length > 0) {
    const message = json.errors.map((err) => err.message).join(" | ");
    throw new Error(`Shopify GraphQL error: ${message}`);
  }

  return json.data;
}
