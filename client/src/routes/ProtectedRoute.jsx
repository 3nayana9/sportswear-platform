import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

// Pages inside this guard need a logged-in user
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p>Loading...</p>; // wait until we know who is logged in
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return <Outlet />;
}