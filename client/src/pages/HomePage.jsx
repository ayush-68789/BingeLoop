import { useEffect, useRef, useState } from "react";
import { useSiteContent } from "../context/SiteContentContext.jsx";
import CatalogModal from "../components/CatalogModal.jsx";
import { BingeLoopLogo } from "../components/Navbar.jsx";
import { useScrollReveal } from "../hooks/useScrollReveal.js";


function ArrowUpRightIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="7" y1="17" x2="17" y2="7" />
      <polyline points="7 7 17 7 17 17" />
    </svg>
  );
}

export default function HomePage({ onStartWatching }) {
  const videoRef = useRef(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const { homeVideoUrl: videoUrl, copy, design } = useSiteContent();
  const [modalState, setModalState] = useState({ isOpen: false, mode: "all" });

  // Ensure background film loop always starts reliably
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const tryPlay = () => {
      video.muted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }
    };

    tryPlay();
    video.addEventListener("canplay", tryPlay, { once: true });
    window.addEventListener("load", tryPlay);

    return () => {
      video.removeEventListener("canplay", tryPlay);
      window.removeEventListener("load", tryPlay);
    };
  }, [videoUrl]);

  useEffect(() => setVideoFailed(false), [videoUrl]);

  useScrollReveal(".reveal");

  const openCatalogModal = (mode) => {
    setModalState({ isOpen: true, mode });
  };

  const closeCatalogModal = () => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleStartWatching = () => {
    if (typeof onStartWatching === "function") {
      onStartWatching();
      return;
    }
    openCatalogModal("all");
  };

  return (
    <div className="visitor-home">
      {/* Full-bleed background film */}
      {videoUrl && !videoFailed && <video
        ref={videoRef}
        id="bg-film"
        className="bg-video"
        src={videoUrl}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        onError={() => setVideoFailed(true)}
        aria-hidden="true"
      />}

      {/* Two fixed legibility layers over the film */}
      <div className="scrim" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />

      <div className="page-shell">
        {/* Centered Top Navigation (No logo in nav) */}
        <header className="top-nav">
          <div className="home-nav-logo"><BingeLoopLogo to="/" /></div>
          <nav className="nav-row" aria-label="Primary">
            <a
              href="#how-it-works"
              className="nav-link rise"
              style={{ animationDelay: "0ms" }}
            >
              Our promise
            </a>
            <a
              href="#how-it-works"
              className="nav-link rise"
              style={{ animationDelay: "70ms" }}
            >
              Movies
            </a>
            <a
              href="#how-it-works"
              className="nav-link rise"
              style={{ animationDelay: "140ms" }}
            >
              Web series
            </a>
            <a
              href="#quote"
              className="nav-link rise"
              style={{ animationDelay: "210ms" }}
            >
              Direct save
            </a>
            <a
              href="#closing"
              className="nav-link rise"
              style={{ animationDelay: "290ms" }}
            >
              Catalog
            </a>
          </nav>
        </header>

        {/* Screen 1: 100vh Asymmetric Hero */}
        <main>
          <section className={`hero hero-layout-${design.heroLayout}`} aria-label="BingeLoop Hero">
            <h1 className="hero-wordmark rise" style={{ animationDelay: "400ms" }}>
              BingeLoop<sup>*</sup>
            </h1>

            <div className="hero-aside">
              <p className="hero-sub rise" style={{ animationDelay: "560ms" }}>
                {copy.homeIntro}
              </p>

              <button
                type="button"
                onClick={handleStartWatching}
                className="cta-pill rise"
                style={{ animationDelay: "700ms" }}
              >
                <span>Start watching</span>
                <span className="cta-circle" aria-hidden="true">
                  <ArrowUpRightIcon />
                </span>
              </button>
            </div>
          </section>

          {/* Below the Fold */}
          <div className="below-fold">
            {/* Section 1: Three-Card "What it is" Grid */}
            {design.showIntroduction && <section id="how-it-works" className="section-wrap">
              <div className="section-header reveal">
                <span className="mono-label">00 / Pure playback</span>
                <h2 className="section-heading">{copy.introHeading}</h2>
                <p className="section-lead">
                  Every movie and season on BingeLoop opens directly on our
                  servers. No pop-up traps, no countdown timers, no third-party
                  link shorteners.
                </p>
              </div>

              <div className="cards-grid">
                <article className="pillar-card reveal">
                  <span className="mono-label">01</span>
                  <div>
                    <h3 className="card-title">Instant stream</h3>
                    <p className="card-copy">
                      Press play and watch in 1080p or 4K HDR immediately — zero
                      pre-roll ads and zero mid-episode interruptions.
                    </p>
                    <button
                      type="button"
                      onClick={() => openCatalogModal("stream")}
                      className="card-action"
                    >
                      Open player &rarr;
                    </button>
                  </div>
                </article>

                <article className="pillar-card reveal">
                  <span className="mono-label">02</span>
                  <div>
                    <h3 className="card-title">Direct save</h3>
                    <p className="card-copy">
                      One click starts your MP4 or MKV file transfer straight
                      from our CDN — never routed through external ad pages.
                    </p>
                    <button
                      type="button"
                      onClick={() => openCatalogModal("download")}
                      className="card-action"
                    >
                      Browse files &rarr;
                    </button>
                  </div>
                </article>

                <article className="pillar-card reveal">
                  <span className="mono-label">03</span>
                  <div>
                    <h3 className="card-title">Full archive</h3>
                    <p className="card-copy">
                      Complete web series seasons, feature films, and clean
                      subtitle tracks organized in one distraction-free catalog.
                    </p>
                    <button
                      type="button"
                      onClick={() => openCatalogModal("all")}
                      className="card-action"
                    >
                      Explore titles &rarr;
                    </button>
                  </div>
                </article>
              </div>
            </section>}

            {/* Section 2: Full-Width Pull-Quote Band */}
            {design.showClosing && <section id="quote" className="quote-band">
              <div className="quote-inner reveal">
                <blockquote className="quote-text">
                  “I came to download one episode without pop-ups. I stayed
                  because every movie plays the second you click it.”
                </blockquote>
              </div>
            </section>}

            {/* Section 3: Closing CTA + Footer */}
            <section id="closing" className="closing-section">
              <div className="reveal">
                {design.showClosing && <><h2 className="closing-heading">{copy.closingHeading}</h2>
                <button
                  type="button"
                  onClick={() => openCatalogModal("all")}
                  className="cta-pill"
                >
                  <span>Explore the library</span>
                  <span className="cta-circle" aria-hidden="true">
                    <ArrowUpRightIcon />
                  </span>
                </button></>}
              </div>

              <footer className="footer-bar">
                <span className="footer-mark">BingeLoop*</span>
                <span>&copy; 2026 BingeLoop. No ads. No redirects.</span>
                <div className="footer-links">

                  <a href="#how-it-works">Movies</a>
                  <a href="#how-it-works">Series</a>
                  <button
                    type="button"
                    className="footer-link-btn"
                    onClick={() => openCatalogModal("all")}
                  >
                    Direct Index
                  </button>
                </div>
              </footer>
            </section>
          </div>
        </main>
      </div>

      {/* Minimal Direct Watch & 1-Click Download Modal */}
      <CatalogModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        onClose={closeCatalogModal}
      />
    </div>
  );
}
