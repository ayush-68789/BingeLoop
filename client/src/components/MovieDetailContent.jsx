import { Link } from "react-router-dom";
import "../styles/movie-detail.css";

function DetailIcon({ type }) {
  const paths = {
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
    watch: <path d="m8 5 11 7-11 7z" />,
    download: <><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M4 16v4h16v-4" /></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[type]}</svg>;
}

export default function MovieDetailContent({ movie, onTrack, preview = false }) {
  return (
        <div className={preview ? "movie-detail-preview" : undefined}>
          <section className={`movie-detail-hero${movie.backdrop ? " has-backdrop" : ""}`}>
            {movie.backdrop && <img className="movie-detail-backdrop" src={movie.backdrop} alt="" />}
            <div className="movie-detail-hero-shade" />
            <div className="movie-detail-content">
              {movie.poster && <img className="movie-detail-poster" src={movie.poster} alt={`${movie.title} poster`} />}
              {preview && !movie.poster && <div className="movie-detail-poster movie-detail-placeholder">Poster preview</div>}
              <div className="movie-detail-intro">
                <h1>{movie.title || (preview ? "Movie title" : "")}</h1>
                <div className="movie-detail-meta">
                  <span>{movie.releaseYear}</span><span>{movie.duration} min</span><span>{movie.language}</span>
                  {(movie.quality || []).map((quality) => <span key={quality}>{quality}</span>)}
                </div>
                <p>{movie.description}</p>
                <div className="movie-detail-tags">
                  {(movie.categories || []).map((category) => (
                    <Link key={category._id} to={`/browse?category=${category._id}`} onClick={preview ? (event) => event.preventDefault() : undefined}>{category.name}</Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
          <div className="movie-detail-body">
            <section className="movie-detail-panel movie-detail-information">
              <div className="movie-detail-section-heading">
                <span className="movie-detail-icon"><DetailIcon type="info" /></span>
                <h2>Movie information</h2>
              </div>
              <dl className="movie-detail-facts">
                <div><dt>Director</dt><dd>{movie.director || "Not listed"}</dd></div>
                <div><dt>Cast</dt><dd>{movie.cast?.join(", ") || "Not listed"}</dd></div>
                <div><dt>Language</dt><dd>{movie.language || "Not listed"}</dd></div>
                <div><dt>Runtime</dt><dd>{movie.duration ? `${movie.duration} min` : "Not listed"}</dd></div>
              </dl>
            </section>
            <div className="movie-detail-options">
            {[["Watch options", movie.streamingLinks || [], "watch"], ["Download options", movie.downloadLinks || [], "download"]]
              .map(([title, links, type]) => (
                <section key={type} className="movie-detail-panel">
                  <div className="movie-detail-section-heading">
                    <span className="movie-detail-icon"><DetailIcon type={type} /></span>
                    <h2>{title}</h2>
                  </div>
                  {links.length ? <div className="movie-detail-links">
                    {links.map((link) => (
                      <a key={link._id} href={link.url} target="_blank" rel="noopener noreferrer" onClick={(event) => { if (preview) event.preventDefault(); else onTrack?.(type); }}>
                        <span className="movie-detail-provider">{link.provider}<small>{link.quality || "Available"}</small></span>
                        <span className="movie-detail-arrow" aria-hidden="true">↗</span>
                      </a>
                    ))}
                  </div> : <p className="movie-detail-empty">No {type === "watch" ? "watch" : "download"} sources available.</p>}
                </section>
              ))}
            </div>
          </div>
        </div>
 
  );
}
