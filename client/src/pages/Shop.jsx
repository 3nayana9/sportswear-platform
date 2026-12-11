import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchProducts, fetchFilters } from "../api/productApi";
import { useDebounce } from "../hooks/useDebounce";
import ProductCard from "../components/common/ProductCard";
import Pagination from "../components/common/Pagination";

const QUERY_KEYS = ["q", "category", "brand", "sport", "minPrice", "maxPrice", "sort", "page", "special"];

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [data, setData] = useState({ products: [], page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ brands: [], categories: [], sports: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Text boxes keep their own state, then write to the address when ready
  const q = searchParams.get("q") || "";
  const [searchText, setSearchText] = useState(q);
  const debouncedSearch = useDebounce(searchText);
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");

  // Change one or more filters. Any change except paging goes back to page 1.
  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value === "" || value == null) next.delete(key);
      else next.set(key, value);
    }
    if (!("page" in changes)) next.delete("page");
    setSearchParams(next);
  };

  const clearAll = () => {
    setSearchText("");
    setMinPrice("");
    setMaxPrice("");
    setSearchParams({});
  };

  // When the user pauses typing, put the search text into the address
  useEffect(() => {
    if (debouncedSearch !== q) updateParams({ q: debouncedSearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // Load the filter choices once
  useEffect(() => {
    fetchFilters().then(setFilters).catch(() => {});
  }, []);

  // Load products whenever the address changes
  useEffect(() => {
    let ignore = false; // ignore slow, outdated replies
    const params = {};
    for (const key of QUERY_KEYS) {
      const value = searchParams.get(key);
      if (value) params[key] = value;
    }

    setLoading(true);
    setError("");
    fetchProducts(params)
      .then((result) => { if (!ignore) setData(result); })
      .catch(() => { if (!ignore) setError("Could not load products. Please try again."); })
      .finally(() => { if (!ignore) setLoading(false); });

    return () => { ignore = true; };
  }, [searchParams]);

  const special = searchParams.get("special") === "true";

  return (
    <div>
      <h1>{special ? "Special Collection" : "Shop"}</h1>

      <div className="filters">
        <input
          placeholder="Search products..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />

        <select value={searchParams.get("category") || ""} onChange={(e) => updateParams({ category: e.target.value })}>
          <option value="">All categories</option>
          {filters.categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <select value={searchParams.get("brand") || ""} onChange={(e) => updateParams({ brand: e.target.value })}>
          <option value="">All brands</option>
          {filters.brands.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>

        <select value={searchParams.get("sport") || ""} onChange={(e) => updateParams({ sport: e.target.value })}>
          <option value="">All sports</option>
          {filters.sports.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        <select value={searchParams.get("sort") || ""} onChange={(e) => updateParams({ sort: e.target.value })}>
          <option value="">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>

        <input type="number" min="0" placeholder="Min price" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
        <input type="number" min="0" placeholder="Max price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
        <button onClick={() => updateParams({ minPrice, maxPrice })}>Apply price</button>
        <button onClick={clearAll}>Clear all</button>
      </div>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p>Loading...</p>
      ) : data.products.length === 0 ? (
        <p>No products match your filters.</p>
      ) : (
        <>
          <p className="muted">{data.total} products</p>
          <div className="grid">
            {data.products.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </>
      )}

      <Pagination page={data.page} pages={data.pages} onChange={(page) => updateParams({ page })} />
    </div>
  );
}