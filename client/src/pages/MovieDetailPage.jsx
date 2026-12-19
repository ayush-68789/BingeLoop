import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import MovieDetailContent from "../components/MovieDetailContent.jsx";
import { useSiteContent, applyMovieDraft } from "../context/SiteContentContext.jsx";

export default function MovieDetailPage() {
  const { id } = useParams();
  const { preview, movie: draft } = useSiteContent();
  const [movie, setMovie] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    setMovie(null);
    fetch(`/api/movies/${id}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Movie unavailable");
        return response.json();
      })
      .then((result) => {
        setMovie(result.data);
        setStatus("ready");
        if (!preview) fetch("/api/analytics/events", {
          method: "POST", credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "view", movie: id }),
        }).catch(() => {});
      })
      .catch((error) => { if (error.name !== "AbortError") setStatus("error"); });
    return () => controller.abort();
  }, [id, preview]);

  const track = (type) => {
    if (preview) return;
    fetch("/api/analytics/events", {
      method: "POST", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, movie: id }),
    }).catch(() => {});
  };

  return (
    <div className="movie-detail-page">
      <header className="movie-detail-nav">
        <Link to="/" className="movie-detail-brand">BingeLoop</Link>
        <Link to="/browse">← Browse catalog</Link>
      </header>
      {status === "loading" && <p className="movie-detail-message">Loading movie...</p>}
      {status === "error" && <p className="movie-detail-message">This movie is unavailable.</p>}
      {movie && (
        <MovieDetailContent movie={applyMovieDraft(movie, draft)} onTrack={track} preview={preview} />     )}
    </div>
  );
}
