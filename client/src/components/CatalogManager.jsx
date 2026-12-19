import { useEffect, useState } from "react";
import "../styles/catalog-manager.css";

const empty = () => ({ title: "", mode: "category", categories: [], movies: [], movieOrder: [], excludedMovies: [], hiddenCategories: [], position: 1, limit: 12, isActive: true });
const idOf = (item) => typeof item === "string" ? item : item?._id;

async function request(path, token, method = "GET", body) {
  const response = await fetch(path, {
    method, credentials: "include",
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.errors?.[0] || result.message || "Request failed.");
  return result.data;
}

export default function CatalogManager({ token, categories }) {
  const [catalogs, setCatalogs] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState([]);
  const [previewStatus, setPreviewStatus] = useState("");
  const [labels, setLabels] = useState({});

  const reload = async () => setCatalogs(await request("/api/admin/catalogs", token));
  useEffect(() => {
    let active = true;
    request("/api/admin/catalogs", token).then((data) => { if (active) setCatalogs(data); })
      .catch((error) => { if (active) setMessage(error.message); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ limit: "20" });
      if (search.trim()) params.set("search", search.trim());
      fetch(`/api/movies?${params}`, { signal: controller.signal })
        .then((r) => r.ok ? r.json() : Promise.reject(new Error("Movie search failed.")))
        .then((data) => setResults(data.data || []))
        .catch((error) => { if (error.name !== "AbortError") setMessage(error.message); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [search]);

  useEffect(() => {
    let active = true;
    setPreviewStatus("Updating preview…");
    const timer = setTimeout(async () => {
      try {
        const result = await request("/api/admin/catalogs/preview", token, "POST", {
          title: form.title.trim() || "Catalog preview", mode: form.mode,
          categories: form.categories, movies: form.movies.map(idOf),
          movieOrder: form.movieOrder.map(idOf), excludedMovies: form.excludedMovies.map(idOf),
          hiddenCategories: form.hiddenCategories,
          limit: Math.min(50, Math.max(1, Math.round(Number(form.limit) || 12))),
        });
        const data = result.movies || [];
        if (active) {
          setPreview(data); setPreviewStatus(data.length ? "" : "No matching movies yet.");
          setLabels((previous) => ({ ...previous, ...Object.fromEntries(data.map((movie) => [movie._id, movie.title])) }));
        }
      } catch (error) {
        if (active) { setPreview([]); setPreviewStatus(error.message); }
      }
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [form, editing, token]);

  const start = (catalog) => {
    setEditing(catalog?._id || null);
    setForm(catalog ? { ...empty(), ...catalog, mode: catalog._id === "featured" ? catalog.selectionMode || "recent" : catalog.mode,
      position: catalogs.findIndex((item) => item._id === catalog._id) + 1,
      categories: (catalog.categories || []).map(idOf), hiddenCategories: (catalog.hiddenCategories || []).map(idOf),
      movies: catalog.movies || [], movieOrder: (catalog.movieOrder || []).map(idOf),
      excludedMovies: catalog.excludedMovies || [] } : { ...empty(), position: catalogs.length + 1 });
    if (catalog) setLabels((previous) => ({ ...previous, ...Object.fromEntries(
      [...(catalog.movies || []), ...(catalog.excludedMovies || [])].filter((item) => item?.title).map((item) => [idOf(item), item.title])
    ) }));
    setMessage("");
  };
  const change = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));
  const toggleCategory = (id) => change("categories", form.categories.includes(id)
    ? form.categories.filter((item) => item !== id) : [...form.categories, id]);
  const addMovie = (movie) => {
    if (!form.movies.some((item) => idOf(item) === movie._id)) change("movies", [...form.movies, movie]);
  };
  const moveMovie = (index, direction) => {
    const next = [...form.movies];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    setForm((previous) => ({ ...previous, movies: next, movieOrder: [] }));
  };
  const orderCatalogs = async (ids) => {
    const result = await request("/api/admin/catalogs/order", token, "PATCH", { ids });
    setCatalogs(result);
    return result;
  };
  const moveCatalog = async (index, direction) => {
    const ids = catalogs.map((item) => item._id);
    [ids[index], ids[index + direction]] = [ids[index + direction], ids[index]];
    setBusy(true); setMessage("");
    try {
      await orderCatalogs(ids);
      if (editing) change("position", ids.indexOf(editing) + 1);
      setMessage("Section order saved.");
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };
  const orderPreview = (movie, position) => {
    const ids = preview.map((item) => String(item._id)).filter((id) => id !== String(movie._id));
    ids.splice(Math.max(0, Math.min(ids.length, position - 1)), 0, String(movie._id));
    change("movieOrder", [...ids, ...form.movieOrder.map(idOf).filter((id) => !ids.includes(id))]);
  };
  const excludeMovie = (movie) => {
    change("excludedMovies", [...form.excludedMovies, movie]);
    setLabels((previous) => ({ ...previous, [movie._id]: movie.title }));
  };
  const save = async (event) => {
    event.preventDefault();
    setBusy(true); setMessage("");
    try {
      const common = { title: form.title.trim(), position: Math.max(0, Number(form.position) - 1), limit: Number(form.limit), isActive: form.isActive };
      const selection = { categories: form.categories, movies: form.movies.map(idOf),
        movieOrder: form.movieOrder.map(idOf), excludedMovies: form.excludedMovies.map(idOf), hiddenCategories: form.hiddenCategories };
      let saved;
      if (editing === "featured") {
        saved = await request("/api/admin/catalogs/featured", token, "PATCH", { ...common, ...selection, selectionMode: form.mode });
      } else {
        saved = await request(`/api/admin/catalogs${editing ? `/${editing}` : ""}`, token, editing ? "PATCH" : "POST", {
          ...common, ...selection, mode: form.mode,
        });
      }
      const id = String(saved._id);
      const ids = catalogs.map((item) => item._id).filter((item) => item !== id);
      ids.splice(Math.min(ids.length, Math.max(0, Number(form.position) - 1)), 0, id);
      setEditing(null); setForm(empty());
      try { await orderCatalogs(ids); setMessage("Section saved."); }
      catch (error) { await reload(); setMessage(`Section saved. Order could not be updated: ${error.message}`); }
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };
  const remove = async (catalog) => {
    const featured = catalog._id === "featured";
    if (!window.confirm(featured ? "Remove Featured from Browse? You can restore it here later."
      : `Delete the section "${catalog.title}"? Its movies will remain in the library.`)) return;
    setBusy(true); setMessage("");
    try {
      if (featured) {
        await request("/api/admin/catalogs/featured", token, "PATCH", {
          title: catalog.title, position: catalog.position, limit: catalog.limit, isActive: false,
          selectionMode: catalog.selectionMode || "recent", categories: (catalog.categories || []).map(idOf),
          movies: (catalog.movies || []).map(idOf), movieOrder: (catalog.movieOrder || []).map(idOf),
          excludedMovies: (catalog.excludedMovies || []).map(idOf), hiddenCategories: (catalog.hiddenCategories || []).map(idOf),
        });
      } else await request(`/api/admin/catalogs/${catalog._id}`, token, "DELETE");
      if (editing === catalog._id) start(null);
      await reload(); setMessage(featured ? "Featured section removed." : "Section deleted.");
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };

  return <section className="catalog-manager">
    <div className="catalog-manager-heading"><div><h2>Browse sections</h2>
      <p>Create separate sections of movie cards on the Browse page.</p></div>
      <button type="button" className="ui-btn-accent" onClick={() => start(null)}>Add section</button>
    </div>
    {message && <p role="status">{message}</p>}
    <div className="catalog-manager-grid">
      <div className="catalog-manager-list ui-surface">
        <h3>Section order</h3>
        <p>Position 1 appears first on Browse. Hidden sections keep their position.</p>
        {catalogs.map((catalog, index) => <div className="catalog-manager-row" key={catalog._id}>
          <div><strong>{catalog.title}</strong><small>Position {index + 1} · {catalog.mode} · {catalog.isActive ? "Visible" : "Hidden"}</small></div>
          <div className="catalog-actions">
            <button type="button" aria-label="Move section up" disabled={busy || index === 0} onClick={() => moveCatalog(index, -1)}>↑</button>
            <button type="button" aria-label="Move section down" disabled={busy || index === catalogs.length - 1} onClick={() => moveCatalog(index, 1)}>↓</button>
            <button type="button" onClick={() => start(catalog)}>Edit</button>
            {(catalog._id !== "featured" || catalog.isActive) && <button type="button" disabled={busy} onClick={() => remove(catalog)}>
              {catalog._id === "featured" ? "Remove" : "Delete"}</button>}
          </div>
        </div>)}
      </div>
      <form className="catalog-manager-form ui-surface" onSubmit={save}>
        <h3>{editing ? "Edit section" : "Create section"}</h3>
        <label>Section heading<input required maxLength={100} value={form.title} onChange={(e) => change("title", e.target.value)} placeholder="Drama" /></label>
        <div className="catalog-form-pair">
          <label>Section position<input type="number" required min="1" max={Math.max(1, catalogs.length + (editing ? 0 : 1))} value={form.position} onChange={(e) => change("position", e.target.value)} /></label>
          <label>Movie limit<input type="number" required min="1" max="50" value={form.limit} onChange={(e) => change("limit", e.target.value)} /></label>
        </div>
        <label className="catalog-checkbox"><input type="checkbox" checked={form.isActive} onChange={(e) => change("isActive", e.target.checked)} /> Show on Browse</label>
          <label>Include movies
            <select value={form.mode} onChange={(e) => change("mode", e.target.value)}>
              {editing === "featured" && <option value="recent">Recent movies</option>}
              <option value="category">Automatically by category</option>
              <option value="manual">Manually selected</option>
              <option value="mixed">Manual and automatic</option>
            </select>
          </label>
          {["category", "mixed"].includes(form.mode) && <fieldset><legend>Automatic categories</legend>
            <p>Movies in any selected category appear automatically, newest first.</p>
            <div className="catalog-options">{categories.map((category) => <label className="catalog-checkbox" key={category._id}>
              <input type="checkbox" checked={form.categories.includes(category._id)} onChange={() => toggleCategory(category._id)} /> {category.name}
            </label>)}</div>
          </fieldset>}
          {["manual", "mixed"].includes(form.mode) && <fieldset><legend>Manual selection</legend>
            <p>Selected movies appear first, in the order below.</p>
            {form.movies.map((movie, index) => <div className="catalog-manager-row" key={idOf(movie)}>
              <span>{movie.title || idOf(movie)}</span><div className="catalog-actions">
                <button type="button" disabled={!index} onClick={() => moveMovie(index, -1)}>↑</button>
                <button type="button" disabled={index === form.movies.length - 1} onClick={() => moveMovie(index, 1)}>↓</button>
                <button type="button" onClick={() => change("movies", form.movies.filter((_, i) => i !== index))}>Remove</button>
              </div>
            </div>)}
            <label>Find movies<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title" /></label>
            {loading ? <p>Loading movies…</p> : <div className="catalog-search-results">
              {results.map((movie) => <div className="catalog-manager-row" key={movie._id}>
                <span>{movie.title}</span><button type="button" disabled={form.movies.some((item) => idOf(item) === movie._id)} onClick={() => addMovie(movie)}>Add</button>
              </div>)}
            </div>}
          </fieldset>}
          <fieldset><legend>Exclude categories</legend>
            <p>Movies in these categories are removed from this section.</p>
            <div className="catalog-options">{categories.map((category) => <label className="catalog-checkbox" key={category._id}>
              <input type="checkbox" checked={form.hiddenCategories.includes(category._id)} onChange={() => change("hiddenCategories",
                form.hiddenCategories.includes(category._id) ? form.hiddenCategories.filter((id) => id !== category._id) : [...form.hiddenCategories, category._id])} /> {category.name}
            </label>)}</div>
          </fieldset>
          {form.excludedMovies.length > 0 && <fieldset><legend>Excluded movies</legend>
            {form.excludedMovies.map((movie) => <div className="catalog-manager-row" key={idOf(movie)}>
              <span>{labels[idOf(movie)] || idOf(movie)}</span>
              <button type="button" onClick={() => change("excludedMovies", form.excludedMovies.filter((item) => idOf(item) !== idOf(movie)))}>Restore</button>
            </div>)}
          </fieldset>}
        <div className="catalog-actions"><button type="submit" className="ui-btn-accent" disabled={busy}>Save section</button>
          {editing && <button type="button" onClick={() => start(null)}>Cancel</button>}</div>
        <div className="catalog-live-preview">
          <h3>Live section preview</h3>
          <strong>{form.title || "Section preview"}</strong>
          {previewStatus && <p role="status">{previewStatus}</p>}
          <p>Set each movie’s position within this section or remove it from this section.</p>
          <div className="catalog-preview-grid">{preview.map((movie, index) => <div key={movie._id}>
            <img src={movie.poster} alt="" loading="lazy" /><span>{movie.title}</span>
            <label>Position<input type="number" min="1" max={preview.length} key={`${movie._id}-${index}`}
              defaultValue={index + 1} onBlur={(e) => {
                const position = Number(e.target.value);
                if (Number.isInteger(position) && position >= 1 && position <= preview.length && position !== index + 1) orderPreview(movie, position);
              }} /></label>
            <button type="button" onClick={() => excludeMovie(movie)}>Remove</button>
          </div>)}</div>
        </div>
      </form>
    </div>
  </section>;
}
