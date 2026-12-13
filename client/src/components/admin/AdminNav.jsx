import { NavLink } from "react-router-dom";

export default function AdminNav() {
  return (
    <nav className="admin-nav">
      <NavLink to="/admin" end>Dashboard</NavLink>
      <NavLink to="/admin/products">Products</NavLink>
      <NavLink to="/admin/orders">Orders</NavLink>
      <NavLink to="/admin/pricing">Pricing</NavLink>
    </nav>
  );
}