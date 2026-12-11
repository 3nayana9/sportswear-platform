import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchProduct } from "../api/productApi";
import PriceTag from "../components/common/PriceTag";

export default function ProductDetails() {
  const { id } = useParams(); // the id from the address /products/:id
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSize, setSelectedSize] = useState("");

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    setSelectedSize("");

    fetchProduct(id)
      .then((p) => { if (!ignore) setProduct(p); })
      .catch((err) => {
        if (ignore) return;
        const status = err.response?.status;
        setError(status === 404 || status === 400 ? "Product not found" : "Could not load this product");
      })
      .finally(() => { if (!ignore) setLoading(false); });

    return () => { ignore = true; };
  }, [id]);

  if (loading) return <p>Loading...</p>;
  if (error) {
    return (
      <div>
        <p className="error">{error}</p>
        <Link to="/shop">Back to shop</Link>
      </div>
    );
  }

  const canTryOn = ["jersey", "footwear"].includes(product.category);
  const chosen = product.sizes.find((s) => s.label === selectedSize);

  return (
    <div className="details">
      <img src={product.images?.[0]} alt={product.name} />

      <div>
        <Link to="/shop">← Back to shop</Link>
        <small className="muted" style={{ display: "block", marginTop: "1rem" }}>
          {product.brand} · {product.category}
        </small>
        <h1>{product.name}</h1>
        <p style={{ fontSize: "1.4rem" }}><PriceTag product={product} /></p>
        <p>{product.description}</p>

        <h3>Select size</h3>
        <div className="sizes">
          {product.sizes.map((s) => (
            <button
              key={s.label}
              disabled={s.stock === 0}
              className={s.label === selectedSize ? "size selected" : "size"}
              onClick={() => setSelectedSize(s.label)}
            >
              {s.label}
            </button>
          ))}
        </div>
        {chosen && chosen.stock <= 5 && <p className="error">Only {chosen.stock} left!</p>}

        <div className="actions">
          <button disabled title="Cart is built in the next phase">Add to cart (coming soon)</button>
          <button disabled title="Size advisor is built in a later phase">Find my size (coming soon)</button>
          {canTryOn && (
            <button disabled title="AR try-on is built in a later phase">Try it on (coming soon)</button>
          )}
        </div>
      </div>
    </div>
  );
}