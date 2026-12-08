/** Top-level layout and routes (which URL shows which page). */
import { Link, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Patrol from "./components/Patrol.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Starfield from "./components/Starfield.jsx";
import { EmptyState } from "./components/ui.jsx";
import About from "./pages/About.jsx";
import Analyzer from "./pages/Analyzer.jsx";
import Audit from "./pages/Audit.jsx";
import AuthForm from "./pages/AuthForm.jsx";
import Generator from "./pages/Generator.jsx";
import History from "./pages/History.jsx";
import Landing from "./pages/Landing.jsx";

export default function App() {
  const location = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <Starfield />
      {/* a faint scan line sweeping down the screen, like an old CRT monitor */}
      <div className="scanline" aria-hidden="true" />
      <Navbar />
      {/* key = path, so every page change replays the "page-enter" animation */}
      <main key={location.pathname} className="page-enter flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/analyzer" element={<Analyzer />} />
          <Route path="/generator" element={<Generator />} />
          <Route path="/about" element={<About />} />
          <Route path="/login" element={<AuthForm mode="login" />} />
          <Route path="/register" element={<AuthForm mode="register" />} />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <History />
              </ProtectedRoute>
            }
          />
          <Route
            path="/audit"
            element={
              <ProtectedRoute adminOnly>
                <Audit />
              </ProtectedRoute>
            }
          />
          <Route
            path="*"
            element={
              <div className="page">
                <EmptyState title="Page not found.">
                  <Link to="/" className="link">
                    Go home
                  </Link>
                </EmptyState>
              </div>
            }
          />
        </Routes>
      </main>
      <footer className="mx-auto w-full max-w-5xl px-5 pb-6 pt-10 text-xs text-faint">
        <Patrol />
      </footer>
    </div>
  );
}
