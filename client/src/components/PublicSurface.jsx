import { useSiteContent } from "../context/SiteContentContext.jsx";
import SakuraBlossoms from "./SakuraBlossoms.jsx";
import "../styles/site-design.css";

const palettes = {
  rose: ["#e11d2e", "#bf1726"],
  amber: ["#a86512", "#85500d"],
  teal: ["#087e80", "#066365"],
  violet: ["#7850c8", "#603ba9"],
};

export default function PublicSurface({ children, disabled = false }) {
  const { design } = useSiteContent();
  const palette = palettes[design.palette];
  const style = palette ? { "--accent-red": palette[0], "--accent-red-hover": palette[1] } : {};
  if (disabled) return children;
  return (
    <div className="public-surface" data-font={design.typography} data-corners={design.corners} style={style}>
      {design.petals && <SakuraBlossoms />}
      {children}
    </div>
  );
}
