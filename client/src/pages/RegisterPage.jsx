import { useState } from "react";
import { useSiteContent } from "../context/SiteContentContext.jsx";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useScrollReveal } from "../hooks/useScrollReveal.js";

export default function RegisterPage() {
  const { copy } = useSiteContent();
  useScrollReveal(".scroll-3d");
  const { register, login } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password, confirmPassword);
      await login(email.trim(), password);
      navigate("/browse", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page flex flex-col">
      <Navbar showCatalogControls={false} />

      <main className="flex-1 flex items-center justify-center px-5 sm:px-8 py-14">
        <div className="ui-surface border rounded-[24px] max-w-md w-full p-7 sm:p-9 shadow-[0_24px_48px_-28px_rgba(0,0,0,0.45)] scroll-3d">
          <div className="mono-index">Create Account &bull; Zero Ads</div>
          <h1 className="display-font text-3xl sm:text-4xl ui-ink mt-2">
            {copy.registerHeading}
          </h1>
          <p className="text-sm ui-muted mt-2 leading-relaxed">
            Unlock 1-click direct movie and series downloads with no pop-ups or
            redirects.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-[#E11D2E] bg-[#E11D2E]/15 px-4 py-3 text-xs text-[#FF6B76]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="register-name"
                className="block mono-index mb-1.5"
              >
                Full Name
              </label>
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Mercer"
                className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-3 text-sm ui-ink placeholder-[#71717A] focus:outline-none focus:border-[#E11D2E] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="block mono-index mb-1.5"
              >
                Email
              </label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-3 text-sm ui-ink placeholder-[#71717A] focus:outline-none focus:border-[#E11D2E] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="block mono-index mb-1.5"
              >
                Password
              </label>
              <input
                id="register-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-3 text-sm ui-ink placeholder-[#71717A] focus:outline-none focus:border-[#E11D2E] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="register-confirm"
                className="block mono-index mb-1.5"
              >
                Confirm Password
              </label>
              <input
                id="register-confirm"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-3 text-sm ui-ink placeholder-[#71717A] focus:outline-none focus:border-[#E11D2E] transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full pill-cta justify-between mt-2 disabled:opacity-60"
            >
              <span>{submitting ? "Creating account..." : "Create account"}</span>
              <span className="pill-circle" aria-hidden="true">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </svg>
              </span>
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[var(--hairline)] flex items-center justify-between text-xs ui-muted">
            <span>Already have an account?</span>
            <Link
              to="/login"
              className="font-medium ui-ink hover:text-[#E11D2E] transition-colors"
            >
              Sign in &rarr;
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
