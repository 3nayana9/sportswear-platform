import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchProducts } from "../api/productApi";
import ProductCard from "../components/common/ProductCard";

export default function Home() {
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    fetchProducts({ limit: 4, sort: "newest" })
      .then((res) => setFeatured(res.products))
      .catch(() => {});
  }, []);

  return (
    <div>
      <section className="hero">
        <h1>Gear up for your game</h1>
        <p>Jerseys, footwear and equipment, with size advice and AR try-on coming soon.</p>
        <Link to="/shop">Shop now</Link>
      </section>

      <h2>Latest arrivals</h2>
      <div className="grid">
        {featured.map((p) => <ProductCard key={p._id} product={p} />)}
      </div>
    </div>
  );
}