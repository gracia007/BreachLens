/** Login and Register pages share this form. */
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import { ErrorBox } from "../components/ui.jsx";
import { useAuth } from "../utils/auth.jsx";

export default function AuthForm({ mode }) {
  const isRegister = mode === "register";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = isRegister ? await api.register(email, password) : await api.login(email, password);
      login(data.access_token, data.role, email.toLowerCase());
      navigate(location.state?.from || (data.role === "admin" ? "/audit" : "/analyzer"));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <form onSubmit={submit} className="card space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-white">{isRegister ? "Create an account" : "Welcome back"}</h1>
          <p className="muted mt-1">
            {isRegister ? "Track how your password hygiene improves over time." : "Log in to see your history."}
          </p>
        </div>
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input
            id="email"
            type="email"
            className="input"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="acct-password" className="label">
            Password
          </label>
          <input
            id="acct-password"
            type="password"
            className="input"
            required
            minLength={isRegister ? 8 : 1}
            maxLength={128}
            autoComplete={isRegister ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {isRegister && (
            <p className="mt-1 text-xs text-slate-500">
              At least 8 characters and not easily guessable (we check it with zxcvbn). Stored only as a bcrypt hash.
            </p>
          )}
        </div>
        <ErrorBox message={error} />
        <button className="btn-primary w-full" disabled={loading}>
          {loading ? "Please wait..." : isRegister ? "Sign up" : "Log in"}
        </button>
        <p className="text-center text-sm text-slate-400">
          {isRegister ? "Already have an account? " : "New here? "}
          <Link to={isRegister ? "/login" : "/register"} className="text-neon-cyan hover:underline">
            {isRegister ? "Log in" : "Create an account"}
          </Link>
        </p>
      </form>
    </div>
  );
}
