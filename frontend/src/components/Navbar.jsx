import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../utils/auth.jsx";
import PixelSprite, { LOGO, PixelText } from "./PixelArt.jsx";

export default function Navbar() {
  const { isLoggedIn, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const links = [
    { to: "/analyzer", label: "Analyze" },
    { to: "/generator", label: "Generate" },
    { to: "/about", label: "Model" },
    ...(isLoggedIn ? [{ to: "/history", label: "History" }] : []),
    ...(isAdmin ? [{ to: "/audit", label: "Audit" }] : []),
  ];

  const linkClass = ({ isActive }) =>
    `font-pixel text-xs uppercase tracking-wider transition ${isActive ? "glow" : "text-faint hover:text-fg"}`;

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/");
  };

  const authLink = isLoggedIn ? (
    <button onClick={handleLogout} className="font-pixel text-xs uppercase tracking-wider text-faint transition hover:text-fg">
      Log out
    </button>
  ) : (
    <NavLink to="/login" className={linkClass} onClick={() => setOpen(false)}>
      Log in
    </NavLink>
  );

  return (
    <header className="sticky top-0 z-40 bg-bg/80 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <Link to="/" aria-label="BreachLens home" className="flex items-center gap-2.5 font-pixel text-sm uppercase text-fg" onClick={() => setOpen(false)}>
          <PixelSprite rows={LOGO} scale={2.5} className="scan" />
          <PixelText text="BREACHLENS" accentFrom={6} className="h-3.5 w-auto" title="BreachLens" />
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
          <span className="h-4 w-px bg-line" />
          {authLink}
        </div>

        <button
          className="text-sm text-muted md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          {open ? "Close" : "Menu"}
        </button>
      </nav>

      {open && (
        <div className="fade-in flex flex-col gap-4 px-5 pb-6 md:hidden">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass} onClick={() => setOpen(false)}>
              {l.label}
            </NavLink>
          ))}
          {authLink}
        </div>
      )}
    </header>
  );
}
