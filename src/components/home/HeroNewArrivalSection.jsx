import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "../shop/ProductCard.jsx";
import { useStore } from "../../context/StoreContext.jsx";
import { ArrowIcon } from "../icons/Icons.jsx";

const visibleCount = 3;
const slideDelay = 2600;

export default function HeroNewArrivalSection() {
  const { newArrivals, products } = useStore();
  const [activeIndex, setActiveIndex] = useState(0);

  const arrivalProducts = useMemo(() => {
    const source = newArrivals.length > 0 ? newArrivals : products;
    return source.slice(0, 5);
  }, [newArrivals, products]);

  const visibleProducts = useMemo(() => {
    if (arrivalProducts.length === 0) return [];
    const count = Math.min(visibleCount, arrivalProducts.length);
    return Array.from(
      { length: count },
      (_, index) => arrivalProducts[(activeIndex + index) % arrivalProducts.length]
    );
  }, [activeIndex, arrivalProducts]);

  useEffect(() => {
    if (arrivalProducts.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % arrivalProducts.length);
    }, slideDelay);

    return () => window.clearInterval(timer);
  }, [arrivalProducts.length]);

  return (
    <section className="hero-arrival-section">
      <div className="hero-arrival-inner">
        <div className="hero-arrival-copy">
          <span className="hero-arrival-eyebrow">New Arrival</span>
          <h2>Highlight new scents prominently</h2>
          <p>Discover fresh SOS signatures crafted for presence, depth, and unforgettable everyday luxury.</p>
          <Link to="/shop" className="hero-arrival-link">
            <span>View All</span>
            <ArrowIcon />
          </Link>
        </div>

        <div className="hero-arrival-swiper" aria-label="New arrival products">
          <div className="hero-arrival-track" key={activeIndex}>
            {visibleProducts.map((product) => (
              <ProductCard product={product} variant="heroArrival" key={product.id} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
