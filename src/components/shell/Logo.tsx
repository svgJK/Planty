/** Original mark: two leaves growing inside a plant tag. */
export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M16 1 29 9v19a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V9Z" fill="#1f5a3a" />
      <path d="M16 26v-9" stroke="#fbfaf5" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 19c-5 0-7.5-2.5-7.5-7 5 0 7.5 2.5 7.5 7Z" fill="#c9e29a" />
      <path d="M16 17c0-5 2.5-7.5 7.5-7.5 0 5-2.5 7.5-7.5 7.5Z" fill="#fbfaf5" />
    </svg>
  );
}
