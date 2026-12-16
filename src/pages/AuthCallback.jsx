import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { ArrowIcon } from "../components/icons/Icons.jsx";
import { ShieldCheck } from "../components/common/Icons.jsx";

export default function AuthCallback() {
  const { handleAuthCallback } = useAuth();
  const navigate = useNavigate();
  const handledRef = useRef(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    handleAuthCallback(window.location.search).then((res) => {
      if (res.ok) {
        const target = !res.returnTo || res.returnTo === "/account" ? "/" : res.returnTo;
        navigate(target, { replace: true });
      } else {
        setErrorMsg(res.error || "Could not complete sign in.");
      }
    });
  }, [handleAuthCallback, navigate]);

  return (
    <main className="sos-account-page">
      <section className="sos-account__section">
        <div className="sos-account__container">
          <div className="sos-account__callback-card">
            <div className="sos-account__badge-icon">
              <ShieldCheck size={24} />
            </div>
            {errorMsg ? (
              <>
                <span className="sos-cart__eyebrow-pill">Authentication Issue</span>
                <h1>Sign-In Could Not Complete</h1>
                <p>{errorMsg}</p>
                <Link to="/" className="sos-account__primary-btn">
                  <span>Back to Home</span>
                  <ArrowIcon />
                </Link>
              </>
            ) : (
              <>
                <span className="sos-cart__eyebrow-pill">Shopify Headless</span>
                <h1>Signing You In...</h1>
                <p>Verifying your secure Shopify session...</p>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
