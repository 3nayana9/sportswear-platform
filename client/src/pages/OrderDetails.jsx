import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { fetchOrder, payOrder, cancelOrder } from "../api/orderApi";
import { formatPrice } from "../utils/formatPrice";

export default function OrderDetails() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let ignore = false;
    fetchOrder(id)
      .then((o) => { if (!ignore) setOrder(o); })
      .catch(() => { if (!ignore) setError("Order not found"); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [id]);

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      setOrder(await action(id));
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p>Loading...</p>;
  if (!order) return <div><p className="error">{error}</p><Link to="/orders">My orders</Link></div>;

  return (
    <div>
      {location.state?.justPaid && order.status === "paid" && (
        <p className="success"><strong>Thank you! Your order is confirmed.</strong></p>
      )}
      {location.state?.paymentFailed && order.status === "pending_payment" && (
        <p className="error">Your order was created but payment did not complete. You can try again below.</p>
      )}
      {error && <p className="error">{error}</p>}

      <h1>Order #{order._id.slice(-6).toUpperCase()}</h1>
      <p>
        Status: <strong>{order.status.replace("_", " ")}</strong> ·{" "}
        {new Date(order.createdAt).toLocaleString()}
      </p>

      {order.items.map((item) => (
        <div key={`${item.product}-${item.size}`} className="summary-line">
          <span>{item.name} ({item.size}) × {item.quantity} at {formatPrice(item.unitPrice)}</span>
          <span>{formatPrice(item.unitPrice * item.quantity)}</span>
        </div>
      ))}
      <hr />
      <p><strong>Total: {formatPrice(order.totalAmount)}</strong></p>

      <h3>Ship to</h3>
      <p>
        {order.shippingAddress.fullName}, {order.shippingAddress.line1}
        {order.shippingAddress.line2 && `, ${order.shippingAddress.line2}`}<br />
        {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}<br />
        Phone: {order.shippingAddress.phone}
      </p>

      {order.status === "pending_payment" && (
        <div className="actions">
          <button disabled={busy} onClick={() => run(payOrder)}>Pay now (demo)</button>
          <button disabled={busy} onClick={() => run(cancelOrder)}>Cancel order</button>
        </div>
      )}

      <p><Link to="/orders">← My orders</Link></p>
    </div>
  );
}