import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  completeShopifyCustomerCallback,
  fetchCustomerAccountProfile,
  getValidCustomerAccessToken,
  isCustomerAuthConfigured,
  logoutShopifyCustomer,
  startShopifyCustomerLogin,
  updateCustomerAccountName,
} from "../lib/shopify/customerAuth.js";

const AuthContext = createContext(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(isCustomerAuthConfigured);
  const [authError, setAuthError] = useState(null);

  const hydrateProfile = useCallback(async () => {
    if (!isCustomerAuthConfigured) {
      setCustomer(null);
      setLoading(false);
      return null;
    }

    try {
      const token = await getValidCustomerAccessToken();
      if (!token) {
        setCustomer(null);
        return null;
      }
      const profile = await fetchCustomerAccountProfile();
      setCustomer(profile);
      return profile;
    } catch (err) {
      console.error("[Shopify AuthContext] Profile load failed:", err);
      setCustomer(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateProfile();
  }, [hydrateProfile]);

  const login = useCallback(async ({ returnTo = "/account" } = {}) => {
    setAuthError(null);
    try {
      await startShopifyCustomerLogin({ returnTo });
    } catch (err) {
      const msg = err.message || "Unable to start Shopify login.";
      setAuthError(msg);
      throw err;
    }
  }, []);

  const handleAuthCallback = useCallback(
    async (search) => {
      setAuthError(null);
      setLoading(true);
      try {
        const { returnTo } = await completeShopifyCustomerCallback(search);
        const profile = await fetchCustomerAccountProfile();
        setCustomer(profile);
        return { ok: true, returnTo, customer: profile };
      } catch (err) {
        const msg = err.message || "Authentication callback failed.";
        setAuthError(msg);
        return { ok: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const updateName = useCallback(async ({ firstName, lastName }) => {
    const updated = await updateCustomerAccountName({ firstName, lastName });
    if (updated) {
      setCustomer((prev) =>
        prev
          ? {
              ...prev,
              firstName: updated.firstName || "",
              lastName: updated.lastName || "",
              name:
                updated.displayName ||
                [updated.firstName, updated.lastName].filter(Boolean).join(" ") ||
                prev.name,
            }
          : prev
      );
    }
    return updated;
  }, []);

  const logout = useCallback(async () => {
    setCustomer(null);
    setAuthError(null);
    await logoutShopifyCustomer();
  }, []);

  const value = useMemo(
    () => ({
      customer,
      isLoggedIn: Boolean(customer),
      loading,
      authError,
      isCustomerAuthConfigured,
      login,
      handleAuthCallback,
      refreshProfile: hydrateProfile,
      updateName,
      logout,
    }),
    [customer, loading, authError, login, handleAuthCallback, hydrateProfile, updateName, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
