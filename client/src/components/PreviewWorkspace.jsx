import { useEffect, useRef, useState } from "react";
import { DEFAULT_COPY, DEFAULT_DESIGN } from "../context/SiteContentContext.jsx";
import "../styles/preview-workspace.css";

const pages = [
  ["home", "Home"], ["browse", "Browse"], ["movie", "Movie details"],
  ["login", "Sign in"], ["register", "Registration"], ["profile", "Profile"],
];
const paths = { home: "/", browse: "/browse", login: "/login", register: "/register", profile: "/profile" };
const copyFields = {
  home: ["homeIntro", "Homepage introduction"],
  browse: ["browseHeading", "Browse heading"],
  login: ["loginHeading", "Sign-in heading"],
  register: ["registerHeading", "Registration heading"],
  profile: ["profileLabel", "Profile section label"],
};
const movieFields = [
  ["title", "Title"], ["description", "Description"], ["poster", "Poster URL"],
  ["backdrop", "Backdrop URL"], ["releaseYear", "Release year"], ["duration", "Duration (minutes)"],
  ["language", "Language"], ["director", "Director"],
];
const designOptions = [
  ["palette", "Accent color", [["theme", "Theme default"], ["rose", "Rose"], ["amber", "Amber"], ["teal", "Teal"], ["violet", "Violet"]]],
  ["typography", "Heading font", [["default", "Theme default"], ["modern", "Modern sans serif"], ["classic", "Classic serif"]]],
  ["corners", "Card corners", [["default", "Theme default"], ["square", "Square"], ["rounded", "Rounded"]]],
  ["heroLayout", "Homepage hero layout", [["split", "Split"], ["centered", "Centered"]]],
];

