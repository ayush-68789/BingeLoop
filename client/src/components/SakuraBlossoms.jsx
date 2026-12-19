import "../styles/sakura.css";

const petals = Array.from({ length: 18 }, (_, index) => ({
  left: `${(index * 37 + 7) % 100}%`,
  delay: `${-((index * 7) % 23)}s`,
  duration: `${14 + (index % 7) * 2}s`,
  size: `${8 + (index % 5) * 2}px`,
}));

export default function SakuraBlossoms() {
  return (
    <div className="sakura-field" aria-hidden="true">
      {petals.map((petal, index) => (
        <span key={index} className="sakura-drift" style={{
          "--petal-left": petal.left, "--petal-delay": petal.delay,
          "--petal-duration": petal.duration, "--petal-size": petal.size,
        }}><i /></span>
      ))}
    </div>
  );
}
