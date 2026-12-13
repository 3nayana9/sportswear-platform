import { Fragment, useEffect, useState } from "react";
import { fetchAdminOrders, updateOrderStatus } from "../../api/adminApi";
import { formatPrice } from "../../utils/formatPrice";
import Pagination from "../../components/common/Pagination";
import AdminNav from "../../components/admin/AdminNav";

// The buttons shown for each status (the server enforces the same rules)
const NEXT = {
  pending_payment: [{ to: "cancelled", label: "Cancel order" }],
  paid: [{ to: "shipped", label: "Mark shipped" }, { to: "cancelled", label: "Cancel order" }],
  shipped: [{ to: "delivered", label: "Mark delivered" }],
  delivered: [],
  cancelled: [],
};

export default function AdminOrders() {
  const [data, setData] = useState({ orders: [], page: 1, pages: 1, total: 0 });
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    const params = { page, limit: 10 };
    if (status) params.status = status;
    fetchAdminOrders(params)
      .then((res) => { if (!ignore) { setData(res); setError(""); } })
      .catch(() => { if (!ignore) setError("Could not load orders"); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [status, page]);

  const change = async (order, to) => {
    if (to === "cancelled" && !window.confirm("Cancel this order? Its stock will be returned.")) return;
    setError("");
    setMessage("");
    try {
      const updated = await updateOrderStatus(order._id, to);
      setData((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o._id === updated._id ? updated : o)),
      }));
      setMessage(`Order #${updated._id.slice(-6).toUpperCase()} is now ${to}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update the order");
    }
  };

  return (
    <div>
      <AdminNav />
      <h1>Orders</h1>
      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
        <option value="">All statuses</option>
        <option value="pending_payment">Awaiting payment</option>
        <option value="paid">Paid</option>
        <option value="shipped">Shipped</option>
        <option value="delivered">Delivered</option>
        <option value="cancelled">Cancelled</option>
      </select>
      <span className="muted"> {data.total} orders</span>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {data.orders.length === 0 && <tr><td colSpan={6}>No orders found.</td></tr>}
              {data.orders.map((o) => (
                <Fragment key={o._id}>
                  <tr>
                    <td>
                      <button className="link" onClick={() => setOpenId(openId === o._id ? null : o._id)}>
                        #{o._id.slice(-6).toUpperCase()}
                      </button>
                    </td>
                    <td>{o.user?.name || "Deleted user"}<br /><small className="muted">{o.user?.email}</small></td>
                    <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                    <td>{formatPrice(o.totalAmount)}</td>
                    <td>{o.status.replace("_", " ")}</td>
                    <td>
                      {NEXT[o.status].map((n) => (
                        <button key={n.to} onClick={() => change(o, n.to)} style={{ marginRight: "0.5rem" }}>
                          {n.label}
                        </button>
                      ))}
                    </td>
                  </tr>
                  {openId === o._id && (
                    <tr>
                      <td colSpan={6} className="details-row">
                        {o.items.map((i) => (
                          <div key={`${i.product}-${i.size}`}>
                            {i.name} ({i.size}) × {i.quantity} at {formatPrice(i.unitPrice)}
                          </div>
                        ))}
                        <div style={{ marginTop: "0.5rem" }}>
                          <strong>Ship to:</strong> {o.shippingAddress.fullName}, {o.shippingAddress.line1}
                          {o.shippingAddress.line2 && `, ${o.shippingAddress.line2}`}, {o.shippingAddress.city},{" "}
                          {o.shippingAddress.state} {o.shippingAddress.pincode} · {o.shippingAddress.phone}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={data.page} pages={data.pages} onChange={setPage} />
    </div>
  );
}