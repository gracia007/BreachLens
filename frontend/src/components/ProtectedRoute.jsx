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
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState icon="⛔" title="Admins only">
          The Company Audit is restricted to administrator accounts (role-based access control).
        </EmptyState>
      </div>
    );
  }
  return children;
}
