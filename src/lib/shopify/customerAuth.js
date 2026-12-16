import { SHOPIFY_STORE_DOMAIN, isShopifyConfigured } from "./client.js";
import { formatMoney } from "./mappers.js";

const rawClientId = (import.meta.env.VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID || "").trim();
const rawRedirectUri = (import.meta.env.VITE_SHOPIFY_CUSTOMER_ACCOUNT_REDIRECT_URI || "").trim();
const rawLogoutUri = (import.meta.env.VITE_SHOPIFY_CUSTOMER_ACCOUNT_LOGOUT_URI || "").trim();

const isPlaceholderClientId = (val) =>
  !val || val.includes("your_customer_account_client_id");

export const SHOPIFY_CUSTOMER_CLIENT_ID = rawClientId;
export const isCustomerAuthConfigured =
  isShopifyConfigured && !isPlaceholderClientId(SHOPIFY_CUSTOMER_CLIENT_ID);

const STORAGE_KEYS = {
  tokens: "sos_shopify_ca_tokens",
  verifier: "sos_shopify_pkce_verifier",
  state: "sos_shopify_oauth_state",
  nonce: "sos_shopify_oauth_nonce",
  returnTo: "sos_shopify_oauth_return_to",
};

let cachedDiscovery = null;

export function getRedirectUri() {
  if (rawRedirectUri) return rawRedirectUri;
  if (typeof window !== "undefined") {
    return `${window.location.origin}/auth/callback`;
  }
  return "http://localhost:5173/auth/callback";
}

export function getLogoutUri() {
  if (rawLogoutUri) return rawLogoutUri;
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return "http://localhost:5173";
}

// ============================================================================
// PKCE & Random Helpers (Web Crypto API)
// ============================================================================

function randomString(length = 64) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function base64UrlEncode(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function createCodeChallenge(verifier) {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return base64UrlEncode(digest);
}

// ============================================================================
// Shopify OpenID & Customer Account API Discovery
// ============================================================================

export async function discoverCustomerAccountEndpoints() {
  if (cachedDiscovery) return cachedDiscovery;
  if (!SHOPIFY_STORE_DOMAIN) {
    throw new Error("Missing VITE_SHOPIFY_STORE_DOMAIN in .env.local");
  }

  const [oidcRes, caRes] = await Promise.all([
    fetch(`https://${SHOPIFY_STORE_DOMAIN}/.well-known/openid-configuration`),
    fetch(`https://${SHOPIFY_STORE_DOMAIN}/.well-known/customer-account-api`),
  ]);

  if (!oidcRes.ok) {
    throw new Error(
      `Failed to fetch Shopify OpenID configuration (${oidcRes.status}). Check your store domain and Customer Account API JavaScript origins.`
    );
  }
  if (!caRes.ok) {
    throw new Error(
      `Failed to fetch Shopify Customer Account API discovery (${caRes.status}).`
    );
  }

  const oidc = await oidcRes.json();
  const ca = await caRes.json();

  cachedDiscovery = {
    authorizationEndpoint: oidc.authorization_endpoint,
    tokenEndpoint: oidc.token_endpoint,
    endSessionEndpoint: oidc.end_session_endpoint,
    graphqlApi: ca.graphql_api || ca.graphql_api_url,
  };

  return cachedDiscovery;
}

// ============================================================================
// Token Storage & Refresh
// ============================================================================

export function readStoredCustomerTokens() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.tokens);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.accessToken ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCustomerTokens(tokenResponse) {
  const expiresInSec = Number(tokenResponse.expires_in || 3600);
  const expiresAt = Date.now() + Math.max(60, expiresInSec - 60) * 1000;
  const payload = {
    accessToken: tokenResponse.access_token,
    refreshToken: tokenResponse.refresh_token || null,
    idToken: tokenResponse.id_token || null,
    expiresAt,
  };
  localStorage.setItem(STORAGE_KEYS.tokens, JSON.stringify(payload));
  return payload;
}

export function clearCustomerTokens() {
  localStorage.removeItem(STORAGE_KEYS.tokens);
  sessionStorage.removeItem(STORAGE_KEYS.verifier);
  sessionStorage.removeItem(STORAGE_KEYS.state);
  sessionStorage.removeItem(STORAGE_KEYS.nonce);
  sessionStorage.removeItem(STORAGE_KEYS.returnTo);
}

