import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useCart } from "../../hooks/useCart";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { count } = useCart();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="navbar">
      <Link to="/">Home</Link>
      <Link to="/shop">Shop</Link>
      <Link to="/shop?special=true">Special Collection</Link>
      <Link to="/cart">Cart ({count})</Link>
      <span style={{ flex: 1 }} />
      {user ? (
        <>
          {user.role === "admin" && <Link to="/admin">Admin</Link>}
          <Link to="/profile">{user.name}</Link>
          <Link to="/orders">My orders</Link>
          <button onClick={handleLogout}>Logout</button>
        </>
      ) : (
        <>
          <Link to="/login">Login</Link>
          <Link to="/signup">Sign up</Link>
        </>
      )}
    </nav>
  );
}