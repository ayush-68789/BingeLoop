import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useTheme } from "../context/ThemeContext.jsx";
import { useScrollReveal } from "../hooks/useScrollReveal.js";
import DeleteUserDialog from "../components/DeleteUserDialog.jsx";
import MovieDetailContent from "../components/MovieDetailContent.jsx";
import SiteAppearanceSettings from "../components/SiteAppearanceSettings.jsx";
import PreviewWorkspace from "../components/PreviewWorkspace.jsx";
import CatalogManager from "../components/CatalogManager.jsx";
import { BingeLoopLogo } from "../components/Navbar.jsx";
import { clearMovieDraft, movieDraftKey, readMovieDraft, writeMovieDraft } from "../utils/temporaryMovieDraft.js";

async function apiRequest(path, { method = "GET", token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(path, {
    method,
    headers,
    credentials: "include",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    const msg = data?.errors?.[0] || data?.message || "Request failed";
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }

  return data;
}

function AdminThemeButton() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="theme-toggle-btn"
      aria-label="Switch theme"
    >
      <span>{theme === "light" ? "Dark" : "Light"}</span>
    </button>
  );
}

const EMPTY_MOVIE = {
  title: "",
  description: "",
  poster: "",
  backdrop: "",
  releaseYear: new Date().getFullYear(),
  duration: 120,
  language: "English",
  categories: [],
  director: "",
  cast: "",
  quality: [],
  streamingLinks: [],
  downloadLinks: [],
};

