import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchMyOrders } from "../api/orderApi";
import { formatPrice } from "../utils/formatPrice";

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchMyOrders()
      .then(setOrders)
      .catch(() => setError("Could not load your orders"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>My orders</h1>
      {error && <p className="error">{error}</p>}
      {orders.length === 0 && !error && (
        <p>You have no orders yet. <Link to="/shop">Start shopping</Link></p>
      )}
      {orders.map((o) => (
        <Link key={o._id} to={`/orders/${o._id}`} className="order-row">
          <span>#{o._id.slice(-6).toUpperCase()}</span>
          <span>{new Date(o.createdAt).toLocaleDateString()}</span>
          <span>{o.items.length} item(s)</span>
          <span>{formatPrice(o.totalAmount)}</span>
          <span className="muted">{o.status.replace("_", " ")}</span>
        </Link>
      ))}
    </div>
  );
}