import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import HomePage from "./pages/HomePage.jsx";
import BrowsePage from "./pages/BrowsePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import AdminDashboardPage from "./pages/AdminDashboardPage.jsx";
import MovieDetailPage from "./pages/MovieDetailPage.jsx";
import PublicSurface from "./components/PublicSurface.jsx";
import PreviewApp from "./components/PreviewApp.jsx";
import { SiteContentProvider } from "./context/SiteContentContext.jsx";

const RAW_ADMIN_PATH = import.meta.env.VITE_ADMIN_PATH || "/bl-ctrl-9f4a7c2e8d1b";
const ADMIN_ROUTE = RAW_ADMIN_PATH.startsWith("/")
  ? RAW_ADMIN_PATH
  : `/${RAW_ADMIN_PATH}`;

function HomeRoute() {
  const navigate = useNavigate();
  return <HomePage onStartWatching={() => navigate("/browse")} />;
}

function AnimatedRoutes() {
  const location = useLocation();
  const [displayLocation, setDisplayLocation] = useState(location);
  const [transitionStage, setTransitionStage] = useState("entering");

  useEffect(() => {
    if (location.pathname === displayLocation.pathname) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      setDisplayLocation(location);
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }

    setTransitionStage("exiting");
    const timer = setTimeout(() => {
      setDisplayLocation(location);
      window.scrollTo({ top: 0, behavior: "auto" });
      setTransitionStage("entering");
    }, 220);

    return () => clearTimeout(timer);
  }, [location, displayLocation.pathname]);

  const isAdmin = displayLocation.pathname === ADMIN_ROUTE || displayLocation.pathname.startsWith(ADMIN_ROUTE + "/");
  return (
    <>
    <PublicSurface disabled={isAdmin}>
    <div
      key={displayLocation.pathname === ADMIN_ROUTE || displayLocation.pathname.startsWith(ADMIN_ROUTE + "/") ? ADMIN_ROUTE : displayLocation.pathname}
      className={`page-transition page-transition--${transitionStage}`}
    >
      <Routes location={displayLocation}>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/browse" element={<BrowsePage />} />
        <Route path="/movies/:id" element={<MovieDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path={`${ADMIN_ROUTE}/*`} element={<AdminDashboardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
    </PublicSurface>
    </>
  );
}

export default function App() {
  const preview = window.location.pathname === "/__preview";
  return (
    <ThemeProvider preview={preview}>
      <AuthProvider preview={preview}>
        {preview ? <PreviewApp /> : <SiteContentProvider>
        <BrowserRouter>
          <AnimatedRoutes />
        </BrowserRouter>
        </SiteContentProvider>}
      </AuthProvider>
    </ThemeProvider>
  );
}
