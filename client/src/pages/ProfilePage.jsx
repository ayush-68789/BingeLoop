import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSiteContent } from "../context/SiteContentContext.jsx";
import { useScrollReveal } from "../hooks/useScrollReveal.js";

export default function ProfilePage() {
  const { copy, preview } = useSiteContent();
  const { user, setUser, isAuthenticated, isLoading, authorizedFetch, logout } =
    useAuth();

  const [activeTab, setActiveTab] = useState("watchlist");
  const [watchlist, setWatchlist] = useState([]);
  const [watchHistory, setWatchHistory] = useState([]);
  const [downloadHistory, setDownloadHistory] = useState([]);
  const [banner, setBanner] = useState({ type: "", text: "" });

  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
  });

  useScrollReveal(".scroll-3d", [activeTab, isAuthenticated]);

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || "", email: user.email || "" });
    }
  }, [user]);

  const loadLibrary = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [wlRes, whRes, dhRes] = await Promise.all([
        authorizedFetch("/api/watchlist"),
        authorizedFetch("/api/watch-history"),
        authorizedFetch("/api/download-history"),
      ]);
      if (wlRes.ok) setWatchlist((await wlRes.json()).data || []);
      if (whRes.ok) setWatchHistory((await whRes.json()).data || []);
      if (dhRes.ok) setDownloadHistory((await dhRes.json()).data || []);
    } catch {
      // Ignore transient load error
    }
  }, [isAuthenticated, authorizedFetch]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  if (isLoading) {
    return (
      <div className="auth-page flex items-center justify-center">
        <div className="mono-index">Loading your library...</div>
      </div>
    );
  }

  if (!isAuthenticated && !preview) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: "/profile", message: "Sign in to view your library." }}
      />
    );
  }

  const removeWatchlist = async (movieId) => {
    if (preview) return;
    const res = await authorizedFetch(`/api/watchlist/${movieId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setWatchlist((prev) =>
        prev.filter((item) => item.movie?._id !== movieId)
      );
      setBanner({ type: "success", text: "Removed from watchlist." });
    }
  };

  const removeWatchHistory = async (movieId) => {
    if (preview) return;
    const res = await authorizedFetch(`/api/watch-history/${movieId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setWatchHistory((prev) =>
        prev.filter((item) => item.movie?._id !== movieId)
      );
      setBanner({ type: "success", text: "Removed from watch history." });
    }
  };

  const removeDownloadHistory = async (id) => {
    if (preview) return;
    const res = await authorizedFetch(`/api/download-history/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setDownloadHistory((prev) => prev.filter((item) => item._id !== id));
      setBanner({ type: "success", text: "Download entry deleted." });
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setBanner({ type: "", text: "" });
    const res = await authorizedFetch("/api/users/profile", {
      method: "PATCH",
      body: JSON.stringify(profileForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({
        type: "error",
        text: data?.errors?.[0] || data?.message || "Update failed",
      });
      return;
    }
    setUser((prev) => ({ ...prev, ...data.data }));
    setBanner({ type: "success", text: "Profile updated." });
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setBanner({ type: "", text: "" });
    const res = await authorizedFetch("/api/users/profile/change-password", {
      method: "PATCH",
      body: JSON.stringify(passwordForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({
        type: "error",
        text: data?.errors?.[0] || data?.message || "Password change failed",
      });
      return;
    }
    setPasswordForm({ currentPassword: "", newPassword: "" });
    await logout();
  };

  return (
    <div className="browse-page pb-20">
      <Navbar showCatalogControls={false} />

      <div className="w-full px-6 sm:px-10 lg:px-14 pt-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hairline)] pb-6">
          <div>
            <span className="mono-index">{copy.profileLabel}</span>
            <h1 className="display-font text-3xl sm:text-5xl ui-ink mt-1">
              {user?.name || "Profile"}
            </h1>
            <p className="text-xs ui-muted mt-1">{user?.email || ""}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              ["watchlist", `Watchlist (${watchlist.length})`],
              ["watch-history", `Watch History (${watchHistory.length})`],
              ["downloads", `Downloads (${downloadHistory.length})`],
              ["settings", "Account Settings"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`filter-tab${activeTab === key ? " is-active" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {banner.text && (
          <div
            className={`rounded-xl px-4 py-3 text-xs border ${
              banner.type === "error"
                ? "border-[#E11D2E] bg-[#E11D2E]/15 text-[#FF6B76]"
                : "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
            }`}
          >
            {banner.text}
          </div>
        )}

        {activeTab === "watchlist" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {watchlist.length === 0 ? (
              <p className="text-sm ui-muted">Your watchlist is empty.</p>
            ) : (
              watchlist.map((entry) => (
                <div
                  key={entry._id}
                  className="ui-surface border rounded-[20px] p-5 flex items-center justify-between gap-3 scroll-3d"
                >
                  <div>
                    <div className="font-medium ui-ink">
                      {entry.movie?.title}
                    </div>
                    <div className="text-xs ui-muted">
                      {entry.movie?.releaseYear} &bull; {entry.movie?.language}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeWatchlist(entry.movie._id)}
                    className="rounded-full bg-[#E11D2E]/15 text-[#FF6B76] px-3 py-1 text-xs cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "watch-history" && (
          <div className="space-y-3">
            {watchHistory.length === 0 ? (
              <p className="text-sm ui-muted">No watch history recorded yet.</p>
            ) : (
              watchHistory.map((entry) => (
                <div
                  key={entry._id}
                  className="ui-surface border rounded-[20px] p-5 flex items-center justify-between gap-4 scroll-3d"
                >
                  <div>
                    <div className="font-medium ui-ink">
                      {entry.movie?.title}
                    </div>
                    <div className="text-xs ui-muted">
                      Progress: {entry.progress}%{" "}
                      {entry.completed ? "• Completed" : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeWatchHistory(entry.movie._id)}
                    className="rounded-full bg-[#E11D2E]/15 text-[#FF6B76] px-3 py-1 text-xs cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "downloads" && (
          <div className="space-y-3">
            {downloadHistory.length === 0 ? (
              <p className="text-sm ui-muted">No download clicks recorded yet.</p>
            ) : (
              downloadHistory.map((entry) => (
                <div
                  key={entry._id}
                  className="ui-surface border rounded-[20px] p-5 flex items-center justify-between gap-4 scroll-3d"
                >
                  <div>
                    <div className="font-medium ui-ink">
                      {entry.movie?.title}
                    </div>
                    <div className="text-xs ui-muted">
                      {new Date(entry.downloadedAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeDownloadHistory(entry._id)}
                    className="rounded-full bg-[#E11D2E]/15 text-[#FF6B76] px-3 py-1 text-xs cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "settings" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <form
              onSubmit={handleUpdateProfile}
              className="ui-surface border rounded-[20px] p-6 space-y-4 scroll-3d"
            >
              <span className="mono-index">Profile</span>
              <h2 className="display-font text-2xl ui-ink">Update Details</h2>
              <input
                required
                minLength={2}
                maxLength={80}
                value={profileForm.name}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, name: e.target.value })
                }
                placeholder="Name"
                className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 text-sm ui-ink"
              />
              <input
                required
                type="email"
                value={profileForm.email}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, email: e.target.value })
                }
                placeholder="Email"
                className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 text-sm ui-ink"
              />
              <button
                type="submit"
                className="rounded-full ui-btn-accent px-6 py-2.5 text-xs font-medium cursor-pointer"
              >
                Save Profile
              </button>
            </form>

            <form
              onSubmit={handleChangePassword}
              className="ui-surface border rounded-[20px] p-6 space-y-4 scroll-3d"
            >
              <span className="mono-index">Security</span>
              <h2 className="display-font text-2xl ui-ink">Change Password</h2>
              <input
                required
                type="password"
                minLength={8}
                maxLength={128}
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm({
                    ...passwordForm,
                    currentPassword: e.target.value,
                  })
                }
                placeholder="Current password"
                className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 text-sm ui-ink"
              />
              <input
                required
                type="password"
                minLength={8}
                maxLength={128}
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm({
                    ...passwordForm,
                    newPassword: e.target.value,
                  })
                }
                placeholder="New password (min 8 chars)"
                className="w-full rounded-xl bg-[var(--bg-alabaster)] border border-[var(--hairline)] px-4 py-2.5 text-sm ui-ink"
              />
              <button
                type="submit"
                className="rounded-full ui-btn-accent px-6 py-2.5 text-xs font-medium cursor-pointer"
              >
                Update Password
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
