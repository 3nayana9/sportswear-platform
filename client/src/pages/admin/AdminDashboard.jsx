import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchStats } from "../../api/adminApi";
import { formatPrice } from "../../utils/formatPrice";
import AdminNav from "../../components/admin/AdminNav";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchStats()
      .then(setStats)
      .catch(() => setError("Could not load the dashboard"));
  }, []);

  if (error) return <div><AdminNav /><p className="error">{error}</p></div>;
  if (!stats) return <div><AdminNav /><p>Loading...</p></div>;

  const maxRevenue = Math.max(...stats.salesLast7Days.map((d) => d.revenue), 1);

  return (
    <div>
      <AdminNav />
      <h1>Dashboard</h1>

      <div className="stat-grid">
        <div className="stat"><small>Revenue</small><strong>{formatPrice(stats.revenue)}</strong></div>
        <div className="stat"><small>Paid orders</small><strong>{stats.paidOrders}</strong></div>
        <div className="stat"><small>All orders</small><strong>{stats.orderCount}</strong></div>
        <div className="stat"><small>Products</small><strong>{stats.productCount}</strong></div>
        <div className="stat"><small>Awaiting payment</small><strong>{stats.statusCounts.pending_payment || 0}</strong></div>
        <div className="stat"><small>To ship</small><strong>{stats.statusCounts.paid || 0}</strong></div>
      </div>

      <h2>Sales, last 7 days</h2>
      <div className="bars">
        {stats.salesLast7Days.map((d) => (
          <div key={d.date} className="bar-col" title={`${d.orders} orders, ${formatPrice(d.revenue)}`}>
            <span className="bar-value">{d.revenue ? formatPrice(d.revenue) : ""}</span>
            <div className="bar" style={{ height: `${(d.revenue / maxRevenue) * 100}%` }} />
            <small>{d.date.slice(5)}</small>
          </div>
        ))}
      </div>

      <h2>Low stock</h2>
      {stats.lowStock.length === 0 ? (
        <p className="muted">Nothing is running low.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Product</th><th>Size</th><th>Left</th><th></th></tr></thead>
            <tbody>
              {stats.lowStock.map((l) => (
                <tr key={`${l.productId}-${l.size}`}>
                  <td>{l.name}</td>
                  <td>{l.size}</td>
                  <td className={l.stock === 0 ? "error" : ""}>{l.stock}</td>
                  <td><Link to={`/admin/products/${l.productId}/edit`}>Restock</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Recent orders</h2>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            {stats.recentOrders.length === 0 && <tr><td colSpan={4}>No orders yet.</td></tr>}
            {stats.recentOrders.map((o) => (
              <tr key={o._id}>
                <td>#{o._id.slice(-6).toUpperCase()}</td>
                <td>{o.user?.name || "Deleted user"}</td>
                <td>{formatPrice(o.totalAmount)}</td>
                <td>{o.status.replace("_", " ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}