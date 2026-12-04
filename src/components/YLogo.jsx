export default function YLogo({ className = 'w-6 h-6' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
    >
      {/* Solid right diagonal arm (X-style solid stroke) */}
      <path
        d="M19.1 2.6H21.6L13.7 13.1L12.0 11.7L19.1 2.6Z"
        fill="currentColor"
      />
      {/* Hollow double-line left arm + vertical stem (X-style ribbon stroke) */}
      <path
        d="M2.6 2.8H6.9L13.6 12.7V21.2H10.4V12.7L2.6 2.8Z"
        fill="#000000"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="miter"
      />
    </svg>
  );
}
