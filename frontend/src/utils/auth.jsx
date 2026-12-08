/**
 * Authentication state shared across the whole app (React Context).
 *
 * The JWT is kept in localStorage so a page refresh doesn't log you out.
 * Trade-off (good interview topic): localStorage can be read by JavaScript,
 * so an XSS bug could steal the token. An HttpOnly cookie avoids that but
 * needs CSRF protection. We mitigate with React's automatic escaping, a
 * strict CSP, and short token expiry (60 min).
 */
import { createContext, useContext, useState } from "react";

const STORAGE_KEY = "breachlens_auth";

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    // The JWT payload is base64-encoded JSON; read "exp" to drop expired tokens
    const payload = JSON.parse(atob(data.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (payload.exp * 1000 < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

/** Used by the API client (outside React components). */
export function getToken() {
  return readStored()?.token || null;
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStored);

  const login = (token, role, email) => {
    const data = { token, role, email };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* private mode: stay logged in for this tab only */
    }
    setAuth(data);
  };

  const logout = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setAuth(null);
  };

  return (
    <AuthContext.Provider
      value={{ user: auth, isLoggedIn: !!auth, isAdmin: auth?.role === "admin", login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
