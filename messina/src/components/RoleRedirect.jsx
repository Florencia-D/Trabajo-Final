// components/RoleRedirect.jsx
import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export default function RoleRedirect({ children }) {
  const { user } = useContext(AuthContext);

  // Si el usuario es admin, lo sacamos del ecommerce
  if (user?.role === "admin") {
    return <Navigate to="/home-dashboard" replace />;
  }

  return children;
}