const QUALITY_OPTIONS = ["480p", "720p", "1080p", "2160p"];

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const route = useParams()["*"] || "";
  const [section, routeId] = route.split("/");
  const adminBase = location.pathname.slice(0, location.pathname.length - route.length).replace(/\/$/, "");
  const activeTab = ["movies", "movie-editor", "links", "categories", "catalogs", "users", "appearance", "studio"].includes(section) ? section : "overview";
  const goTo = (page = "overview", id = "") => {
    navigate(page === "overview" ? adminBase : `${adminBase}/${page}${id ? `/${id}` : ""}`);
  };
  const [admin, setAdmin] = useState(null);
  const [adminToken, setAdminToken] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Active tab & global feedback
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingUser, setDeletingUser] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [banner, setBanner] = useState({ type: "", text: "" });

  // Dashboard data
  const [dashboard, setDashboard] = useState(null);
  const [categories, setCategories] = useState([]);
  const [movies, setMovies] = useState([]);
  const [usersData, setUsersData] = useState({
    users: [],
    pagination: { currentPage: 1, totalPages: 1, totalUsers: 0 },
  });
  const [userFilter, setUserFilter] = useState({
    page: 1,
    role: "",
    isActive: "",
  });

  // Category create / edit
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    description: "",
  });
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  // Movie create / edit
  const [movieForm, setMovieForm] = useState(EMPTY_MOVIE);
  const [previewSources, setPreviewSources] = useState({});
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [editingMovieId, setEditingMovieId] = useState(null);
  const [draftReadyKey, setDraftReadyKey] = useState(null);

  // Selected movie for link management
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [linkLoadError, setLinkLoadError] = useState("");
  const [editingLink, setEditingLink] = useState(null);
  const [linkForm, setLinkForm] = useState({
    kind: "streaming-links",
    quality: "1080p",
    provider: "",
    url: "",
  });

  useScrollReveal(".scroll-3d", [
    checkingSession,
    Boolean(admin),
    activeTab,
    Boolean(dashboard),
  ]);

  const showNotice = (type, text) => {
    setBanner({ type, text });
  };

  const handleAdminError = useCallback((err) => {
    if (err?.status === 401 || err?.status === 403) {
      setAdmin(null);
      setAdminToken(null);
      setDashboard(null);
      setSelectedMovie(null);
      setLoginError(
        "Admin session expired or unauthorized. Please sign in again."
      );
      return;
    }
    showNotice("error", err.message);
  }, []);

  // Restore admin session via isolated /api/admin/auth/refresh cookie
  useEffect(() => {
    let mounted = true;
    async function restoreAdmin() {
      try {
        const refresh = await apiRequest("/api/admin/auth/refresh", {
          method: "POST",
        });
        const token = refresh?.data?.accessToken;
        if (!token) return;
        const me = await apiRequest("/api/admin/auth/me", { token });
        if (mounted && me?.data) {
          setAdminToken(token);
          setAdmin(me.data);
        }
      } catch {
        // Not signed in as admin
      } finally {
        if (mounted) setCheckingSession(false);
      }
    }
    restoreAdmin();
    return () => {
      mounted = false;
    };
  }, []);

  const loadDashboard = useCallback(async (token) => {
    const res = await apiRequest("/api/admin/dashboard", { token });
    setDashboard(res.data);
  }, []);

  const loadCategories = useCallback(async () => {
    const res = await apiRequest("/api/categories");
    setCategories(res.data || []);
  }, []);

  const loadMovies = useCallback(async () => {
    const res = await apiRequest("/api/movies?limit=50");
    setMovies(res.data || []);
  }, []);

  const loadUsers = useCallback(
    async (token, filter = userFilter) => {
      const params = new URLSearchParams();
      params.set("page", String(filter.page || 1));
      params.set("limit", "12");
      if (filter.role) params.set("role", filter.role);
      if (filter.isActive === "scheduled") params.set("scheduled", "true");
      else if (filter.isActive !== "") params.set("isActive", filter.isActive);
      const res = await apiRequest(`/api/admin/users?${params.toString()}`, {
        token,
      });
      setUsersData(res.data);
    },
    [userFilter]
  );

  useEffect(() => {
    if (!adminToken) return;
    Promise.all([
      loadDashboard(adminToken),
      loadCategories(),
      loadMovies(),
      loadUsers(adminToken, userFilter),
    ]).catch(handleAdminError);
  }, [
    adminToken,
    loadDashboard,
    loadCategories,
    loadMovies,
    loadUsers,
    userFilter,
    handleAdminError,
  ]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await apiRequest("/api/admin/auth/login", {
        method: "POST",
        body: { email: email.trim(), password },
      });
      setAdminToken(res.data.accessToken);
      setAdmin(res.data.user);
      setPassword("");
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleAdminLogout = async () => {
    try {
      await apiRequest("/api/admin/auth/logout", { method: "POST" });
    } finally {
      setAdmin(null);
      setAdminToken(null);
      setDashboard(null);
      setSelectedMovie(null);
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCategoryId) {
        await apiRequest(`/api/categories/${editingCategoryId}`, {
          method: "PATCH",
          token: adminToken,
          body: categoryForm,
        });
        showNotice("success", "Category updated.");
      } else {
        await apiRequest("/api/categories", {
          method: "POST",
          token: adminToken,
          body: categoryForm,
        });
        showNotice("success", "Category created.");
      }
      setCategoryForm({ name: "", description: "" });
      setEditingCategoryId(null);
      await Promise.all([loadCategories(), loadDashboard(adminToken)]);
    } catch (err) {
      handleAdminError(err);
    }
  };

  const startEditCategory = (cat) => {
    setEditingCategoryId(cat._id);
    setCategoryForm({
      name: cat.name || "",
      description: cat.description || "",
    });
  };

  const handleDeactivateCategory = async (id) => {
    if (!window.confirm("Delete this category? It will be removed from category lists. Movies will remain in the library.")) return;
    try {
      await apiRequest(`/api/categories/${id}`, {
        method: "DELETE",
        token: adminToken,
      });
      if (editingCategoryId === id) {
        setEditingCategoryId(null);
        setCategoryForm({ name: "", description: "" });
      }
      await Promise.all([loadCategories(), loadDashboard(adminToken)]);
      showNotice("success", "Category deleted from active lists.");
    } catch (err) {
      handleAdminError(err);
    }
  };

  const handlePosterUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const form = new FormData();
    form.append("poster", file);
    setUploadingPoster(true);
    try {
      const response = await fetch("/api/admin/posters", {
        method: "POST",
        headers: { Authorization: `Bearer ${adminToken}` },
        credentials: "include",
        body: form,
      });
      const result = await response.json();
      if (!response.ok || !result.data?.url) throw new Error(result.message || "Poster upload failed.");
      setMovieForm((previous) => ({ ...previous, poster: result.data.url }));
      showNotice("success", "Poster uploaded. Save the movie to apply it.");
    } catch (error) {
      showNotice("error", error.message || "Poster upload failed.");
    } finally {
      setUploadingPoster(false);
    }
  };

  const handleSaveMovie = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...movieForm,
        releaseYear: Number(movieForm.releaseYear),
        duration: Number(movieForm.duration),
        cast: movieForm.cast
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      delete payload.streamingLinks;
      delete payload.downloadLinks;
      if (!payload.backdrop) delete payload.backdrop;

      if (editingMovieId) {
        await apiRequest(`/api/movies/${editingMovieId}`, {
          method: "PATCH",
          token: adminToken,
          body: payload,
        });
        showNotice("success", "Movie updated.");
      } else {
        await apiRequest("/api/movies", {
          method: "POST",
          token: adminToken,
          body: payload,
        });
        showNotice("success", "Movie created.");
      }

      clearMovieDraft(sessionStorage, movieDraftKey(editingMovieId || "new"));
      setDraftReadyKey(null);
      setMovieForm(EMPTY_MOVIE);
      setEditingMovieId(null);
      goTo("movies");
      await Promise.all([loadMovies(), loadDashboard(adminToken)]);
    } catch (err) {
      handleAdminError(err);
    }
  };

  const startEditMovie = (m) => {
    setPreviewSources({ streamingLinks: m.streamingLinks || [], downloadLinks: m.downloadLinks || [] });
    setEditingMovieId(m._id);
    setMovieForm({
      title: m.title || "",
      description: m.description || "",
      poster: m.poster || "",
      backdrop: m.backdrop || "",
      releaseYear: m.releaseYear || new Date().getFullYear(),
      duration: m.duration || 120,
      language: m.language || "English",
      categories: (m.categories || []).map((c) => (typeof c === "string" ? c : c._id)),
      director: m.director || "",
      cast: (m.cast || []).join(", "),
      quality: m.quality || [],
    });
  };

  const handleDeleteMovie = async (id) => {
    try {
      await apiRequest(`/api/movies/${id}`, {
        method: "DELETE",
        token: adminToken,
      });
      if (selectedMovie?._id === id) setSelectedMovie(null);
      clearMovieDraft(sessionStorage, movieDraftKey(id));
      if (editingMovieId === id) {
        setEditingMovieId(null);
        setMovieForm(EMPTY_MOVIE);
      }
      await Promise.all([loadMovies(), loadDashboard(adminToken)]);
      showNotice("success", "Movie deactivated.");
    } catch (err) {
      handleAdminError(err);
    }
  };

  useEffect(() => {
    if (!adminToken) return;
    let current = true;
    if (activeTab !== "movie-editor") setDraftReadyKey(null);
    if (activeTab === "movie-editor") {
      const key = movieDraftKey(routeId || "new");
      const draft = readMovieDraft(sessionStorage, key);
      setDraftReadyKey(null);
      if (draft?.form) {
        setEditingMovieId(routeId || null);
        setPreviewSources(draft.previewSources || {});
        setMovieForm(draft.form);
        setDraftReadyKey(key);
      } else if (routeId) {
        apiRequest(`/api/movies/${routeId}`)
          .then((result) => {
            if (current) {
              startEditMovie(result.data);
              setDraftReadyKey(key);
            }
          })
          .catch((error) => { if (current) handleAdminError(error); });
      } else {
        setEditingMovieId(null);
        setPreviewSources({});
        setMovieForm(EMPTY_MOVIE);
        setDraftReadyKey(key);
      }
    }
    if (activeTab === "links") {
      setSelectedMovie(null);
      setLinkLoadError("");
      setEditingLink(null);
      if (routeId) {
        apiRequest(`/api/movies/${routeId}/link-sources`, { token: adminToken })
          .then((result) => { if (current) setSelectedMovie(result.data); })
          .catch((error) => {
            if (current) {
              setLinkLoadError(error.message || "Unable to load movie links.");
              handleAdminError(error);
            }
          });
      }
    }
    return () => { current = false; };
  }, [adminToken, activeTab, routeId]);

  useEffect(() => {
    const key = movieDraftKey(routeId || "new");
    if (activeTab !== "movie-editor" || draftReadyKey !== key) return;
    writeMovieDraft(sessionStorage, key, { form: movieForm, previewSources });
  }, [activeTab, routeId, draftReadyKey, movieForm, previewSources]);

  const handleAddLink = async (e) => {
    e.preventDefault();
    if (!selectedMovie) return;
    try {
      const res = await apiRequest(
        `/api/movies/${selectedMovie._id}/${linkForm.kind}${editingLink ? `/${editingLink.id}` : ""}`,
        {
          method: editingLink ? "PATCH" : "POST",
          token: adminToken,
          body: {
            quality: linkForm.quality,
            provider: linkForm.provider,
            url: linkForm.url,
            isActive: editingLink ? undefined : true,
          },
        }
      );
      const field =
        linkForm.kind === "streaming-links" ? "streamingLinks" : "downloadLinks";
      setSelectedMovie((prev) => ({ ...prev, [field]: res.data }));
      setLinkForm((prev) => ({ ...prev, provider: "", url: "" }));
      setEditingLink(null);
      showNotice("success", editingLink ? "Link updated." : "Link added.");
    } catch (err) {
      handleAdminError(err);
    }
  };

  const handleToggleLinkActive = async (kind, link) => {
    if (!selectedMovie) return;
    try {
      const res = await apiRequest(
        `/api/movies/${selectedMovie._id}/${kind}/${link._id}`,
        {
          method: "PATCH",
          token: adminToken,
          body: { isActive: !link.isActive },
        }
      );
      const field =
        kind === "streaming-links" ? "streamingLinks" : "downloadLinks";
      setSelectedMovie((prev) => ({ ...prev, [field]: res.data }));
      showNotice("success", "Link status updated.");
    } catch (err) {
      handleAdminError(err);
    }
  };

  const handleDeleteLink = async (kind, linkId) => {
    if (!selectedMovie) return;
    try {
      const res = await apiRequest(
        `/api/movies/${selectedMovie._id}/${kind}/${linkId}`,
        { method: "DELETE", token: adminToken }
      );
      const field =
        kind === "streaming-links" ? "streamingLinks" : "downloadLinks";
      setSelectedMovie((prev) => ({ ...prev, [field]: res.data }));
      showNotice("success", "Link removed.");
    } catch (err) {
      handleAdminError(err);
    }
  };

  const handleToggleUserStatus = async (userId, currentActive) => {
    try {
      await apiRequest(`/api/admin/users/${userId}/status`, {
        method: "PATCH",
        token: adminToken,
        body: { isActive: !currentActive },
      });
      await Promise.all([
        loadUsers(adminToken, userFilter),
        loadDashboard(adminToken),
      ]);
      showNotice("success", "User status updated.");
    } catch (err) {
      handleAdminError(err);
    }
  };

  const handleDeleteUser = async (userId) => {
    setDeletingUser(true);
    setDeleteError("");
    try {
      await apiRequest(`/api/admin/users/${userId}${deleteTarget?.permanent ? "/purge" : ""}`, {
        method: "DELETE",
        token: adminToken,
      });
      await Promise.all([
        loadUsers(adminToken, userFilter),
        loadDashboard(adminToken),
      ]);
      setDeleteTarget(null);
      showNotice("success", deleteTarget?.permanent ? "Account permanently deleted." : "Account scheduled for deletion in 7 days.");
    } catch (err) {
      setDeleteError(err.message || "Unable to schedule deletion.");
    } finally {
      setDeletingUser(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="auth-page flex items-center justify-center">
        <div className="mono-index">Verifying admin session...</div>
      </div>
    );
  }

  // Isolated Admin Login View on the same route
  if (!admin) {
    return (
      <div className="auth-page flex flex-col">
        <header className="fixed-navbar">
          <div className="w-full h-full px-6 sm:px-10 lg:px-14 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BingeLoopLogo to="/" /><span className="mono-index">Admin Console</span>
            </div>
            <AdminThemeButton />
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-14">
          <div className="ui-surface border rounded-[24px] max-w-md w-full p-8 shadow-2xl">
            <div className="mono-index">Restricted Access &bull; Admin Auth</div>
            <h1 className="display-font text-3xl ui-ink mt-2">
              Administrator Sign In
            </h1>
            <p className="text-sm ui-muted mt-2">
              Manage movies, categories, streaming &amp; download links, users,
              and analytics.
            </p>

            {loginError && (
              <div className="mt-5 rounded-xl border border-[#E11D2E] bg-[#E11D2E]/15 px-4 py-3 text-xs text-[#FF6B76]">
                {loginError}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block mono-index mb-1.5"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Admin email"
                  className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-3 text-sm ui-ink focus:outline-none focus:border-[#E11D2E]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block mono-index mb-1.5"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-3 text-sm ui-ink focus:outline-none focus:border-[#E11D2E]"
                />
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full pill-cta justify-between mt-2 disabled:opacity-60"
              >
                <span>{loggingIn ? "Authenticating..." : "Open Console"}</span>
                <span className="pill-circle" aria-hidden="true">
                  &rarr;
                </span>
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="browse-page pb-20">
      <header className="fixed-navbar">
        <div className="w-full h-full px-6 sm:px-10 lg:px-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BingeLoopLogo to="/" />
            <span className="rounded-full bg-[#E11D2E]/15 text-[#E11D2E] px-3 py-1 font-mono text-[10px] uppercase tracking-wider">
              Admin Dashboard
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs ui-muted">
              {admin.name} ({admin.email})
            </span>
            <AdminThemeButton />
            <button
              type="button"
              onClick={handleAdminLogout}
              className="rounded-full ui-surface border px-4 py-2 text-xs font-medium ui-ink hover:border-[#E11D2E] cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="w-full px-6 sm:px-10 lg:px-14 pt-8 space-y-8">
        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline)] pb-5">
          <div className="flex flex-wrap gap-2">
            {[
              ["overview", "Overview & Analytics"],
              ["movies", "Movies"],
              ["links", "Links"],
              ["categories", "Categories"],
              ["catalogs", "Browse Sections"],
              ["appearance", "Appearance"],
              ["studio", "Site Studio"],
              ["users", "User Management"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => goTo(key)}
                className={`filter-tab${(activeTab === key || (key === "movies" && activeTab === "movie-editor")) ? " is-active" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>

          {banner.text && (
            <div
              className={`rounded-full px-4 py-1.5 text-xs border ${
                banner.type === "error"
                  ? "border-[#E11D2E] bg-[#E11D2E]/15 text-[#FF6B76]"
                  : "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
              }`}
            >
              {banner.text}
            </div>
          )}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && dashboard && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                [
                  "Total Users",
                  dashboard.users?.total ?? 0,
                  null,
                ],
                [
                  "Movies",
                  dashboard.movies?.total ?? 0,
                  `${dashboard.movies?.active ?? 0} active • ${dashboard.movies?.inactive ?? 0} inactive`,
                ],
                ["Categories", dashboard.categories?.total ?? 0, "Catalog groups"],
                [
                  "Download Clicks",
                  dashboard.activity?.downloadClicks ?? 0,
                  `${dashboard.activity?.watchHistoryEntries ?? 0} watch • ${dashboard.activity?.watchlistEntries ?? 0} watchlist`,
                ],
              ].map(([label, value, sub]) => (
                <div
                  key={label}
                  className="ui-surface border rounded-[20px] p-6 scroll-3d"
                >
                  <span className="mono-index">{label}</span>
                  <div className="display-font text-4xl ui-ink mt-2">
                    {value}
                  </div>
                  {sub && <p className="text-xs ui-muted mt-2">{sub}</p>}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {[
                ["Most Watched", dashboard.rankings?.mostWatched || []],
                ["Most Downloaded", dashboard.rankings?.mostDownloaded || []],
                ["Most Viewed", dashboard.rankings?.mostViewed || []],
              ].map(([title, list]) => (
                <div
                  key={title}
                  className="ui-surface border rounded-[20px] p-6 scroll-3d"
                >
                  <span className="mono-index">Ranking</span>
                  <h2 className="display-font text-2xl ui-ink mt-1 mb-4">
                    {title}
                  </h2>
                  {list.length === 0 ? (
                    <p className="text-xs ui-muted">No activity recorded yet.</p>
                  ) : (
                    <ul className="space-y-3 text-sm">
                      {list.map((entry, i) => (
                        <li
                          key={entry.movie?._id || i}
                          className="flex items-center justify-between border-b border-[var(--hairline)] pb-2 last:border-0"
                        >
                          <span className="ui-ink">
                            {i + 1}. {entry.movie?.title || "Untitled"}
                          </span>
                          <span className="font-mono text-xs ui-muted">
                            {entry.count}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="ui-surface border rounded-[20px] p-6 scroll-3d">
                <span className="mono-index">Recent Signups</span>
                <h2 className="display-font text-2xl ui-ink mt-1 mb-4">
                  Recent Users
                </h2>
                {(dashboard.recentUsers || []).length === 0 ? (
                  <p className="text-xs ui-muted">No users yet.</p>
                ) : (
                  <ul className="space-y-2.5 text-xs">
                    {dashboard.recentUsers.map((u) => (
                      <li
                        key={u._id}
                        className="flex items-center justify-between border-b border-[var(--hairline)] pb-2 last:border-0"
                      >
                        <span className="ui-ink font-medium">{u.name}</span>
                        <span className="ui-muted">{u.email}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="ui-surface border rounded-[20px] p-6 scroll-3d">
                <span className="mono-index">Latest Additions</span>
                <h2 className="display-font text-2xl ui-ink mt-1 mb-4">
                  Recent Movies
                </h2>
                {(dashboard.recentMovies || []).length === 0 ? (
                  <p className="text-xs ui-muted">No movies yet.</p>
                ) : (
                  <ul className="space-y-2.5 text-xs">
                    {dashboard.recentMovies.map((m) => (
                      <li
                        key={m._id}
                        className="flex items-center justify-between border-b border-[var(--hairline)] pb-2 last:border-0"
                      >
                        <span className="ui-ink font-medium">{m.title}</span>
                        <span className="ui-muted">
                          {m.isActive ? "Active" : "Inactive"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MOVIES & LINKS TAB */}
        {["movies", "movie-editor", "links"].includes(activeTab) && (
          <div className="space-y-6">
            {activeTab === "movie-editor" && (
            <div className="movie-editor-layout">
            <div className="ui-surface border rounded-[20px] p-6 scroll-3d">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className="mono-index">
                    {editingMovieId ? "Edit Movie" : "Create Movie"}
                  </span>
                  <h2 className="display-font text-2xl ui-ink mt-1">
                    {editingMovieId ? "Update Title" : "Add New Title"}
                  </h2>
                </div>
                <button
                    type="button"
                    onClick={() => {
                      goTo("movies");
                    }}
                    className="text-xs ui-muted hover:text-[#E11D2E] cursor-pointer"
                  >
                    Back to movies
                  </button>
              </div>

              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs ui-muted">
                <span>Drafts are kept in this tab for up to 24 hours.</span>
                <button type="button" className="underline" onClick={() => {
                  if (!window.confirm("Discard this movie draft?")) return;
                  clearMovieDraft(sessionStorage, movieDraftKey(routeId || "new"));
                  setDraftReadyKey(null);
                  setEditingMovieId(null);
                  setMovieForm(EMPTY_MOVIE);
                  goTo("movies");
                }}>Discard draft</button>
              </div>

              <form onSubmit={handleSaveMovie} className="space-y-3.5 text-sm">
                <input
                  required
                  maxLength={150}
                  placeholder="Title"
                  value={movieForm.title}
                  onChange={(e) =>
                    setMovieForm({ ...movieForm, title: e.target.value })
                  }
                  className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 ui-ink"
                />
                <textarea
                  required
                  rows={3}
                  maxLength={3000}
                  placeholder="Description"
                  value={movieForm.description}
                  onChange={(e) =>
                    setMovieForm({ ...movieForm, description: e.target.value })
                  }
                  className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 ui-ink"
                />
                <input
                  required
                  type="url"
                  maxLength={2048}
                  placeholder="Poster URL (https://...)"
                  value={movieForm.poster}
                  disabled={uploadingPoster}
                  onChange={(e) =>
                    setMovieForm({ ...movieForm, poster: e.target.value })
                  }
                  className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 ui-ink"
                />
                <label className="block text-xs ui-muted">
                  Or upload a poster from your computer
                  <input type="file" accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingPoster} onChange={handlePosterUpload}
                    className="block mt-2 w-full text-sm" />
                  <span>{uploadingPoster ? "Uploading..." : "JPEG, PNG or WebP · up to 5 MB"}</span>
                </label>
                {movieForm.poster && (
                  <img src={movieForm.poster} alt="Poster preview"
                    className="h-32 w-auto rounded-lg object-contain" />
                )}
                <input
                  type="url"
                  maxLength={2048}
                  placeholder="Backdrop URL (optional, https://...)"
                  value={movieForm.backdrop}
                  onChange={(e) =>
                    setMovieForm({ ...movieForm, backdrop: e.target.value })
                  }
                  className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 ui-ink"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    type="number"
                    min={1888}
                    placeholder="Year"
                    value={movieForm.releaseYear}
                    onChange={(e) =>
                      setMovieForm({ ...movieForm, releaseYear: e.target.value })
                    }
                    className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 ui-ink"
                  />
                  <input
                    required
                    type="number"
                    min={1}
                    placeholder="Duration (min)"
                    value={movieForm.duration}
                    onChange={(e) =>
                      setMovieForm({ ...movieForm, duration: e.target.value })
                    }
                    className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 ui-ink"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Language"
                    value={movieForm.language}
                    onChange={(e) =>
                      setMovieForm({ ...movieForm, language: e.target.value })
                    }
                    className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 ui-ink"
                  />
                  <input
                    required
                    placeholder="Director"
                    value={movieForm.director}
                    onChange={(e) =>
                      setMovieForm({ ...movieForm, director: e.target.value })
                    }
                    className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 ui-ink"
                  />
                </div>
                <input
                  placeholder="Cast (comma-separated, e.g. Actor A, Actor B)"
                  value={movieForm.cast}
                  onChange={(e) =>
                    setMovieForm({ ...movieForm, cast: e.target.value })
                  }
                  className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 ui-ink"
                />
                <p className="text-xs ui-muted">Manage quality-specific URLs on the Links page after saving.</p>
                <div>
                  <span className="mono-index block mb-1.5">Categories</span>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => {
                      const active = movieForm.categories.includes(cat._id);
                      return (
                        <button
                          key={cat._id}
                          type="button"
                          onClick={() =>
                            setMovieForm((prev) => ({
                              ...prev,
                              categories: active
                                ? prev.categories.filter((c) => c !== cat._id)
                                : [...prev.categories, cat._id],
                            }))
                          }
                          className={`filter-tab${active ? " is-active" : ""}`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input value={newCategoryName} maxLength={80} placeholder="New category name"
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
                    className="rounded-lg border border-[var(--hairline)] bg-[var(--bg-alabaster)] px-3 py-2" />
                  <button type="button" className="filter-tab" disabled={creatingCategory || newCategoryName.trim().length < 2}
                    onClick={async () => {
                      setCreatingCategory(true);
                      try {
                        const result = await apiRequest("/api/categories", {
                          method: "POST", token: adminToken, body: { name: newCategoryName.trim() },
                        });
                        await loadCategories();
                        setMovieForm((previous) => ({ ...previous, categories: [...previous.categories, result.data._id] }));
                        setNewCategoryName("");
                        showNotice("success", "Category created and selected.");
                      } catch (error) { handleAdminError(error); }
                      finally { setCreatingCategory(false); }
                    }}>+ Add category</button>
                </div>
                <button
                  type="submit"
                  disabled={uploadingPoster}
                  className="w-full rounded-full ui-btn-accent py-2.5 font-medium cursor-pointer"
                >
                  {editingMovieId ? "Save Movie Changes" : "Create Movie"}
                </button>
              </form>
            </div>
            <aside className="movie-editor-preview ui-surface border rounded-[20px] overflow-hidden" aria-label="Live movie detail preview">
              <div className="movie-editor-preview-label">Live detail preview</div>
              <MovieDetailContent preview movie={{
                ...movieForm,
                ...previewSources,
                cast: movieForm.cast.split(",").map((name) => name.trim()).filter(Boolean),
                categories: categories.filter((category) => movieForm.categories.includes(category._id)),
              }} />
            </aside>
            </div>

            )}
            {activeTab !== "movie-editor" && (
            <div className="space-y-6">
              {!(activeTab === "links" && routeId) && (
              <div className="ui-surface border rounded-[20px] p-6 scroll-3d">
                <span className="mono-index">Catalog ({movies.length})</span>
                <h2 className="display-font text-2xl ui-ink mt-1 mb-4">
                  Active Movies
                </h2>
                {activeTab === "movies" && <button type="button" className="filter-tab mb-4" onClick={() => goTo("movie-editor")}>+ Add movie</button>}
                {movies.length === 0 ? (
                  <p className="text-xs ui-muted">No movies in database yet.</p>
                ) : (
                  <div className="space-y-3">
                    {movies.map((m) => (
                      <div
                        key={m._id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--hairline)] p-4"
                      >
                        <div>
                          <div className="font-medium ui-ink">{m.title}</div>
                          <div className="text-xs ui-muted">
                            {m.releaseYear} &bull; {m.language}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {activeTab === "movies" && <button
                            type="button"
                            onClick={() => goTo("movie-editor", m._id)}
                            className="rounded-full border border-[var(--hairline)] px-3.5 py-1.5 text-xs ui-ink hover:border-[#E11D2E] cursor-pointer"
                          >
                            Edit
                          </button>}
                          {activeTab === "links" && <button
                            type="button"
                            onClick={() => goTo("links", m._id)}
                            className="rounded-full border border-[var(--hairline)] px-3.5 py-1.5 text-xs ui-ink hover:border-[#E11D2E] cursor-pointer"
                          >
                            Manage Links
                          </button>}
                          {activeTab === "movies" && <button
                            type="button"
                            onClick={() => handleDeleteMovie(m._id)}
                            className="rounded-full bg-[#E11D2E]/15 text-[#FF6B76] px-3.5 py-1.5 text-xs cursor-pointer"
                          >
                            Deactivate
                          </button>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              )}

              {activeTab === "links" && routeId && selectedMovie?._id !== routeId && (
                <div className="ui-surface border rounded-[20px] p-6">
                  <button type="button" className="filter-tab mb-4" onClick={() => goTo("links")}>← Back to movies</button>
                  <p className="ui-muted" role="status">{linkLoadError || "Loading movie links..."}</p>
                </div>
              )}
              {activeTab === "links" && routeId && selectedMovie?._id === routeId && (
                <div className="ui-surface border rounded-[20px] p-6 scroll-3d">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div>
                      <span className="mono-index">Links Manager</span>
                      <h3 className="display-font text-xl ui-ink">
                        {selectedMovie.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => goTo("links")}
                      className="filter-tab"
                    >
                      ← Back to movies
                    </button>
                  </div>

                  <form
                    onSubmit={handleAddLink}
                    className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 mb-5"
                  >
                    <select
                      value={linkForm.kind}
                      disabled={Boolean(editingLink)}
                      onChange={(e) =>
                        setLinkForm({ ...linkForm, kind: e.target.value })
                      }
                      className="rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-3 py-2 text-xs ui-ink"
                    >
                      <option value="streaming-links">Streaming Link</option>
                      <option value="download-links">Download Link</option>
                    </select>
                    <select value={linkForm.quality}
                      required
                      onChange={(e) => setLinkForm({ ...linkForm, quality: e.target.value })}
                      aria-label="Link quality"
                      className="rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-3 py-2 text-xs ui-ink">
                      <option value="">Select quality</option>
                      {QUALITY_OPTIONS.map((quality) => <option key={quality} value={quality}>{quality}</option>)}
                    </select>
                    <input
                      required
                      maxLength={100}
                      placeholder="Provider (e.g. CDN-1)"
                      value={linkForm.provider}
                      onChange={(e) =>
                        setLinkForm({ ...linkForm, provider: e.target.value })
                      }
                      className="rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-3 py-2 text-xs ui-ink"
                    />
                    <input
                      required
                      type="url"
                      maxLength={2048}
                      placeholder="https://..."
                      value={linkForm.url}
                      onChange={(e) =>
                        setLinkForm({ ...linkForm, url: e.target.value })
                      }
                      className="rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-3 py-2 text-xs ui-ink"
                    />
                    <button
                      type="submit"
                      className="rounded-full ui-btn-accent text-xs font-medium py-2 cursor-pointer"
                    >
                      {editingLink ? "Save Link" : "Add Link"}
                    </button>
                  </form>
                  {editingLink && <button type="button" className="text-xs ui-muted mb-4"
                    onClick={() => { setEditingLink(null); setLinkForm((prev) => ({ ...prev, provider: "", url: "" })); }}>
                    Cancel link edit
                  </button>}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    {[
                      [
                        "Streaming Links",
                        "streaming-links",
                        selectedMovie.streamingLinks || [],
                      ],
                      [
                        "Download Links",
                        "download-links",
                        selectedMovie.downloadLinks || [],
                      ],
                    ].map(([heading, kind, items]) => (
                      <div key={kind} className="space-y-2">
                        <div className="mono-index">{heading}</div>
                        {items.length === 0 ? (
                          <p className="ui-muted">None added.</p>
                        ) : (
                          items.map((link) => (
                            <div
                              key={link._id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--hairline)] p-2.5"
                            >
                              <div className="truncate">
                                <span className="font-medium ui-ink">
                                  {link.provider} · {link.quality || "Unspecified"}
                                </span>
                                <div className="ui-muted truncate">
                                  {link.url}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button type="button" className="ui-muted"
                                  onClick={() => {
                                    setEditingLink({ id: link._id });
                                    setLinkForm({ kind, provider: link.provider, url: link.url, quality: link.quality || "" });
                                  }}>Edit</button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleLinkActive(kind, link)
                                  }
                                  className="ui-muted hover:text-[#E11D2E] cursor-pointer"
                                >
                                  {link.isActive ? "Active" : "Paused"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteLink(kind, link._id)
                                  }
                                  className="text-[#FF6B76] cursor-pointer"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            )}
          </div>
        )}

        {activeTab === "appearance" && <SiteAppearanceSettings token={adminToken} />}
        {activeTab === "studio" && <PreviewWorkspace token={adminToken} movies={movies} categories={categories} />}
        {activeTab === "catalogs" && <CatalogManager token={adminToken} categories={categories} />}

        {/* CATEGORIES TAB */}
        {activeTab === "categories" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 ui-surface border rounded-[20px] p-6 scroll-3d">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className="mono-index">
                    {editingCategoryId ? "Edit Category" : "Create Category"}
                  </span>
                  <h2 className="display-font text-2xl ui-ink mt-1">
                    {editingCategoryId ? "Update Genre" : "New Genre / Tag"}
                  </h2>
                </div>
                {editingCategoryId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategoryId(null);
                      setCategoryForm({ name: "", description: "" });
                    }}
                    className="text-xs ui-muted hover:text-[#E11D2E] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
              <form
                onSubmit={handleSaveCategory}
                className="space-y-3.5 text-sm"
              >
                <input
                  required
                  maxLength={80}
                  placeholder="Name (e.g. Sci-Fi)"
                  value={categoryForm.name}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, name: e.target.value })
                  }
                  className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 ui-ink"
                />
                <textarea
                  rows={2}
                  maxLength={300}
                  placeholder="Description (optional)"
                  value={categoryForm.description}
                  onChange={(e) =>
                    setCategoryForm({
                      ...categoryForm,
                      description: e.target.value,
                    })
                  }
                  className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 ui-ink"
                />
                <button
                  type="submit"
                  className="w-full rounded-full ui-btn-accent py-2.5 font-medium cursor-pointer"
                >
                  {editingCategoryId ? "Save Category" : "Create Category"}
                </button>
              </form>
            </div>

            <div className="lg:col-span-8 ui-surface border rounded-[20px] p-6 scroll-3d">
              <span className="mono-index">Active Categories</span>
              <h2 className="display-font text-2xl ui-ink mt-1 mb-4">
                Directory ({categories.length})
              </h2>
              {categories.length === 0 ? (
                <p className="text-xs ui-muted">No categories yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {categories.map((cat) => (
                    <div
                      key={cat._id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--hairline)] p-4"
                    >
                      <div>
                        <div className="font-medium ui-ink">{cat.name}</div>
                        
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditCategory(cat)}
                          className="rounded-full border border-[var(--hairline)] px-3 py-1 text-xs ui-ink hover:border-[#E11D2E] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeactivateCategory(cat._id)}
                          className="rounded-full bg-[#E11D2E]/15 text-[#FF6B76] px-3 py-1 text-xs cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* USERS TAB */}
        {activeTab === "users" && (
          <div className="ui-surface border rounded-[20px] p-6 scroll-3d">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <span className="mono-index">User Administration</span>
                <h2 className="display-font text-2xl ui-ink mt-1">
                  Accounts ({usersData.pagination?.totalUsers ?? 0})
                </h2>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <select
                  value={userFilter.isActive}
                  onChange={(e) =>
                    setUserFilter({
                      ...userFilter,
                      page: 1,
                      isActive: e.target.value,
                    })
                  }
                  className="rounded-full bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2 ui-ink"
                >
                  <option value="">All Statuses</option>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                  <option value="scheduled">Scheduled deletions</option>
                </select>
              </div>
            </div>

            <div className="space-y-3">
              {(usersData.users || []).map((u) => (
                <div
                  key={u._id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--hairline)] p-4"
                >
                  <div>
                    <div className="font-medium ui-ink">
                      {u.name} <span className="mono-index ml-2">{u.role}</span>
                    </div>
                    <div className="text-xs ui-muted">
                      {u.email} &bull; {u.deletedAt ? `Deletion scheduled for ${new Date(u.purgeAt).toLocaleDateString()}` : u.isActive ? "Active" : "Inactive"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!u.deletedAt && <button
                      type="button"
                      onClick={() => handleToggleUserStatus(u._id, u.isActive)}
                      className="rounded-full border border-[var(--hairline)] px-3.5 py-1.5 text-xs ui-ink hover:border-[#E11D2E] cursor-pointer"
                    >
                      {u.isActive ? "Deactivate" : "Activate"}
                    </button>}
                    {u.deletedAt && <button
                      type="button"
                      onClick={() => { setDeleteError(""); setDeleteTarget({ ...u, permanent: true }); }}
                      className="rounded-full bg-[#E11D2E]/15 text-[#FF6B76] px-3.5 py-1.5 text-xs cursor-pointer"
                    >
                      Delete permanently
                    </button>}
                    {!u.deletedAt && <button
                      type="button"
                      onClick={() => { setDeleteError(""); setDeleteTarget(u); }}
                      className="rounded-full bg-[#E11D2E]/15 text-[#FF6B76] px-3.5 py-1.5 text-xs cursor-pointer"
                    >
                      Delete
                    </button>}
                  </div>
                </div>
              ))}
            </div>

            {usersData.pagination?.totalPages > 1 && (
              <div className="mt-6 flex items-center justify-end gap-2 text-xs">
                <button
                  type="button"
                  disabled={usersData.pagination.currentPage <= 1}
                  onClick={() =>
                    setUserFilter((prev) => ({
                      ...prev,
                      page: prev.page - 1,
                    }))
                  }
                  className="rounded-full border border-[var(--hairline)] px-4 py-1.5 ui-ink disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <span className="ui-muted">
                  Page {usersData.pagination.currentPage} of{" "}
                  {usersData.pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={
                    usersData.pagination.currentPage >=
                    usersData.pagination.totalPages
                  }
                  onClick={() =>
                    setUserFilter((prev) => ({
                      ...prev,
                      page: prev.page + 1,
                    }))
                  }
                  className="rounded-full border border-[var(--hairline)] px-4 py-1.5 ui-ink disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      <DeleteUserDialog user={deleteTarget} busy={deletingUser} error={deleteError}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && handleDeleteUser(deleteTarget._id)} />
    </div>
  );
}
