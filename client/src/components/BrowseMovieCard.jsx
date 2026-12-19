import { Link } from "react-router-dom";

const accents = [
  "linear-gradient(135deg, #111115 0%, #6B111B 100%)",
  "linear-gradient(135deg, #141418 0%, #3B1218 100%)",
  "linear-gradient(135deg, #0E0E12 0%, #8A1420 100%)",
  "linear-gradient(135deg, #181012 0%, #4E0D15 100%)",
  "linear-gradient(135deg, #0B0B0D 0%, #52101A 100%)",
  "linear-gradient(135deg, #121216 0%, #7C1522 100%)",
];

export default function BrowseMovieCard({ movie, index, saved, onView, onDownload, onWatchlist }) {
  const quality = movie.quality?.includes("2160p") ? "4K HDR" : movie.quality?.[0] || "1080p";
  return (
    <article className="poster-card scroll-3d" style={{ background: accents[index % accents.length] }}>
      <Link className="poster-card-link" to={`/movies/${movie._id}`} aria-label={`View ${movie.title}`} />
      {movie.poster ? <img src={movie.poster} alt="" loading="lazy" className="poster-card-image" />
        : <div className="poster-card-placeholder" aria-hidden="true" />}
      <div className="poster-card-bottom">
        <div className="poster-card-top"><span>{movie.categories?.[0]?.name || "Cinema"}</span><span>{quality}</span></div>
        <h3>{movie.title}</h3>
        <p>{movie.releaseYear} · {movie.duration} min · {movie.language}</p>
        <div className="poster-card-actions">
          <button type="button" className="poster-view-button" onClick={() => onView(movie)}>View</button>
          <button type="button" onClick={() => onDownload(movie)}>Save</button>
          <button type="button" onClick={() => onWatchlist(movie)}>{saved ? "Saved" : "+ List"}</button>
        </div>
      </div>
    </article>
  );
}
