import { useEffect, useState } from "react";
import { useSiteContent, applyMovieDraft } from "../context/SiteContentContext.jsx";

export default function CatalogSections({ renderMovieCard }) {
  const { movie: draft, copy } = useSiteContent();
  const [catalogs, setCatalogs] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/catalogs", { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((result) => setCatalogs(result.data || []))
      .catch((error) => { if (error?.name !== "AbortError") setError(true); });
    return () => controller.abort();
  }, []);
  if (error) return <p className="home-catalog" role="status">Catalogs could not be loaded. Please refresh the page.</p>;
  if (!catalogs) return <p className="home-catalog" role="status">Loading catalogs...</p>;
  return catalogs.map((catalog) => {
    const title = catalog.mode === "featured" && catalog.usesDefaultTitle ? copy.catalogHeading : catalog.title;
    return <section key={catalog._id} className="home-catalog" aria-label={title}>
      <div className="home-catalog-heading"><h2>{title}</h2></div>
      {catalog.loadError ? <p role="status">This section could not be loaded.</p> : catalog.movies?.length ? <div className="browse-movie-grid">
        {catalog.movies.map((item) => applyMovieDraft(item, draft)).map(renderMovieCard)}
      </div> : <p>No titles in this section yet.</p>}
    </section>;
  });
}
