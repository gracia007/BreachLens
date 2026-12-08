/**
 * Wraps pages that need login (or the admin role).
 * NOTE: this only hides pages in the UI. The REAL protection is on the
 * backend (require_admin / get_current_user) - never trust the frontend alone.
 */
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../utils/auth.jsx";
import { EmptyState } from "./ui.jsx";

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { isLoggedIn, isAdmin } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (adminOnly && !isAdmin) {
    return (
      <div className="page">
        <EmptyState title="Admins only.">The company audit needs an administrator account.</EmptyState>
      </div>
    );
  }
  return children;
}
