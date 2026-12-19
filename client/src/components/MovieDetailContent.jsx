import { Link } from "react-router-dom";
import "../styles/movie-detail.css";

export default function MovieDetailContent({ movie, onTrack, preview = false }) {
  return (
        <div>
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
            <section>
              <h2>Movie information</h2>
              <dl>
                <div><dt>Director</dt><dd>{movie.director || "Not listed"}</dd></div>
                <div><dt>Cast</dt><dd>{movie.cast?.join(", ") || "Not listed"}</dd></div>
              </dl>
            </section>
            {[["Watch options", movie.streamingLinks || [], "watch"], ["Download options", movie.downloadLinks || [], "download"]]
              .map(([title, links, type]) => (
                <section key={type}>
                  <h2>{title}</h2>
                  {links.length ? <div className="movie-detail-links">
                    {links.map((link) => (
                      <a key={link._id} href={link.url} target="_blank" rel="noopener noreferrer" onClick={(event) => { if (preview) event.preventDefault(); else onTrack?.(type); }}>
                        <span>{link.provider}</span><span>{link.quality || "Available"} ↗</span>
                      </a>
                    ))}
                  </div> : <p className="ui-muted">No sources available.</p>}
                </section>
              ))}
          </div>
        </div>
 
  );
}
