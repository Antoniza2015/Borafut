export function BrandLogo({ className = "", decorative = false }: { className?: string; decorative?: boolean }) {
  return (
    <img
      src="/favicon.png"
      alt={decorative ? "" : "Escudo do clube"}
      width={870}
      height={1314}
      className={`club-logo ${className}`}
    />
  );
}