export async function refreshCustomerAccessToken(refreshToken) {
  if (!refreshToken || !isCustomerAuthConfigured) return null;
  const { tokenEndpoint } = await discoverCustomerAccountEndpoints();

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: SHOPIFY_CUSTOMER_CLIENT_ID,
    refresh_token: refreshToken,
  });

  const res = await fetch(tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!res.ok) {
    clearCustomerTokens();
    return null;
  }

  const data = await res.json();
  if (!data.access_token) {
    clearCustomerTokens();
    return null;
  }

  return saveCustomerTokens({
    ...data,
    refresh_token: data.refresh_token || refreshToken,
  });
}

export async function getValidCustomerAccessToken() {
  const stored = readStoredCustomerTokens();
  if (!stored) return null;

  if (stored.expiresAt && Date.now() < stored.expiresAt) {
    return stored.accessToken;
  }

  if (stored.refreshToken) {
    const refreshed = await refreshCustomerAccessToken(stored.refreshToken);
    return refreshed?.accessToken || null;
  }

  clearCustomerTokens();
  return null;
}

// ============================================================================
// OAuth 2.0 + PKCE Login / Register & Callback Exchange
// ============================================================================

/**
 * Initiates Shopify Headless Customer Account OAuth 2.0 + PKCE flow.
 * Handles both Login and Register seamlessly via Shopify's OTP screen.
 */
export async function startShopifyCustomerLogin({ returnTo = "/account" } = {}) {
  if (!isCustomerAuthConfigured) {
    throw new Error(
      "Add VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID to .env.local to enable Shopify Headless Login & Register."
    );
  }

  const { authorizationEndpoint } = await discoverCustomerAccountEndpoints();
  const codeVerifier = randomString(64);
  const codeChallenge = await createCodeChallenge(codeVerifier);
  const state = randomString(32);
  const nonce = randomString(32);

  sessionStorage.setItem(STORAGE_KEYS.verifier, codeVerifier);
  sessionStorage.setItem(STORAGE_KEYS.state, state);
  sessionStorage.setItem(STORAGE_KEYS.nonce, nonce);
  sessionStorage.setItem(STORAGE_KEYS.returnTo, returnTo);

  const authUrl = new URL(authorizationEndpoint);
  authUrl.searchParams.set("scope", "openid email customer-account-api:full");
  authUrl.searchParams.set("client_id", SHOPIFY_CUSTOMER_CLIENT_ID);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("redirect_uri", getRedirectUri());
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("nonce", nonce);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  window.location.href = authUrl.toString();
}

/**
 * Exchanges the authorization code returned to `/auth/callback` for tokens.
 */
export async function completeShopifyCustomerCallback(search = window.location.search) {
  const params = new URLSearchParams(search);
  const errorParam = params.get("error");
  const errorDesc = params.get("error_description");
  if (errorParam) {
    throw new Error(errorDesc || `Shopify authentication failed (${errorParam}).`);
  }

  const code = params.get("code");
  const returnedState = params.get("state");
  const expectedState = sessionStorage.getItem(STORAGE_KEYS.state);
  const codeVerifier = sessionStorage.getItem(STORAGE_KEYS.verifier);
  const returnTo = sessionStorage.getItem(STORAGE_KEYS.returnTo) || "/account";

  if (!code) {
    throw new Error("Missing authorization code in callback URL.");
  }
  if (!expectedState || returnedState !== expectedState) {
    throw new Error("Invalid OAuth state. Please try signing in again.");
  }
  if (!codeVerifier) {
    throw new Error("Missing PKCE verifier. Please try signing in again.");
  }

  const { tokenEndpoint } = await discoverCustomerAccountEndpoints();

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: SHOPIFY_CUSTOMER_CLIENT_ID,
    redirect_uri: getRedirectUri(),
    code,
    code_verifier: codeVerifier,
  });

  const res = await fetch(tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(
      data.error_description || data.error || `Token exchange failed (${res.status}).`
    );
  }

  const tokens = saveCustomerTokens(data);

  sessionStorage.removeItem(STORAGE_KEYS.verifier);
  sessionStorage.removeItem(STORAGE_KEYS.state);
  sessionStorage.removeItem(STORAGE_KEYS.nonce);
  sessionStorage.removeItem(STORAGE_KEYS.returnTo);

  return { tokens, returnTo };
}

/**
 * Logs the customer out locally and from Shopify's OIDC session.
 */
