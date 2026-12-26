// Small stroke icons for icon-only buttons. They inherit color from the text
// (currentColor) and are decorative: the button that wraps them carries the label.
function Svg({ children, className = 'h-4 w-4', strokeWidth = '2' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  );
}

export function CheckIcon(props) {
  return (
    <Svg strokeWidth="4" {...props}>
      <path d="m5 13 4 4L19 7" />
    </Svg>
  );
}

/** The mark next to the product name: a summit with a flag */
export function SummitIcon(props) {
  return (
    <Svg {...props}>
      <path d="m2 21 9-13 4 6 2-3 5 10Z" />
      <path d="M11 8V2l5 2-5 2" />
    </Svg>
  );
}

export function BellIcon(props) {
  return (
    <Svg {...props}>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </Svg>
  );
}

export function SunIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </Svg>
  );
}

export function MoonIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </Svg>
  );
}
