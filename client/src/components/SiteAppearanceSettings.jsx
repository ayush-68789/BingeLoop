import { useEffect, useState } from "react";

export default function SiteAppearanceSettings({ token }) {
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/site-settings", { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((result) => setUrl(result.data.homeVideoUrl || ""))
      .catch((error) => { if (error?.name !== "AbortError") setMessage("Unable to load settings."); });
    return () => controller.abort();
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/site-settings", {
        method: "PATCH", credentials: "include",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ homeVideoUrl: url.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to save settings.");
      setUrl(result.data.homeVideoUrl);
      window.dispatchEvent(new Event("bingeloop-settings-published"));
      setMessage("Homepage video setting saved.");
    } catch (error) {
      setMessage(error.message || "Unable to save settings.");
    } finally {
      setBusy(false);
    }
  };

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const form = new FormData();
    form.append("video", file);
    setUploading(true);
    setMessage("");
    try {
      const response = await fetch("/api/site-settings/video", {
        method: "POST", credentials: "include",
        headers: { Authorization: `Bearer ${token}` }, body: form,
      });
      const result = await response.json();
      if (!response.ok || !result.data?.url) throw new Error(result.message || "Upload failed.");
      setUrl(result.data.url);
      setMessage("Video uploaded. Save appearance to publish it.");
    } catch (error) {
      setMessage(error.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="ui-surface border rounded-[20px] p-6 max-w-2xl">
      <h2 className="display-font text-2xl ui-ink">Homepage appearance</h2>
      <form onSubmit={save} className="space-y-4 mt-5">
        <label className="block text-sm ui-ink">
          Background video URL
          <input type="url" value={url} onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com/background.mp4"
            className="block w-full mt-2 rounded-xl border border-[var(--hairline)] bg-[var(--bg-alabaster)] px-4 py-3" />
        </label>
        <label className="block text-sm ui-ink">
          Or upload a video
          <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={upload}
            disabled={uploading || busy} className="block mt-2 text-sm" />
        </label>
        <p className="text-xs ui-muted">MP4, WebM or MOV up to 30 MB. Leave the URL empty to disable the background video.</p>
        {url && /^https?:\/\//i.test(url) && <video key={url} src={url} controls muted playsInline
          className="w-full rounded-xl max-h-64 bg-black" />}
        <button type="submit" disabled={busy || uploading} className="rounded-full ui-btn-accent px-5 py-2 text-sm">
          {uploading ? "Uploading..." : busy ? "Saving..." : "Save appearance"}
        </button>
        {message && <p role="status" className="text-sm ui-muted">{message}</p>}
      </form>
    </div>
  );
}
