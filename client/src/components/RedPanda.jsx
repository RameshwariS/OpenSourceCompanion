/**
 * The mascot: a red panda with a backpack. Only for onboarding, empty states and success moments.
 * It is decoration, so the text next to it has to say everything. `flag` is for reaching the summit.
 */
export default function RedPanda({ className = 'h-28 w-28', flag = false }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" className={className}>
      {/* Tail with rings, behind everything */}
      <g fill="none" strokeWidth="24" strokeLinecap="round">
        <path className="stroke-panda-fur" d="M136 168c30 4 46-14 40-44" />
        <path className="stroke-panda-light" strokeLinecap="butt" strokeWidth="24" d="M156 166.5c4-1.5 7-3.5 10-6.5M173.5 150c1.5-3 2.5-6 3-10" />
      </g>

      {/* Backpack: bed roll, bag, pocket */}
      <rect className="fill-panda-roll" x="42" y="92" width="116" height="20" rx="10" />
      <rect className="fill-panda-pack" x="48" y="104" width="104" height="66" rx="18" />

      {/* Feet and body */}
      <ellipse className="fill-panda-dark" cx="80" cy="184" rx="18" ry="10" />
      <ellipse className="fill-panda-dark" cx="120" cy="184" rx="18" ry="10" />
      <path className="fill-panda-fur" d="M62 146c0-28 16-44 38-44s38 16 38 44c0 26-14 38-38 38s-38-12-38-38Z" />
      <path className="fill-panda-dark" d="M80 150c0-18 8-28 20-28s20 10 20 28c0 20-6 32-20 32s-20-12-20-32Z" />

      {/* Shoulder straps */}
      <g className="stroke-panda-pack" fill="none" strokeWidth="8" strokeLinecap="round">
        <path d="M76 112c-6 12-8 24-6 38" />
        <path d="M124 112c6 12 8 24 6 38" />
      </g>

      {flag && (
        <>
          <path className="stroke-ink-muted" fill="none" strokeWidth="5" strokeLinecap="round" d="M162 118V30" />
          <path className="fill-accent" d="M164 32c12-6 20 6 32 0v24c-12 6-20-6-32 0Z" />
        </>
      )}

      {/* Paws: one waves, or holds the flag */}
      <g className="stroke-panda-dark" fill="none" strokeWidth="16" strokeLinecap="round">
        <path d="M68 128c-10 6-14 14-12 26" />
        <path d={flag ? 'M132 126c14-2 22-10 26-22' : 'M132 126c14 0 24-8 28-22'} />
      </g>

      {/* Ears */}
      <path className="fill-panda-fur" d="M50 58c-14-26-4-44 8-42 12 2 22 12 26 24Z" />
      <path className="fill-panda-fur" d="M150 58c14-26 4-44-8-42-12 2-22 12-26 24Z" />
      <path className="fill-panda-light" d="M51 42c-3-12 2-19 8-18 6 2 12 8 14 14Z" />
      <path className="fill-panda-light" d="M149 42c3-12-2-19-8-18-6 2-12 8-14 14Z" />

      {/* Head, then the dark marks under the eyes, then the light fur over them */}
      <path className="fill-panda-fur" d="M100 28c36 0 62 20 62 48 0 26-28 42-62 42S38 102 38 76c0-28 26-48 62-48Z" />
      <path className="fill-panda-dark" opacity="0.6" d="M66 76c-6 10-6 24 4 36 10-6 14-20 14-34ZM134 76c6 10 6 24-4 36-10-6-14-20-14-34Z" />
      <path className="fill-panda-light" d="M40 84c10-8 24-6 30 4 4 10-2 20-10 20-12-4-20-14-20-24ZM160 84c-10-8-24-6-30 4-4 10 2 20 10 20 12-4 20-14 20-24Z" />
      <ellipse className="fill-panda-light" cx="74" cy="52" rx="9" ry="6" transform="rotate(-18 74 52)" />
      <ellipse className="fill-panda-light" cx="126" cy="52" rx="9" ry="6" transform="rotate(18 126 52)" />

      {/* Muzzle, nose, smile, eyes */}
      <ellipse className="fill-panda-light" cx="100" cy="96" rx="24" ry="18" />
      <path className="fill-panda-eye" d="M91 86h18c2 6-5 11-9 11s-11-5-9-11Z" />
      <path className="stroke-panda-eye" fill="none" strokeWidth="3" strokeLinecap="round" d="M100 97v4M89 102c3 5 9 5 11 0 2 5 8 5 11 0" />
      <circle className="fill-panda-eye" cx="76" cy="74" r="7" />
      <circle className="fill-panda-eye" cx="124" cy="74" r="7" />
      <circle className="fill-panda-light" cx="78.5" cy="71.5" r="2.3" />
      <circle className="fill-panda-light" cx="126.5" cy="71.5" r="2.3" />
    </svg>
  );
}
