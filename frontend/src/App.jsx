/** Top-level layout and routes (which URL shows which page). */
import { Link, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { EmptyState } from "./components/ui.jsx";
import About from "./pages/About.jsx";
import Analyzer from "./pages/Analyzer.jsx";
import Audit from "./pages/Audit.jsx";
import AuthForm from "./pages/AuthForm.jsx";
import Generator from "./pages/Generator.jsx";
import History from "./pages/History.jsx";
import Landing from "./pages/Landing.jsx";

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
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
              <div className="mx-auto max-w-xl px-4 py-16">
                <EmptyState icon="404" title="Page not found">
                  <Link to="/" className="text-neon-cyan hover:underline">
                    Back to home
                  </Link>
                </EmptyState>
              </div>
            }
          />
        </Routes>
      </main>
      <footer className="border-t border-ink-700/70 py-6 text-center text-xs text-slate-500">
        BreachLens · Built for learning. Passwords are never stored or logged.
      </footer>
    </div>
  );
}
