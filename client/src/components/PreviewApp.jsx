import { useEffect } from "react";
import { MemoryRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { SiteContentProvider } from "../context/SiteContentContext.jsx";
import PublicSurface from "./PublicSurface.jsx";
import HomePage from "../pages/HomePage.jsx";
import BrowsePage from "../pages/BrowsePage.jsx";
import MovieDetailPage from "../pages/MovieDetailPage.jsx";
import LoginPage from "../pages/LoginPage.jsx";
import RegisterPage from "../pages/RegisterPage.jsx";
import ProfilePage from "../pages/ProfilePage.jsx";

function PreviewRoutes() {
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    const receive = (event) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.type === "bingeloop-preview-navigate") {
        const path = event.data.path;
        if (typeof path === "string" && /^\/(?:$|browse(?:\?|$)|login$|register$|profile$|movies\/[a-f\d]{24}$)/i.test(path)) navigate(path);
      }
    };
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: "bingeloop-preview-routes-ready" }, window.location.origin);
    return () => window.removeEventListener("message", receive);
  }, [navigate]);
  useEffect(() => {
    window.parent.postMessage({ type: "bingeloop-preview-location", path: location.pathname }, window.location.origin);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <div onSubmitCapture={(event) => { event.preventDefault(); event.stopPropagation(); }}
      onClickCapture={(event) => {
        const link = event.target.closest("a[href]");
        if (link && (link.target === "_blank" || /^https?:/i.test(link.getAttribute("href")))) {
          event.preventDefault(); event.stopPropagation();
        }
      }}>
      <PublicSurface>
        <Routes>
          <Route path="/" element={<HomePage onStartWatching={() => navigate("/browse")} />} />
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/movies/:id" element={<MovieDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PublicSurface>
    </div>
  );
}

export default function PreviewApp() {
  return <SiteContentProvider preview><MemoryRouter><PreviewRoutes /></MemoryRouter></SiteContentProvider>;
}
