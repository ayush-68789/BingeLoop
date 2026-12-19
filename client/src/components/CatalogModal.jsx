import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function CatalogModal({ isOpen, mode, onClose }) {
  const [movies, setMovies] = useState([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    setStatus("Loading catalog...");
    setMovies([]);
    fetch("/api/movies?limit=12", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Catalog unavailable");
        return response.json();
      })
      .then((data) => {
        setMovies(data.data || []);
        setStatus(data.data?.length ? "" : "No titles available yet.");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setStatus("Unable to load the catalog.");
      });
    return () => controller.abort();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  return (
    <div className="modal-backdrop is-open" role="dialog" aria-modal="true"
      aria-labelledby="modal-heading"
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="modal-panel">
        <div className="modal-top">
          <div>
            <span className="mono-label">Live catalog</span>
            <h3 id="modal-heading" className="modal-heading">Featured Movies &amp; Series</h3>
          </div>
          <button type="button" onClick={onClose} className="modal-close" aria-label="Close">&times;</button>
        </div>
        <div className="title-list">
          {movies.map((movie) => (
            <div className="title-row" key={movie._id}>
              <div>
                <div className="title-name">{movie.title}</div>
                <div className="title-meta">{movie.releaseYear} · {movie.duration} min · {movie.language}</div>
              </div>
              <Link to={`/movies/${movie._id}`} onClick={onClose} className="mini-btn primary">
                View title
              </Link>
            </div>
          ))}
        </div>
        {status && <div className="status-banner is-visible" role="status">{status}</div>}
      </div>
    </div>
  );
}
