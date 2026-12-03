
import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";

type Role = "CUSTOMER" | "WORKER" | "ADMIN";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRole: Role;
}

const dashboardPaths: Record<Role, string> = {
  CUSTOMER: "/customer/dashboard",
  WORKER: "/worker/dashboard",
  ADMIN: "/admin/dashboard",
};

function ProtectedRoute({
  children,
  allowedRole,
}: ProtectedRouteProps) {
  const token = sessionStorage.getItem("token");

  const role = sessionStorage
    .getItem("role")
    ?.trim()
    .toUpperCase()
    .replace(/^ROLE_/, "");

  // User is not authenticated.
  if (!token || !role) {
    return <Navigate to="/login" replace />;
  }

  // Invalid account role.
  if (
    role !== "CUSTOMER" &&
    role !== "WORKER" &&
    role !== "ADMIN"
  ) {
    return <Navigate to="/login" replace />;
  }

  // User is trying to access another role's dashboard.
  if (role !== allowedRole) {
    return (
      <Navigate to={dashboardPaths[role]} replace />
    );
  }

  // Authorized user.
  return <>{children}</>;
}

export default ProtectedRoute;
