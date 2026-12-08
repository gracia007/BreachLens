import { Link } from "react-router-dom";

const FEATURES = [
  { icon: "📊", title: "Live strength analysis", text: "zxcvbn score, entropy in bits and a clear list of weaknesses as you type." },
  { icon: "⚔", title: "Attack simulator", text: "Watch how long your password survives dictionary, hybrid, brute-force and stuffing attacks." },
  { icon: "🔒", title: "Private breach check", text: "k-anonymity lookup against 900M+ leaked passwords. Your password never leaves the browser." },
  { icon: "🎯", title: "Personal info leaks", text: "Spot names, pets and birth years hidden in your password - even in leetspeak." },
  { icon: "🤖", title: "AI passphrases", text: "Memorable passphrases from an LLM (or offline generator), each verified as very strong." },
  { icon: "📋", title: "NIST grader", text: "Pass/fail checklist against the NIST SP 800-63B password guidelines." },
  { icon: "🏢", title: "Company audit", text: "Admins audit employee password hashes for common and breached passwords - no plaintext." },
  { icon: "🧠", title: "Our own ML model", text: "A TF-IDF + Logistic Regression classifier with transparent metrics." },
];

export default function Landing() {
  return (
    <div className="mx-auto max-w-6xl px-4">
      {/* Hero */}
      <section className="flex flex-col items-center py-16 text-center sm:py-24">
        <span className="mb-5 rounded-full border border-neon-green/30 bg-neon-green/5 px-3 py-1 font-mono text-xs text-neon-green">
          &gt; think like an attacker_
        </span>
        <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-6xl">
          See how hackers would crack{" "}
          <span className="bg-gradient-to-r from-neon-cyan to-neon-green bg-clip-text text-transparent">your password</span>
        </h1>
        <p className="mt-5 max-w-2xl text-base text-slate-400 sm:text-lg">
          Weak, reused and breached passwords cause most account takeovers. BreachLens simulates real attacks, checks
          breaches privately, and helps teams audit password hygiene - without ever storing a password.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link to="/analyzer" className="btn-primary px-6 py-3 text-base">
            Analyze a password →
          </Link>
          <Link to="/generator" className="btn-ghost px-6 py-3 text-base">
            Generate a passphrase
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="grid gap-4 pb-16 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <div key={f.title} className="card transition hover:-translate-y-0.5 hover:border-neon-cyan/50 hover:shadow-glow">
            <div className="mb-3 text-2xl">{f.icon}</div>
            <h3 className="mb-1 font-semibold text-white">{f.title}</h3>
            <p className="text-sm text-slate-400">{f.text}</p>
          </div>
        ))}
      </section>

      {/* Privacy promise */}
      <section className="card mb-16 grid gap-6 md:grid-cols-3">
        {[
          ["Never stored", "Passwords are analysed in memory and discarded. History keeps only scores and weakness types."],
          ["Never logged", "A redaction filter scrubs password fields from every log line."],
          ["Never sent to HIBP", "Only the first 5 characters of a SHA-1 hash leave your browser."],
        ].map(([title, text]) => (
          <div key={title}>
            <p className="font-mono text-sm text-neon-green">✓ {title}</p>
            <p className="mt-1 text-sm text-slate-400">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
