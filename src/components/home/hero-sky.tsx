/** Top-view airliner pointing right (0deg = flying to the right). */
export function PlaneGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden className={className}>
      <path d="M62 32c0-2-2.2-3.4-5-3.4H40.5L24.5 6h-6.2l8 22.6H13L7.4 20.5H2.6L5.4 32l-2.8 11.5h4.8L13 35.4h13.3L18.3 58h6.2l16-22.6H57c2.8 0 5-1.4 5-3.4Z" />
    </svg>
  );
}