export async function logoutShopifyCustomer() {
  const stored = readStoredCustomerTokens();
  const idToken = stored?.idToken;
  clearCustomerTokens();

  if (!isCustomerAuthConfigured || !idToken) {
    return false;
  }

  try {
    const { endSessionEndpoint } = await discoverCustomerAccountEndpoints();
    if (endSessionEndpoint) {
      const logoutUrl = new URL(endSessionEndpoint);
      logoutUrl.searchParams.set("id_token_hint", idToken);
      logoutUrl.searchParams.set("post_logout_redirect_uri", getLogoutUri());
      window.location.href = logoutUrl.toString();
      return true;
    }
  } catch (err) {
    console.error("[Shopify Customer Auth] Logout redirect failed:", err);
  }
  return false;
}

// ============================================================================
// Customer Account GraphQL API Client
// ============================================================================

async function customerAccountGraphQL({ query, variables = {} }) {
  const accessToken = await getValidCustomerAccessToken();
  if (!accessToken) {
    throw new Error("Customer is not signed in.");
  }

  const { graphqlApi } = await discoverCustomerAccountEndpoints();
  if (!graphqlApi) {
    throw new Error("Could not discover Shopify Customer Account GraphQL endpoint.");
  }

  const res = await fetch(graphqlApi, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: accessToken,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (res.status === 401) {
    clearCustomerTokens();
    throw new Error("Session expired. Please sign in again.");
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Customer Account API error (${res.status}): ${text || res.statusText}`);
  }

  const json = await res.json();
  if (json.errors && json.errors.length > 0) {
    throw new Error(json.errors.map((e) => e.message).join(" | "));
  }

  return json.data;
}

const CUSTOMER_ACCOUNT_QUERY = /* GraphQL */ `
  query GetCustomerAccount {
    customer {
      id
      firstName
      lastName
      displayName
      emailAddress {
        emailAddress
      }
      phoneNumber {
        phoneNumber
      }
      defaultAddress {
        id
        firstName
        lastName
        address1
        address2
        city
        zoneCode
        zip
        territoryCode
      }
      orders(first: 15, sortKey: PROCESSED_AT, reverse: true) {
        nodes {
          id
          name
          processedAt
          financialStatus
          fulfillmentStatus
          statusPageUrl
          totalPrice {
            amount
            currencyCode
          }
          lineItems(first: 10) {
            nodes {
              title
              quantity
              image {
                url
                altText
              }
            }
          }
        }
      }
    }
  }
`;

const CUSTOMER_UPDATE_MUTATION = /* GraphQL */ `
  mutation CustomerUpdate($input: CustomerUpdateInput!) {
    customerUpdate(input: $input) {
      customer {
        id
        firstName
        lastName
        displayName
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export async function fetchCustomerAccountProfile() {
  const data = await customerAccountGraphQL({ query: CUSTOMER_ACCOUNT_QUERY });
  const c = data?.customer;
  if (!c) return null;

  const email = c.emailAddress?.emailAddress || "";
  const phone = c.phoneNumber?.phoneNumber || "";
  const fullName =
    c.displayName ||
    [c.firstName, c.lastName].filter(Boolean).join(" ") ||
    email ||
    "SOS Member";

  const orders = (c.orders?.nodes || []).map((order) => ({
    id: order.id,
    name: order.name,
    processedAt: order.processedAt,
    financialStatus: order.financialStatus || "CONFIRMED",
    fulfillmentStatus: order.fulfillmentStatus || "UNFULFILLED",
    statusPageUrl: order.statusPageUrl || "",
    totalPrice: formatMoney(
      order.totalPrice?.amount || 0,
      order.totalPrice?.currencyCode || "INR"
    ),
    lineItems: (order.lineItems?.nodes || []).map((li) => ({
      title: li.title,
      quantity: li.quantity,
      image: li.image?.url || "",
    })),
  }));

  return {
    id: c.id,
    firstName: c.firstName || "",
    lastName: c.lastName || "",
    name: fullName,
    email,
    phone,
    defaultAddress: c.defaultAddress || null,
    orders,
  };
}

export async function updateCustomerAccountName({ firstName, lastName }) {
  const data = await customerAccountGraphQL({
    query: CUSTOMER_UPDATE_MUTATION,
    variables: {
      input: {
        firstName: firstName?.trim() || "",
        lastName: lastName?.trim() || "",
      },
    },
  });

  const errors = data?.customerUpdate?.userErrors || [];
  if (errors.length > 0) {
    throw new Error(errors.map((e) => e.message).join(", "));
  }
  return data?.customerUpdate?.customer || null;
}
