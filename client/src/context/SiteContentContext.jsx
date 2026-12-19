import { createContext, useContext, useEffect, useState } from "react";

export const DEFAULT_COPY = {
  homeIntro: "BingeLoop is a quiet cinema library of movies and full web series — built for uninterrupted online streaming and one-click direct downloads, with zero ads and zero redirects.",
  browseHeading: "Movies and series.\nZero ads. Zero redirects.",
  loginHeading: "Sign in to BingeLoop.",
  registerHeading: "Join BingeLoop.",
  profileLabel: "Member Library",
  introHeading: "Cinema without the detours.",
  catalogHeading: "Featured Movies & Series",
  closingHeading: "Watch without the noise.",
};
export const DEFAULT_DESIGN = {
  palette: "theme", typography: "default", corners: "default", petals: true,
  heroLayout: "split", sectionOrder: "intro-first",
  showIntroduction: true, showCatalog: true, showClosing: true,
};

const SiteContent = createContext({ copy: DEFAULT_COPY, design: DEFAULT_DESIGN, homeVideoUrl: "", preview: false, movie: null });

export function SiteContentProvider({ children, preview = false }) {
  const [settings, setSettings] = useState({ copy: DEFAULT_COPY, design: DEFAULT_DESIGN, homeVideoUrl: "" });
  const [draft, setDraft] = useState(null);
  useEffect(() => {
    let controller;
    const load = () => {
      controller?.abort();
      controller = new AbortController();
      fetch("/api/site-settings", { signal: controller.signal })
        .then((response) => response.ok ? response.json() : Promise.reject())
        .then(({ data }) => setSettings({ copy: { ...DEFAULT_COPY, ...data.pageCopy }, design: { ...DEFAULT_DESIGN, ...data.design }, homeVideoUrl: data.homeVideoUrl || "" }))
        .catch(() => {});
    };
    load();
    window.addEventListener("bingeloop-settings-published", load);
    return () => { controller?.abort(); window.removeEventListener("bingeloop-settings-published", load); };
  }, []);
  useEffect(() => {
    if (!preview) return;
    const receive = (event) => {
      if (event.origin === window.location.origin && event.source === window.parent && event.data?.type === "bingeloop-preview-draft") {
        setDraft(event.data.draft || null);
      }
    };
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: "bingeloop-preview-ready" }, window.location.origin);
    return () => window.removeEventListener("message", receive);
  }, [preview]);
  const value = {
    ...settings, ...(preview ? draft : null), preview,
    copy: { ...settings.copy, ...(preview ? draft?.copy : null) },
    design: { ...settings.design, ...(preview ? draft?.design : null) },
  };
  return <SiteContent.Provider value={value}>{children}</SiteContent.Provider>;
}

export const useSiteContent = () => useContext(SiteContent);

export { applyMovieDraft } from "../utils/movieDraft.js";
