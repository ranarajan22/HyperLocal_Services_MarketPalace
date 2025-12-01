// src/components/ProtectedRoute.js
import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Props:
 * - children: ReactNode
 * - requiredRole: string | string[] (optional) - e.g. "professional" or ["professional","admin"]
 * - fallback: ReactNode (optional) - UI to show when user is authenticated but not authorized
 */
export default function ProtectedRoute({ children, requiredRole, fallback = null }) {
  const { user } = useAuth();

  // not logged in -> redirect to login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // if no specific role required -> allow
  if (!requiredRole) return children;

  // normalize requiredRole to array
  const required = Array.isArray(requiredRole) ? requiredRole : [requiredRole];

  // if user's role matches any required roles -> allow
  if (user.role && required.includes(user.role)) return children;

  // user is logged in but not authorized
  if (fallback) return fallback;

  // default: redirect to home (or you can redirect to a dedicated unauthorized page)
  return <Navigate to="/" replace />;
}
