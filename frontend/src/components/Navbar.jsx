import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../utils/auth.jsx";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-bold tracking-tight text-white">
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <circle cx="14" cy="14" r="7" fill="none" stroke="#22d3ee" strokeWidth="2.5" />
        <path d="M19 19l6 6" stroke="#3dff9a" strokeWidth="3" strokeLinecap="round" />
      </svg>
      Breach<span className="text-neon-cyan">Lens</span>
    </Link>
  );
}

export default function Navbar() {
  const { isLoggedIn, isAdmin, user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const links = [
    { to: "/analyzer", label: "Analyzer" },
    { to: "/generator", label: "Generator" },
    { to: "/about", label: "About the Model" },
    ...(isLoggedIn ? [{ to: "/history", label: "History" }] : []),
    ...(isAdmin ? [{ to: "/audit", label: "Company Audit" }] : []),
  ];

  const linkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? "bg-ink-800 text-neon-cyan" : "text-slate-300 hover:text-white"
    }`;

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-ink-700/80 bg-ink-950/85 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Logo />

        {/* Desktop links */}
        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </div>
        <div className="hidden items-center gap-2 md:flex">
          {isLoggedIn ? (
            <>
              <span className="max-w-[180px] truncate text-xs text-slate-500">{user.email}</span>
              <button onClick={handleLogout} className="btn-ghost py-1.5 text-sm">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost py-1.5 text-sm">
                Log in
              </Link>
              <Link to="/register" className="btn-primary py-1.5 text-sm">
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="rounded-lg border border-ink-600 p-2 text-slate-300 md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
            {open ? <path d="M6 6l12 12M6 18L18 6" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </nav>

      {open && (
        <div className="animate-rise flex flex-col gap-1 border-t border-ink-700 px-4 py-3 md:hidden">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass} onClick={() => setOpen(false)}>
              {l.label}
            </NavLink>
          ))}
          {isLoggedIn ? (
            <button onClick={handleLogout} className="btn-ghost mt-2">
              Log out
            </button>
          ) : (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link to="/login" className="btn-ghost" onClick={() => setOpen(false)}>
                Log in
              </Link>
              <Link to="/register" className="btn-primary" onClick={() => setOpen(false)}>
                Sign up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
