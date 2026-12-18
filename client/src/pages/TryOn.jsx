import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchProduct } from "../api/productApi";
import TryOnView from "../components/ar/TryOnView";
import TryOnPhoto from "../components/ar/TryOnPhoto";

export default function TryOn({ mode = "photo" }) {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    fetchProduct(id)
      .then((p) => { if (!ignore) setProduct(p); })
      .catch(() => { if (!ignore) setError("Product not found"); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [id]);

  if (loading) return <p>Loading...</p>;
  if (error) return <div><p className="error">{error}</p><Link to="/shop">Back to shop</Link></div>;

  if (product.category !== "jersey") {
    return (
      <div>
        <p>Try-on is available for jerseys right now.</p>
        <Link to={`/products/${product._id}`}>Back to the product</Link>
      </div>
    );
  }

    return mode === "live" ? <TryOnView product={product} /> : <TryOnPhoto product={product} />;
}