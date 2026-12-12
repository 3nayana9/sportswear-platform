import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../hooks/useCart";
import { useCartLines } from "../hooks/useCartLines";
import { createOrder, payOrder } from "../api/orderApi";
import { formatPrice } from "../utils/formatPrice";

const EMPTY_ADDRESS = {
  fullName: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "",
};

export default function Checkout() {
  const { items, clearCart } = useCart();
  const { lines, total, hasProblem, loading } = useCartLines(items);
  const navigate = useNavigate();

  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setAddress({ ...address, [e.target.name]: e.target.value });

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (submitting) return; // stops double clicks
    setError("");
    setSubmitting(true);

    let order;
    try {
      // Step 1: create the order (the server reserves stock and fixes the price)
      order = await createOrder({
        items: items.map((i) => ({ productId: i.productId, size: i.size, quantity: i.quantity })),
        shippingAddress: address,
      });
    } catch (err) {
      setError(err.response?.data?.message || "Could not place your order. Please try again.");
      setSubmitting(false);
      return;
    }

    try {
      // Step 2: DEMO payment (a real gateway would replace this step)
      await payOrder(order._id);
      clearCart();
      navigate(`/orders/${order._id}`, { replace: true, state: { justPaid: true } });
    } catch {
      // The order exists but is unpaid: send the user where they can pay or cancel
      clearCart();
      navigate(`/orders/${order._id}`, { replace: true, state: { paymentFailed: true } });
    }
  };

  if (items.length === 0) {
    return (
      <div>
        <p>Your cart is empty.</p>
        <Link to="/shop">Continue shopping</Link>
      </div>
    );
  }
  if (loading) return <p>Loading...</p>;
  if (hasProblem) {
    return (
      <div>
        <p className="error">Some items in your cart are unavailable.</p>
        <Link to="/cart">Back to cart</Link>
      </div>
    );
  }

  return (
    <div className="checkout">
      <form onSubmit={handlePlaceOrder}>
        <h1>Checkout</h1>
        {error && <p className="error">{error}</p>}

        <h3>Shipping address</h3>
        <label>Full name</label>
        <input name="fullName" value={address.fullName} onChange={handleChange} required />
        <label>Mobile number</label>
        <input name="phone" value={address.phone} onChange={handleChange} required maxLength={10} inputMode="numeric" />
        <label>Address line 1</label>
        <input name="line1" value={address.line1} onChange={handleChange} required />
        <label>Address line 2 (optional)</label>
        <input name="line2" value={address.line2} onChange={handleChange} />
        <label>City</label>
        <input name="city" value={address.city} onChange={handleChange} required />
        <label>State</label>
        <input name="state" value={address.state} onChange={handleChange} required />
        <label>Pincode</label>
        <input name="pincode" value={address.pincode} onChange={handleChange} required maxLength={6} inputMode="numeric" />

        <p className="muted">
          Demo mode: clicking the button below simulates a successful payment. No real money is used.
        </p>
        <button type="submit" disabled={submitting}>
          {submitting ? "Placing order..." : `Pay ${formatPrice(total)} (demo)`}
        </button>
      </form>

      <aside>
        <h3>Order summary</h3>
        {lines.map((l) => (
          <div key={`${l.productId}-${l.size}`} className="summary-line">
            <span>{l.product.name} ({l.size}) × {l.quantity}</span>
            <span>{formatPrice(l.lineTotal)}</span>
          </div>
        ))}
        <hr />
        <div className="summary-line"><strong>Total</strong><strong>{formatPrice(total)}</strong></div>
      </aside>
    </div>
  );
}