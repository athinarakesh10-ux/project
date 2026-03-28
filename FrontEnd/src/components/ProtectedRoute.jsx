import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

const ProtectedRoute = ({ children, requiredRole }) => {
  const { user, loading } = useAuth();

  const normalizedRole = user?.role === "student" ? "user" : user?.role;

  const hasRequiredRole = (() => {
    if (!requiredRole) return true;
    if (requiredRole === "student") {
      return normalizedRole === "user";
    }
    return normalizedRole === requiredRole;
  })();

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          fontSize: "18px",
        }}
      >
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (!hasRequiredRole) {
    return (
      <Navigate
        to={
          normalizedRole === "admin" ? "/admin-dashboard" : "/student-dashboard"
        }
        replace
      />
    );
  }

  return children;
};

export default ProtectedRoute;
