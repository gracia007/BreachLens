/** Login and Register pages share this form. */
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import { ErrorText } from "../components/ui.jsx";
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
    <div className="mx-auto w-full max-w-sm px-5 pb-24 pt-16 sm:pt-28">
      <h1 className="font-serif text-4xl">{isRegister ? "Create an account" : "Welcome back"}</h1>

      <form onSubmit={submit} className="mt-10 space-y-6">
        <input
          type="email"
          aria-label="Email"
          placeholder="Email"
          className="field"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <div>
          <input
            type="password"
            aria-label="Password"
            placeholder="Password"
            className="field"
            required
            minLength={isRegister ? 8 : 1}
            maxLength={128}
            autoComplete={isRegister ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {isRegister && <p className="mt-2 text-xs text-faint">8+ characters, not easy to guess.</p>}
        </div>
        <ErrorText message={error} />
        <button className="btn-primary w-full" disabled={loading}>
          {loading ? "One moment" : isRegister ? "Sign up" : "Log in"}
        </button>
      </form>

      <p className="mt-8 text-sm text-faint">
        {isRegister ? "Have an account? " : "New here? "}
        <Link to={isRegister ? "/login" : "/register"} className="link">
          {isRegister ? "Log in" : "Create one"}
        </Link>
      </p>
    </div>
  );
}
