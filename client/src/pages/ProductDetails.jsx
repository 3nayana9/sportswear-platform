import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { fetchProduct } from "../api/productApi";
import PriceTag from "../components/common/PriceTag";
import { useCart } from "../hooks/useCart";
import { recordEvent } from "../api/eventApi"
import SizeAdvisor from "../components/size/SizeAdvisor";

export default function ProductDetails() {
  const { id } = useParams(); // the id from the address /products/:id
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [addedMessage, setAddedMessage] = useState("");
  const [sizeError, setSizeError] = useState("");
  const { addItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    setSelectedSize("");
    setAddedMessage("");
    setSizeError("");

    fetchProduct(id)
            .then((p) => {
        if (ignore) return;
        setProduct(p);
        recordEvent(p._id, "view");
      })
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

  
  const chosen = product.sizes.find((s) => s.label === selectedSize);

  // Defined out here, where the buttons below can reach it
  const handleAddToCart = () => {
    if (!selectedSize) {
      setSizeError("Please choose a size first");
      return;
    }
    setSizeError("");
    addItem(product._id, selectedSize, 1);
    recordEvent(product._id, "cart");
    setAddedMessage("Added to cart");
  };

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
              onClick={() => { setSelectedSize(s.label); setSizeError(""); setAddedMessage(""); }}
            >
              {s.label}
            </button>
          ))}
        </div>
        {chosen && chosen.stock <= 5 && <p className="error">Only {chosen.stock} left!</p>}

                {(product.category === "jersey" || product.category === "footwear") && (
          <SizeAdvisor
            product={product}
            onApply={(label) => { setSelectedSize(label); setSizeError(""); setAddedMessage(""); }}
          />
        )}

        <div className="actions">
          <button onClick={handleAddToCart} disabled={product.totalStock === 0}>
            {product.totalStock === 0 ? "Out of stock" : "Add to cart"}
          </button>
          {sizeError && <p className="error">{sizeError}</p>}
          {addedMessage && (
            <p className="success">
              {addedMessage}.{" "}
              <a href="/cart" onClick={(e) => { e.preventDefault(); navigate("/cart"); }}>View cart</a>
            </p>
          )}
          {product.category === "jersey" && (
            <Link to={`/try-on/${product._id}`}><button style={{ width: "100%" }}>Try it on</button></Link>
          )}
          {product.category === "footwear" && (
            <button disabled title="Shoe try-on is coming later">Try it on (coming soon)</button>
          )}
        </div>
      </div>
    </div>
  );
}