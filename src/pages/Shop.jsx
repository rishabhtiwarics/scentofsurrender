import React, { useMemo, useState } from "react";
import InnerBanner from "../components/common/InnerBanner.jsx";
import ProductCard from "../components/shop/ProductCard.jsx";
import FilterWidget from "../components/shop/FilterWidget.jsx";
import FilterOptions from "../components/shop/FilterOptions.jsx";
import { img } from "../data/assets.js";
import { useStore } from "../context/StoreContext.jsx";
import {
  SlidersHorizontal,
  Search,
  CheckCircle2,
  Tag,
  ShieldCheck,
  Truck,
} from "../components/common/Icons.jsx";

const shopBenefits = [
  { title: "Complimentary Shipping", text: "On all orders above ₹2000", icon: Truck },
  { title: "Free Samples", text: "2 samples with every order", icon: Tag },
  { title: "Secure Checkout", text: "100% encrypted transactions", icon: ShieldCheck },
  { title: "Authentic Products", text: "100% original fragrances", icon: CheckCircle2 },
];

export default function Shop() {
  const {
    products,
    collections,
    newArrivals,
    bestSellers,
    collectionProductsMap,
    loadCollectionProducts,
    loading,
  } = useStore();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All products");
  const [selectedCollection, setSelectedCollection] = useState("All");
  const [sort, setSort] = useState("latest");
  const [itemsToShow] = useState(24);
  const [view] = useState("grid");

  const handleCollectionChange = (title) => {
    setSelectedCollection(title);
    if (title !== "All") {
      const col = collections.find((c) => c.title === title);
      if (col) {
        loadCollectionProducts(col.handle);
      }
    }
  };

  const filteredProducts = useMemo(() => {
    let baseList = products;

    if (selectedCollection !== "All") {
      const col = collections.find((c) => c.title === selectedCollection);
      if (col && collectionProductsMap[col.handle]) {
        baseList = collectionProductsMap[col.handle];
      }
    } else if (status === "New arrivals") {
      baseList = newArrivals;
    } else if (status === "Best sellers") {
      baseList = bestSellers;
    }

    const searched = baseList.filter((p) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        (p.note && p.note.toLowerCase().includes(q)) ||
        (Array.isArray(p.tags) && p.tags.some((t) => t.toLowerCase().includes(q)))
      );
    });

    const sorted = [...searched];
    if (sort === "low") {
      sorted.sort((a, b) => (a.priceNumber || 0) - (b.priceNumber || 0));
    } else if (sort === "high") {
      sorted.sort((a, b) => (b.priceNumber || 0) - (a.priceNumber || 0));
    }

    return sorted;
  }, [
    products,
    collections,
    collectionProductsMap,
    selectedCollection,
    status,
    newArrivals,
    bestSellers,
    search,
    sort,
  ]);

  const displayedProducts = filteredProducts.slice(0, itemsToShow);
  const collectionOptions = ["All", ...collections.map((c) => c.title)];

  return (
    <main className="shop-page bg-white">
      <InnerBanner
        title="Catalog"
        eyebrow="Shop SOS"
        text="Signature scents, gifting picks, and everyday luxury in one place."
      />

      <section className="container shop-main-section">
        <div className="shop-layout">
          <aside className="shop-sidebar" aria-label="Shop filters">
            <div
              className="shop-sidebar-banner"
              style={{ backgroundImage: `url(${img("sos-800_jpg.webp")})` }}
            >
              <div className="shop-sidebar-banner__content">
                <h4>Exclusive Combo</h4>
                <p>Buy any 2 full-size bottles, get 20% off.</p>
              </div>
            </div>

            <div className="shop-sidebar-box">
              <div className="shop-sidebar-title">
                <SlidersHorizontal size={18} />
                <h2>Type &amp; Browse</h2>
              </div>

              <label className="shop-search" htmlFor="product-search">
                <Search size={18} />
                <input
                  id="product-search"
                  type="search"
                  placeholder="Search fragrances"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>

              <FilterWidget icon={<CheckCircle2 size={17} />} title="Product status">
                <FilterOptions
                  options={["All products", "New arrivals", "Best sellers"]}
                  value={status}
                  onChange={(next) => {
                    setStatus(next);
                    setSelectedCollection("All");
                  }}
                  name="status"
                />
              </FilterWidget>

              {collections.length > 0 && (
                <FilterWidget icon={<Tag size={17} />} title="Collections">
                  <FilterOptions
                    options={collectionOptions}
                    value={selectedCollection}
                    onChange={handleCollectionChange}
                    name="collection"
                  />
                </FilterWidget>
              )}
            </div>
          </aside>

          <div className="shop-products">
            <div className="shop-toolbar">
              <div className="shop-toolbar-header">
                <h2>{selectedCollection !== "All" ? selectedCollection : "All Fragrances"}</h2>
                <p>
                  {loading
                    ? "Loading catalog..."
                    : `Showing ${displayedProducts.length ? `1–${displayedProducts.length}` : "0"} of ${filteredProducts.length} products`}
                </p>
              </div>
              <div className="shop-controls">
                <label>
                  Sort:
                  <select
                    value={sort}
                    onChange={(event) => setSort(event.target.value)}
                    aria-label="Sort products"
                  >
                    <option value="latest">Sort by latest</option>
                    <option value="low">Price: low to high</option>
                    <option value="high">Price: high to low</option>
                  </select>
                </label>
              </div>
            </div>

            <div className={`product-grid shop-grid ${view === "list" ? "list-view" : ""}`}>
              {displayedProducts.map((product) => (
                <ProductCard key={product.id} product={product} variant="shop" />
              ))}
            </div>
            {!loading && !filteredProducts.length && (
              <p className="shop-empty">No fragrances match these filters.</p>
            )}
          </div>
        </div>
      </section>

      <section className="benefits-strip shop-benefits" aria-label="Shopping benefits">
        <div className="container benefits-grid">
          {shopBenefits.map(({ title, text, icon: Icon }) => (
            <div className="benefit-item" key={title}>
              <span className="benefit-icon">
                <Icon size={24} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
