import { Link, useNavigate } from "react-router-dom";
import { useId } from "react";
import { useTheme } from "../context/ThemeContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export function BingeLoopLogo({ to = "/browse" }) {
  const gradientId = `loopGrad-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <Link
      to={to}
      className="inline-flex items-center select-none ui-ink font-semibold text-xl sm:text-2xl tracking-[-0.03em]"
      aria-label="BingeLoop Home"
    >
      <span>BingeL</span>
      <svg
        className="w-8 h-4 mx-[1px] inline-block"
        viewBox="0 0 64 30"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="2"
            y1="15"
            x2="62"
            y2="15"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#E11D2E" />
            <stop offset="55%" stopColor="#FF3B47" />
            <stop offset="100%" stopColor="#B81220" />
          </linearGradient>
        </defs>
        <path
          d="M17 6C10.9249 6 6 10.0294 6 15C6 19.9706 10.9249 24 17 24C24.5 24 39.5 6 47 6C53.0751 6 58 10.0294 58 15C58 19.9706 53.0751 24 47 24C39.5 24 24.5 6 17 6Z"
          stroke={`url(#${gradientId})`}
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <polygon points="30,11 36.5,15 30,19" fill="currentColor" />
      </svg>
      <span>p</span>
    </Link>
  );
}

export default function Navbar({
  searchValue = "",
  onSearchChange,
  onNavFilter,
  onWatchNow,
  showCatalogControls = true,
  showBrowseLink = false,
}) {
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/browse");
  };

  return (
    <header className="fixed-navbar">
      <div className="w-full h-full px-6 sm:px-10 lg:px-14 flex items-center justify-between gap-4">
        <BingeLoopLogo to="/" />

        {showCatalogControls && (
          <nav className="hidden md:flex items-center gap-8 text-sm ui-muted">
            <a
              href="#catalog"
              onClick={() => onNavFilter?.("movie")}
              className="hover:text-[#E11D2E] transition-colors"
            >
              Movies
            </a>
            <a
              href="#catalog"
              onClick={() => onNavFilter?.("series")}
              className="hover:text-[#E11D2E] transition-colors"
            >
              Web Series
            </a>
            <a
              href="#pillars"
              className="hover:text-[#E11D2E] transition-colors"
            >
              How It Works
            </a>
            <a
              href="#comparison"
              className="hover:text-[#E11D2E] transition-colors"
            >
              Zero Redirects
            </a>
          </nav>
        )}

        <div className="flex items-center gap-2.5 sm:gap-3">
          {showBrowseLink && <Link to="/browse" className="hidden sm:inline text-sm ui-muted hover:text-[#E11D2E]">Browse catalog</Link>}
          {showCatalogControls && (
            <div className="relative hidden sm:block">
              <input
                id="nav-search"
                type="text"
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Search movies or series..."
                className="w-44 lg:w-56 rounded-full ui-surface border px-4 py-1.5 text-xs ui-ink placeholder-[#71717A] focus:outline-none focus:border-[#E11D2E] transition-colors"
              />
            </div>
          )}

          <button
            id="theme-toggle"
            type="button"
            onClick={toggleTheme}
            className="theme-toggle-btn"
            aria-label="Switch theme"
          >
            {theme === "light" ? (
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : (
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            )}
            <span className="hidden sm:inline">
              {theme === "light" ? "Dark" : "Light"}
            </span>
          </button>

          {!isAuthenticated ? (
            <>
              <Link
                to="/login"
                className="rounded-full ui-surface border px-4 py-2 text-xs font-medium ui-ink hover:border-[#E11D2E] transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-full ui-btn-accent text-xs font-medium px-4 py-2 transition-colors"
              >
                Register
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/profile"
                className="rounded-full ui-surface border px-3.5 py-2 text-xs font-medium ui-ink hover:border-[#E11D2E] transition-colors"
              >
                {user?.name || "Library"}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full ui-surface border px-4 py-2 text-xs font-medium ui-ink hover:border-[#E11D2E] transition-colors cursor-pointer"
              >
                Logout
              </button>
              {showCatalogControls && (
                <button
                  type="button"
                  onClick={() => onWatchNow?.()}
                  className="rounded-full ui-btn-accent text-xs font-medium px-4 py-2 transition-colors cursor-pointer"
                >
                  Watch Now
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
