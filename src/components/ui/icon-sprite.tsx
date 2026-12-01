import { ICON_PATHS } from './icon-paths';

/** All icons as <symbol>s, rendered once at the top of <body>. */
export function IconSprite() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" aria-hidden focusable="false" className="hidden">
      {Object.entries(ICON_PATHS).map(([name, d]) => (
        <symbol
          key={name}
          id={`i-${name}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={d} />
        </symbol>
      ))}
    </svg>
  );
}
