import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../hooks/useCart";
import { useCartLines } from "../hooks/useCartLines";
import { formatPrice } from "../utils/formatPrice";

export default function Cart() {
  const { items, updateQuantity, removeItem } = useCart();
  const { lines, total, hasProblem, loading } = useCartLines(items);
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div>
        <h1>Your cart</h1>
        <p>Your cart is empty.</p>
        <Link to="/shop">Continue shopping</Link>
      </div>
    );
  }

  if (loading) return <p>Loading your cart...</p>;

  return (
    <div>
      <h1>Your cart</h1>

      {lines.map((line) => (
        <div key={`${line.productId}-${line.size}`} className="cart-line">
          {line.product ? (
            <>
              <img src={line.product.images?.[0]} alt={line.product.name} />
              <div>
                <Link to={`/products/${line.productId}`}><strong>{line.product.name}</strong></Link>
                <div className="muted">Size {line.size} · {formatPrice(line.product.currentPrice)} each</div>
                {!line.available && (
                  <div className="error">
                    {line.stock === 0 ? "Out of stock" : `Only ${line.stock} left`}. Change the quantity or remove this item.
                  </div>
                )}
              </div>
              <input
                type="number" min="1" max="10"
                value={line.quantity}
                onChange={(e) => updateQuantity(line.productId, line.size, e.target.value)}
              />
              <strong>{formatPrice(line.lineTotal)}</strong>
            </>
          ) : (
            <>
              <div className="error">This product is no longer available.</div>
              <span />
              <span />
            </>
          )}
          <button onClick={() => removeItem(line.productId, line.size)}>Remove</button>
        </div>
      ))}

      <h2>Total: {formatPrice(total)}</h2>
      <button disabled={hasProblem} onClick={() => navigate("/checkout")}>
        Proceed to checkout
      </button>
      {hasProblem && <p className="error">Fix the items marked above to continue.</p>}
    </div>
  );
}