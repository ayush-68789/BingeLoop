import { useCallback, useEffect, useRef, useState } from "react";
import { useSiteContent, applyMovieDraft } from "../context/SiteContentContext.jsx";
import CatalogSections from "../components/CatalogSections.jsx";
import BrowseMovieCard from "../components/BrowseMovieCard.jsx";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useScrollReveal } from "../hooks/useScrollReveal.js";

export default function BrowsePage() {
  const siteContent = useSiteContent();
  const { isAuthenticated, authorizedFetch } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const stageCardRef = useRef(null);

  const [rawMovies, setMovies] = useState([]);
  const movies = rawMovies.map((movie) => applyMovieDraft(movie, siteContent.movie));
  const [categories, setCategories] = useState([]);
  const [trending, setTrending] = useState([]);
  const [watchlistIds, setWatchlistIds] = useState(new Set());
  const [loadingMovies, setLoadingMovies] = useState(true);
  const [catalogError, setCatalogError] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get("category") || "");
  const [selectedQuality, setSelectedQuality] = useState("");
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("search") || "");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [watchModal, setWatchModal] = useState(null);
  const [downloadModal, setDownloadModal] = useState(null);
  const [downloadProgress, setDownloadProgress] = useState(0);

  useScrollReveal(".scroll-3d", [
    movies.length,
    selectedCategory,
    selectedQuality,
    searchQuery,
    page,
  ]);

  // Subtle 3D tilt on Hero Showcase Card
  useEffect(() => {
    const stageCard = stageCardRef.current;
    if (!stageCard || !window.matchMedia("(pointer: fine)").matches) return;

    const handleMove = (e) => {
      const rect = stageCard.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      stageCard.style.transform = `rotateY(${(x * 7).toFixed(2)}deg) rotateX(${(-y * 6).toFixed(2)}deg)`;
    };

    const handleLeave = () => {
      stageCard.style.transform = "rotateY(0deg) rotateX(0deg)";
    };

    stageCard.addEventListener("mousemove", handleMove);
    stageCard.addEventListener("mouseleave", handleLeave);

    return () => {
      stageCard.removeEventListener("mousemove", handleMove);
      stageCard.removeEventListener("mouseleave", handleLeave);
    };
  }, []);

  // Escape key closes modals
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setWatchModal(null);
        setDownloadModal(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Load categories & daily trending
  useEffect(() => {
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((d) => setCategories(d.data || []))
      .catch(() => {});

    fetch("/api/trending/daily")
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((d) => setTrending(d.data || []))
      .catch(() => {});
  }, []);

  // Load user's watchlist IDs when authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      setWatchlistIds(new Set());
      return;
    }
    authorizedFetch("/api/watchlist")
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((d) => {
        const ids = new Set(
          (d.data || []).map((entry) => entry.movie?._id).filter(Boolean)
        );
        setWatchlistIds(ids);
      })
      .catch(() => {});
  }, [isAuthenticated, authorizedFetch]);

  // Load movies from backend API
  useEffect(() => {
    let active = true;
    setLoadingMovies(true);

    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "12");
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    if (selectedCategory) params.set("category", selectedCategory);
    if (selectedQuality) params.set("quality", selectedQuality);

    fetch(`/api/movies?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("API error"))))
      .then((d) => {
        if (!active) return;
        const list = d.data || [];
        setMovies(list);
        setCatalogError(false);
        setTotalPages(d.totalPages || 1);
      })
      .catch(() => {
        if (!active) return;
        setMovies([]);
        setCatalogError(true);
        setTotalPages(1);
      })
      .finally(() => {
        if (active) setLoadingMovies(false);
      });

    return () => {
      active = false;
    };
  }, [searchQuery, selectedCategory, selectedQuality, page]);

  // Animated download progress timer
  useEffect(() => {
    if (!downloadModal) return;
    setDownloadProgress(0);
    const timer = setInterval(() => {
      setDownloadProgress((prev) => {
        if (prev + 10 >= 100) {
          clearInterval(timer);
          return 100;
        }
        return prev + 10;
      });
    }, 100);

    return () => clearInterval(timer);
  }, [downloadModal]);

  const recordAnalyticsEvent = useCallback(
    async (type, movieId) => {
      if (!movieId || siteContent.preview) return;
      try {
        if (isAuthenticated) {
          await authorizedFetch("/api/analytics/events/authenticated", {
            method: "POST",
            body: JSON.stringify({ type, movie: movieId }),
          });
        } else {
          await fetch("/api/analytics/events", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ type, movie: movieId }),
          });
        }
      } catch {
        // Non-blocking analytics
      }
    },
    [isAuthenticated, authorizedFetch, siteContent.preview]
  );

  const handleWatchClick = async (movie) => {
    const target = movie || movies[0];
    if (!target?._id) return;

    try {
      const res = await fetch(`/api/movies/${target._id}`);
      const detail = res.ok ? (await res.json()).data : target;
      setWatchModal({
        ...detail,
        activeLinkIndex: 0,
      });
      recordAnalyticsEvent("watch", detail._id);
      if (isAuthenticated) {
        authorizedFetch("/api/watch-history", {
          method: "POST",
          body: JSON.stringify({ movieId: detail._id, progress: 10 }),
        }).catch(() => {});
      }
    } catch {
      setWatchModal({ ...target, streamingLinks: [], activeLinkIndex: 0 });
    }
  };

  const handleViewClick = (movie) => navigate(`/movies/${movie._id}`);
  const renderMovieCard = (movie, index) => (
    <BrowseMovieCard key={movie._id} movie={movie} index={index} saved={watchlistIds.has(movie._id)}
      onView={handleViewClick} onDownload={handleDownloadClick} onWatchlist={handleToggleWatchlist} />
  );

  const handleDownloadClick = async (movie) => {
    const target = movie || movies[0];
    if (!target?._id) return;
    if (!isAuthenticated) {
      navigate("/login", {
        state: {
          from: "/browse",
          message: `Sign in to download "${target.title}" directly from BingeLoop.`,
        },
      });
      return;
    }


    try {
      const res = await fetch(`/api/movies/${target._id}`);
      const detail = res.ok ? (await res.json()).data : target;
      setDownloadModal(detail);
      recordAnalyticsEvent("download", detail._id);
      authorizedFetch("/api/download-history", {
        method: "POST",
        body: JSON.stringify({ movieId: detail._id }),
      }).catch(() => {});
    } catch {
      setDownloadModal({ ...target, downloadLinks: [] });
    }
  };

  const handleToggleWatchlist = async (movie) => {
    if (siteContent.preview) return;
    if (!isAuthenticated) {
      navigate("/login", {
        state: {
          from: "/browse",
          message: "Sign in to save titles to your watchlist.",
        },
      });
      return;
    }

    const inList = watchlistIds.has(movie._id);
    if (inList) {
      const res = await authorizedFetch(`/api/watchlist/${movie._id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setWatchlistIds((prev) => {
          const next = new Set(prev);
          next.delete(movie._id);
          return next;
        });
      }
    } else {
      const res = await authorizedFetch("/api/watchlist", {
        method: "POST",
        body: JSON.stringify({ movieId: movie._id }),
      });
      if (res.ok) {
        setWatchlistIds((prev) => new Set(prev).add(movie._id));
      }
    }
  };

  const featuredMovie = movies[0] || {};

  const downloadStatusText =
    downloadProgress === 0
      ? "Connecting to direct CDN..."
      : downloadProgress >= 100
        ? "Direct transfer ready — zero redirects."
        : "Preparing direct download links...";

  return (
    <div className="browse-page">
      <Navbar
        searchValue={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(1);
        }}
        onNavFilter={() => {
          setSelectedCategory("");
          setSelectedQuality("");
        }}
        onWatchNow={() => handleWatchClick(featuredMovie)}
      />

      {/* Hero Section */}
      <section className="w-full px-6 sm:px-10 lg:px-14 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="mono-index">
              Direct Cinema Library &bull; 1080p &amp; 4K HDR
            </div>

            <h1 className="display-font text-4xl sm:text-6xl lg:text-[68px] leading-[0.98] ui-ink">
              {siteContent.copy.browseHeading.split("\n").map((line, index) => <span key={index} className="block">{line}</span>)}
            </h1>

            <p className="text-base sm:text-lg ui-muted leading-relaxed max-w-xl">
              Stream full seasons online or save direct MP4 and MKV files in one
              click. Every title opens straight from our servers without pop-up
              traps or countdown pages.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a href="#catalog" className="pill-cta">
                <span>Browse Library</span>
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
              </a>

            </div>
          </div>

          <div className="lg:col-span-6 stage-perspective">
            <div
              ref={stageCardRef}
              id="hero-stage-card"
              className="stage-card ui-surface border rounded-[24px] p-4 sm:p-5 shadow-[0_24px_48px_-28px_rgba(0,0,0,0.45)]"
            >
              <div className="featured-artwork relative rounded-[16px] overflow-hidden bg-[#111114] flex flex-col justify-between p-5 sm:p-6 text-white">
                {!(featuredMovie.backdrop || featuredMovie.poster) && (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#0F0F13] via-[#240B10] to-[#6B111B]" />
                )}
                {(featuredMovie.backdrop || featuredMovie.poster) && (
                  <img
                    src={featuredMovie.backdrop || featuredMovie.poster}
                    alt=""
                    className={`featured-artwork-image${featuredMovie.backdrop ? "" : " featured-artwork-poster"}`}
                    onError={(event) => {
                      if (featuredMovie.poster && event.currentTarget.getAttribute("src") !== featuredMovie.poster) {
                        event.currentTarget.src = featuredMovie.poster;
                        event.currentTarget.classList.add("featured-artwork-poster");
                      }
                    }}
                  />
                )}
                <div className="featured-artwork-shade" aria-hidden="true" />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#E11D2E]/90 px-3 py-1 text-[11px] font-medium tracking-wide uppercase">
                    {featuredMovie.releaseYear ? `Featured title • ${featuredMovie.releaseYear}` : "Catalog"}
                  </span>
                  <span className="font-mono text-[11px] text-white/75">
                    {(featuredMovie.quality || []).join(" • ")}
                  </span>
                </div>

                <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <h2 className="display-font text-2xl sm:text-3xl text-white">
                      {featuredMovie.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-white/75 mt-1">
                      {featuredMovie.duration} min &bull; {featuredMovie.language}{" "}
                      &bull; Direct Stream Ready
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {featuredMovie._id && (
                      <Link to={`/movies/${featuredMovie._id}`}
                        className="rounded-full bg-white text-[#111111] text-xs font-semibold px-5 py-2.5 hover:bg-[#F7F6F2] transition-colors">
                        View
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 px-1 flex flex-wrap items-center justify-between gap-3 text-xs ui-muted">
                <div className="flex items-center gap-4">
                  <span className="font-medium ui-ink">Direct CDN Node</span>
                  <span>No pre-roll ads</span>
                  <span>Dual Audio + Subtitles</span>
                </div>
                <span className="mono-index">Ready in 0.2s</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Seamless 360-Degree Infinite Marquee */}
      <div className="marquee-wrapper" aria-label="BingeLoop Highlights">
        {[false, true].map((hidden, idx) => (
          <div className="marquee-track" aria-hidden={hidden} key={idx}>
            <span className="text-xs font-medium tracking-wide uppercase ui-ink">
              No Pop-Up Ads
            </span>
            <span className="text-[#E11D2E]">&bull;</span>
            <span className="text-xs font-medium tracking-wide uppercase ui-ink">
              Zero Redirect Chains
            </span>
            <span className="text-[#E11D2E]">&bull;</span>
            <span className="text-xs font-medium tracking-wide uppercase ui-ink">
              1-Click Direct MKV &amp; MP4 Save
            </span>
            <span className="text-[#E11D2E]">&bull;</span>
            <span className="text-xs font-medium tracking-wide uppercase ui-ink">
              4K HDR &amp; 1080p Instant Playback
            </span>
            <span className="text-[#E11D2E]">&bull;</span>
            <span className="text-xs font-medium tracking-wide uppercase ui-ink">
              Complete Web Series Packs
            </span>
            <span className="text-[#E11D2E]">&bull;</span>
          </div>
        ))}
      </div>

      {siteContent.design.showCatalog && (
        <div className="browse-managed-sections">
          <CatalogSections renderMovieCard={renderMovieCard} />
        </div>
      )}

      {/* Trending Today (from /api/trending/daily) */}
      {trending.length > 0 && (
        <section className="w-full px-6 sm:px-10 lg:px-14 pt-16">
          <div className="mb-6">
            <span className="mono-index">Live Rankings &bull; 24h</span>
            <h2 className="display-font text-2xl sm:text-3xl ui-ink mt-1">
              Trending Today
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
            {trending.slice(0, 5).map((item, idx) => (
              <button
                key={item._id}
                type="button"
                onClick={() => handleWatchClick(item)}
                className="text-left ui-surface border rounded-2xl p-4 hover:border-[#E11D2E] transition-colors cursor-pointer scroll-3d"
              >
                <span className="mono-index">#{idx + 1}</span>
                <div className="font-medium ui-ink mt-1 truncate">
                  {item.title}
                </div>
                <div className="text-xs ui-muted mt-1">
                  Score: {item.score}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Searchable full catalog */}
      <section
        id="catalog"
        className="w-full px-6 sm:px-10 lg:px-14 py-20 lg:py-24"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <h2 className="display-font text-3xl sm:text-5xl ui-ink mt-2">
              All Titles
            </h2>
          </div>

          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Catalog Filters"
          >
            <button
              type="button"
              className={`filter-tab${!selectedCategory && !selectedQuality ? " is-active" : ""}`}
              onClick={() => {
                setSelectedCategory("");
                setSelectedQuality("");
                setPage(1);
              }}
            >
              All Titles
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                className={`filter-tab${selectedCategory === cat._id ? " is-active" : ""}`}
                onClick={() => {
                  setSelectedCategory(cat._id);
                  setSelectedQuality("");
                  setPage(1);
                }}
              >
                {cat.name}
              </button>
            ))}
            <button
              type="button"
              className={`filter-tab${selectedQuality === "2160p" ? " is-active" : ""}`}
              onClick={() => {
                setSelectedQuality((prev) => (prev === "2160p" ? "" : "2160p"));
                setPage(1);
              }}
            >
              4K Ultra HD
            </button>
          </div>
        </div>

        {loadingMovies ? (
          <div className="py-14 text-center mono-index">Loading catalog...</div>
        ) : movies.length === 0 ? (
          <div className="col-span-full text-center py-14 ui-muted text-sm">
            {catalogError ? "Unable to load the catalog. Please try again." : "No titles match your filters."}
          </div>
        ) : (
          <div
            id="catalog-grid"
            className="browse-movie-grid"
          >
            {movies.map(renderMovieCard)}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-3 text-xs">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-full border border-[var(--hairline)] px-4 py-2 ui-ink disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <span className="ui-muted">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-full border border-[var(--hairline)] px-4 py-2 ui-ink disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </section>

      {/* Three-Column Editorial Pillar Grid */}
      <section
        id="pillars"
        className="w-full px-6 sm:px-10 lg:px-14 py-16 lg:py-20 border-t border-[var(--hairline)]"
      >
        <div className="max-w-2xl mb-12 scroll-3d">
          <span className="mono-index">02 / Built for Clarity</span>
          <h2 className="display-font text-3xl sm:text-5xl ui-ink mt-2">
            Cinema without the detours.
          </h2>
          <p className="ui-muted text-base mt-3 leading-relaxed">
            Every movie and season on BingeLoop opens directly on our servers—no
            link shorteners, no countdown timers, and no intrusive overlays.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="ui-surface border rounded-[20px] p-8 flex flex-col justify-between min-h-[220px] scroll-3d">
            <span className="mono-index">01</span>
            <div className="mt-8">
              <h3 className="display-font text-2xl ui-ink">Instant stream</h3>
              <p className="text-sm ui-muted leading-relaxed mt-2.5">
                Press play and watch in 1080p or 4K HDR immediately — zero
                pre-roll ads and zero mid-episode interruptions.
              </p>
            </div>
          </article>

          <article
            className="ui-surface border rounded-[20px] p-8 flex flex-col justify-between min-h-[220px] scroll-3d"
            style={{ transitionDelay: "80ms" }}
          >
            <span className="mono-index">02</span>
            <div className="mt-8">
              <h3 className="display-font text-2xl ui-ink">Direct save</h3>
              <p className="text-sm ui-muted leading-relaxed mt-2.5">
                One click starts your MP4 or MKV file transfer straight from our
                CDN — never routed through external ad pages.
              </p>
            </div>
          </article>

          <article
            className="ui-surface border rounded-[20px] p-8 flex flex-col justify-between min-h-[220px] scroll-3d"
            style={{ transitionDelay: "160ms" }}
          >
            <span className="mono-index">03</span>
            <div className="mt-8">
              <h3 className="display-font text-2xl ui-ink">Full archive</h3>
              <p className="text-sm ui-muted leading-relaxed mt-2.5">
                Complete web series seasons, feature films, and clean subtitle
                tracks organized in one distraction-free catalog.
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* Full-Width Editorial Pull-Quote Band */}
      <section className="border-y border-[var(--hairline)] ui-surface py-20 px-5 sm:px-8">
        <div className="max-w-4xl mx-auto text-center scroll-3d">
          <blockquote className="display-font text-2xl sm:text-4xl lg:text-[42px] leading-[1.16] ui-ink">
            “I came to download one episode without pop-ups. I stayed because
            every movie plays the second you click it.”
          </blockquote>
        </div>
      </section>

      {/* Clean Architectural Click-Path Comparison */}
      <section
        id="comparison"
        className="w-full px-6 sm:px-10 lg:px-14 py-20 lg:py-24"
      >
        <div className="max-w-2xl mb-12 scroll-3d">
          <span className="mono-index">03 / Direct Architecture</span>
          <h2 className="display-font text-3xl sm:text-5xl ui-ink mt-2">
            Why BingeLoop feels effortless.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="ui-surface border rounded-[20px] p-7 sm:p-8 scroll-3d">
            <div className="flex items-center justify-between pb-5 border-b border-[var(--hairline)]">
              <span className="font-medium text-base ui-muted">
                Typical Movie Sites
              </span>
              <span className="mono-index">4+ Detours</span>
            </div>
            <ol className="mt-6 space-y-4 text-sm ui-muted">
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--bg-alabaster)] border border-[var(--hairline)] flex items-center justify-center text-xs font-mono">
                  1
                </span>
                <span>Click play &rarr; opens 2 external betting tabs</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--bg-alabaster)] border border-[var(--hairline)] flex items-center justify-center text-xs font-mono">
                  2
                </span>
                <span>Wait through a 15-second link shortener timer</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--bg-alabaster)] border border-[var(--hairline)] flex items-center justify-center text-xs font-mono">
                  3
                </span>
                <span>Close fake “Verify Human” overlay banners</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--bg-alabaster)] border border-[var(--hairline)] flex items-center justify-center text-xs font-mono">
                  4
                </span>
                <span>Throttled mirror speed with broken subtitles</span>
              </li>
            </ol>
          </div>

          <div
            className="bg-[#180709] border border-[#E11D2E]/40 text-white rounded-[20px] p-7 sm:p-8 scroll-3d"
            style={{ transitionDelay: "90ms" }}
          >
            <div className="flex items-center justify-between pb-5 border-b border-white/15">
              <span className="font-medium text-base text-white">
                BingeLoop Direct
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#FF5A65]">
                1 Click
              </span>
            </div>
            <ol className="mt-6 space-y-4 text-sm text-white/85">
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-[#E11D2E] text-white flex items-center justify-center text-xs font-mono font-semibold">
                  1
                </span>
                <span>
                  Click Watch or Save &rarr; starts immediately on our CDN
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-white/15 text-white flex items-center justify-center text-xs font-mono">
                  &check;
                </span>
                <span>Zero pop-ups, zero redirects, zero third-party scripts</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-white/15 text-white flex items-center justify-center text-xs font-mono">
                  &check;
                </span>
                <span>Full-speed direct MKV / MP4 downloads</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-white/15 text-white flex items-center justify-center text-xs font-mono">
                  &check;
                </span>
                <span>Synced English &amp; regional SRT subtitles built in</span>
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* Closing CTA & Footer */}
      <footer className="border-t border-[var(--hairline)] ui-surface">
        <div className="w-full px-6 sm:px-10 lg:px-14 py-20 text-center scroll-3d">
          <h2 className="display-font text-4xl sm:text-6xl ui-ink mb-8">
            Watch without the noise.
          </h2>
          <a href="#catalog" className="pill-cta">
            <span>Explore Full Catalog</span>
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
          </a>
        </div>

        <div className="w-full px-6 sm:px-10 lg:px-14 py-8 border-t border-[var(--hairline)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs ui-muted">
          <span className="font-semibold ui-ink text-sm">BingeLoop</span>
          <span>&copy; 2026 BingeLoop. No ads. No redirects.</span>
          <div className="flex items-center gap-6">
            <a href="#catalog" className="hover:text-[#E11D2E]">
              Catalog
            </a>
            <a href="#pillars" className="hover:text-[#E11D2E]">
              How It Works
            </a>
            <a href="#comparison" className="hover:text-[#E11D2E]">
              Direct CDN
            </a>
          </div>
        </div>
      </footer>

      {/* Watch Modal */}
      {watchModal && (
        <div
          id="watch-modal"
          className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setWatchModal(null);
          }}
        >
          <div className="ui-surface border rounded-[24px] max-w-2xl w-full overflow-hidden shadow-2xl">
            <div className="bg-[#0B0B0E] aspect-video flex flex-col items-center justify-center text-white p-6 text-center relative">
              <span className="font-mono text-[11px] uppercase tracking-widest text-[#FF5A65] mb-2">
                Direct Stream &bull; Zero Ads
              </span>
              <h3 className="display-font text-3xl sm:text-4xl">
                {watchModal.title}
              </h3>
              <p className="text-xs text-white/65 mt-2">
                {watchModal.language || "English"} &bull; Subtitles On
              </p>

              {(watchModal.streamingLinks || []).length > 0 ? (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  {watchModal.streamingLinks.map((link, idx) => (
                    <a
                      key={link._id || idx}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-[#E11D2E] text-white text-xs font-medium px-4 py-2 hover:bg-[#C81020]"
                    >
                      Stream via {link.provider} · {link.quality || "Unspecified"} &rarr;
                    </a>
                  ))}
                </div>
              ) : (
                <div className="mt-6 w-2/3 h-1 bg-white/15 rounded-full overflow-hidden">
                  <div className="h-full w-1/3 bg-[#E11D2E] rounded-full" />
                </div>
              )}
            </div>
            <div className="p-5 flex items-center justify-between gap-4">
              <span className="text-xs ui-muted">
                Playing from BingeLoop Primary Node
              </span>
              <button
                type="button"
                onClick={() => setWatchModal(null)}
                className="rounded-full ui-btn-accent text-xs font-medium px-5 py-2 cursor-pointer"
              >
                Close Player
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Download Modal */}
      {downloadModal && (
        <div
          id="download-modal"
          className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDownloadModal(null);
          }}
        >
          <div className="ui-surface border rounded-[24px] max-w-md w-full p-6 sm:p-7 shadow-2xl">
            <span className="mono-index">1-Click Direct Transfer</span>
            <h3 className="display-font text-2xl ui-ink mt-1.5">
              {downloadModal.title}
            </h3>
            <p className="text-sm ui-muted mt-1">Direct CDN Link</p>

            <div className="mt-6">
              <div className="flex justify-between text-xs ui-muted mb-2">
                <span>{downloadStatusText}</span>
                <span className="font-mono ui-ink">{downloadProgress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[var(--bg-alabaster)] border border-[var(--hairline)] overflow-hidden">
                <div
                  className="h-full bg-[#E11D2E] transition-all duration-150"
                  style={{ width: `${downloadProgress}%` }}
                />
              </div>
            </div>

            {(downloadModal.downloadLinks || []).length > 0 && (
              <div className="mt-5 space-y-2">
                {downloadModal.downloadLinks.map((link, idx) => (
                  <a
                    key={link._id || idx}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-[var(--hairline)] px-4 py-2.5 text-xs ui-ink hover:border-[#E11D2E]"
                  >
                    <span>{link.provider} · {link.quality || "Unspecified"}</span>
                    <span className="text-[#E11D2E] font-medium">
                      Download &rarr;
                    </span>
                  </a>
                ))}
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setDownloadModal(null)}
                className="rounded-full border border-[var(--hairline)] ui-ink text-xs font-medium px-5 py-2 hover:border-[#E11D2E] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
