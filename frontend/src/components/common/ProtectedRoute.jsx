import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import Loading from "./Loading";

export default function ProtectedRoute({ allowedRole, children }) {
  const { session, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return <Loading message="Verifying portal session..." />;
  }

  const roleMatches =
    allowedRole === "officer"
      ? session?.role === "officer" || session?.role === "admin"
      : session?.role === allowedRole;

  if (!session || !roleMatches) {
    const redirectPath =
      allowedRole === "officer" ? "/officer/login" : "/citizen/login";
    return <Navigate to={redirectPath} state={{ from: location.pathname }} replace />;
  }

  return children;
}
