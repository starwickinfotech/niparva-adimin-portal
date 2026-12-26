import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ allowedRoles }) {
  const {
    user,
    loading,
    roles,
  } = useAuth();

  if (loading) {
    return <div className="auth-loading">Checking session...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles) {
    const hasAllowedRole = roles.some((role) =>
      allowedRoles.includes(role.code)
    );

    if (!hasAllowedRole) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return <Outlet />;
}