/** Glyphe minimal « balance » — décoratif, non officiel */
export function ScalesMark({ className = "h-10 w-10 text-primary" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M20 6v20M8 14h24M9 14l-3 11h6l-3-11M31 14l-3 11h6l-3-11M14 32h12"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="6" r="2" fill="currentColor" opacity="0.22" />
    </svg>
  );
}