async function request(path, options) {
  const response = await fetch(path, { credentials: "include", ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.errors?.[0] || data.message || "Request failed.");
  return data.data;
}

export default function PreviewWorkspace({ token, movies = [], categories = [] }) {
  const frame = useRef(null);
  const latest = useRef(null);
  const movieDrafts = useRef(new Map());
  const [page, setPage] = useState("home");
  const [movieId, setMovieId] = useState("");
  const [movie, setMovie] = useState(null);
  const [copy, setCopy] = useState(DEFAULT_COPY);
  const [design, setDesign] = useState(DEFAULT_DESIGN);
  const [video, setVideo] = useState("");
  const [device, setDevice] = useState("desktop");
  const [expanded, setExpanded] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [movieLoading, setMovieLoading] = useState(false);
  const [movieSearch, setMovieSearch] = useState("");
  const [searchResults, setSearchResults] = useState(null);

  useEffect(() => {
    let active = true;
    request("/api/site-settings").then((data) => {
      if (!active) return;
      setCopy({ ...DEFAULT_COPY, ...data.pageCopy });
      setDesign({ ...DEFAULT_DESIGN, ...data.design });
      setVideo(data.homeVideoUrl || "");
      setLoaded(true);
    }).catch((error) => { if (active) setMessage(error.message); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!movieId) { setMovie(null); return; }
    if (movieDrafts.current.has(movieId)) {
      setMovie(movieDrafts.current.get(movieId));
      setMovieLoading(false);
      return;
    }
    let active = true;
    setMovie(null);
    setMovieLoading(true);
    request(`/api/movies/${movieId}`).then((data) => {
      if (!active) return;
      setMovie({ ...data, categories: data.categories || [] });
    }).catch((error) => { if (active) { setMovie(null); setMessage(error.message); } })
      .finally(() => { if (active) setMovieLoading(false); });
    return () => { active = false; };
  }, [movieId]);

  useEffect(() => {
    if (movie?._id) movieDrafts.current.set(movie._id, movie);
  }, [movie]);

  useEffect(() => {
    const query = movieSearch.trim();
    if (!query) { setSearchResults(null); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/movies?limit=50&search=${encodeURIComponent(query)}`, { signal: controller.signal })
        .then((response) => response.ok ? response.json() : Promise.reject(new Error("Movie search failed.")))
        .then((result) => setSearchResults(result.data || []))
        .catch((error) => { if (error.name !== "AbortError") setMessage(error.message); });
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [movieSearch]);

  latest.current = { copy, design, homeVideoUrl: video, movie };
  const send = (data) => frame.current?.contentWindow?.postMessage(data, window.location.origin);
  useEffect(() => {
    send({ type: "bingeloop-preview-draft", draft: latest.current });
  }, [copy, design, video, movie]);

  useEffect(() => {
    const receive = (event) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === "bingeloop-preview-ready" || event.data?.type === "bingeloop-preview-routes-ready") {
        send({ type: "bingeloop-preview-draft", draft: latest.current });
      }
      if (event.data?.type === "bingeloop-preview-location") {
        const path = event.data.path;
        if (path.startsWith("/movies/")) { setPage("movie"); setMovieId(path.split("/")[2]); }
        else {
          const match = Object.entries(paths).find(([, value]) => value === path);
          if (match) setPage(match[0]);
        }
      }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);

  const navigatePreview = (path) => send({ type: "bingeloop-preview-navigate", path });
  const selectPage = (next) => {
    setPage(next);
    setMessage("");
    if (next === "movie") {
      const id = movieId || movies[0]?._id;
      if (!id) { setMessage("Create a movie first to preview its detail page."); return; }
      setMovieId(id);
      navigatePreview(`/movies/${id}`);
    } else navigatePreview(paths[next]);
  };
  const selectMovie = (id) => {
    setMovieId(id);
    setMovie(null);
    if (id) navigatePreview(`/movies/${id}`);
  };
  const saveSite = async () => {
    setBusy(true); setMessage("");
    try {
      await request("/api/site-settings", {
        method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ pageCopy: copy, design, homeVideoUrl: video.trim() }),
      });
      window.dispatchEvent(new Event("bingeloop-settings-published"));
      setMessage("Site changes published.");
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };
  const saveMovie = async () => {
    if (!movie) return;
    setBusy(true); setMessage("");
    try {
      const body = Object.fromEntries(movieFields.map(([key]) => [key, movie[key] ?? ""]));
      body.releaseYear = Number(body.releaseYear);
      body.duration = Number(body.duration);
      body.categories = (movie.categories || []).map((item) => typeof item === "string" ? item : item._id);
      await request(`/api/movies/${movie._id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      setMessage("Movie changes published.");
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };
  const uploadVideo = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const form = new FormData();
    form.append("video", file);
    setBusy(true); setMessage("");
    try {
      const data = await request("/api/site-settings/video", {
        method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form,
      });
      setVideo(data.url);
      setMessage("Video uploaded. Publish site changes to apply it.");
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };

  return (
    <section className="preview-workspace">
      <div className="preview-workspace-heading">
        <div><h2>Site studio</h2><p>Customize the site and preview changes before publishing.</p></div>
        <button type="button" className="filter-tab" onClick={() => setExpanded(!expanded)}>
          {expanded ? "Show editor" : "Expand preview"}
        </button>
      </div>
      <div className={`preview-workspace-grid${expanded ? " is-expanded" : ""}`}>
        {!expanded && <aside className="preview-controls ui-surface">
          <label>Page
            <select value={page} onChange={(e) => selectPage(e.target.value)}>
              {pages.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          {page === "movie" ? <>
            <label>Search movies
              <input value={movieSearch} onChange={(e) => setMovieSearch(e.target.value)} placeholder="Movie title" />
            </label>
            <label>Movie
              <select value={movieId} onChange={(e) => selectMovie(e.target.value)}>
                <option value="">Select a movie</option>
                {movieId && !(searchResults || movies).some((item) => item._id === movieId) &&
                  <option value={movieId}>{movie?.title || "Selected movie"}</option>}
                {(searchResults || movies).map((item) => <option key={item._id} value={item._id}>{item.title}</option>)}
              </select>
            </label>
            {movieLoading && <p>Loading movie…</p>}
            {movie && movieFields.map(([key, label]) => <label key={key}>{label}
              {key === "description" ? <textarea value={movie[key] || ""} onChange={(e) => setMovie({ ...movie, [key]: e.target.value })} />
                : <input type={["releaseYear", "duration"].includes(key) ? "number" : "text"} value={movie[key] ?? ""}
                  onChange={(e) => setMovie({ ...movie, [key]: e.target.value })} />}
            </label>)}
            {movie && <label>Categories
              <div className="preview-category-options">{categories.map((category) => {
                const ids = (movie.categories || []).map((item) => typeof item === "string" ? item : item._id);
                return <span key={category._id}><input type="checkbox" checked={ids.includes(category._id)}
                  onChange={() => setMovie({ ...movie, categories: ids.includes(category._id)
                    ? (movie.categories || []).filter((item) => (typeof item === "string" ? item : item._id) !== category._id)
                    : [...(movie.categories || []), category] })} /> {category.name}</span>;
              })}</div>
            </label>}
            {movie && <button type="button" className="ui-btn-accent" disabled={busy} onClick={async () => {
              // Save the category selection along with the other movie fields.
              await saveMovie();
            }}>Publish movie</button>}
          </> : <>
            {copyFields[page] && <label>{copyFields[page][1]}
              <textarea value={copy[copyFields[page][0]]} onChange={(e) => setCopy({ ...copy, [copyFields[page][0]]: e.target.value })} />
            </label>}
            {page === "home" && <>
              {[["introHeading", "Introduction heading"], ["closingHeading", "Closing heading"]].map(([key, label]) => <label key={key}>{label}
                <input value={copy[key]} onChange={(e) => setCopy({ ...copy, [key]: e.target.value })} />
              </label>)}
              <label>Background video URL<input type="url" value={video} onChange={(e) => setVideo(e.target.value)} /></label>
              <label>Upload background video<input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={busy} onChange={uploadVideo} /></label>
            </>}
            {page === "browse" && <label>Featured section heading
              <input value={copy.catalogHeading} onChange={(e) => setCopy({ ...copy, catalogHeading: e.target.value })} />
            </label>}
          </>}
          <hr />
          <h3>Site appearance</h3>
          {designOptions.map(([key, label, options]) => <label key={key}>{label}
            <select value={design[key]} onChange={(e) => setDesign({ ...design, [key]: e.target.value })}>
              {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
          </label>)}
          {[["petals", "Sakura petals"], ["showIntroduction", "Home introduction"], ["showCatalog", "Browse movie sections"], ["showClosing", "Home closing section"]]
            .map(([key, label]) => <label className="preview-check" key={key}>
              <input type="checkbox" checked={design[key]} onChange={(e) => setDesign({ ...design, [key]: e.target.checked })} /> {label}
            </label>)}
          <button type="button" className="ui-btn-accent" disabled={busy || !loaded} onClick={saveSite}>Publish site settings</button>
          {message && <p role="status">{message}</p>}
        </aside>}
        <div className="preview-stage">
          <div className="preview-toolbar">
            <strong>Live preview</strong>
            <select aria-label="Preview device" value={device} onChange={(e) => setDevice(e.target.value)}>
              <option value="desktop">Desktop</option><option value="tablet">Tablet</option><option value="mobile">Mobile</option>
            </select>
          </div>
          <div className={`preview-frame-wrap device-${device}`}>
            <iframe ref={frame} title="Live BingeLoop site preview" src="/__preview" />
          </div>
        </div>
      </div>
    </section>
  );
}
