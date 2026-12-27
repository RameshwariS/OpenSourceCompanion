import { useCurrentFrame } from 'remotion';
import { ACCENT } from './theme';

const C = { fur: '#c65d2e', dark: '#4a2a1e', eye: '#2f1b14', light: '#fff3df', pack: '#3f7a50', roll: '#98bf9c' };

/** The website's mascot (client/src/components/RedPanda.jsx), with parts that can move. */
export function Panda({ size, puzzled = 0, wave = 0, flag = 0, laptop = false, look = 0 }: { size: number; puzzled?: number; wave?: number; flag?: number; laptop?: boolean; look?: number }) {
  const frame = useCurrentFrame();
  const blink = frame % 96 > 91 ? 0.12 : 1;
  const breathe = Math.sin(frame / 14) * 1.2;
  const arm = wave * Math.sin(frame / 4.5) * 12;
  const tail = Math.sin(frame / 20) * 4;
  return (
    <svg viewBox="-10 -14 220 220" width={size} height={size} style={{ overflow: 'visible' }}>
      <g fill="none" strokeWidth="24" strokeLinecap="round" transform={`rotate(${tail} 136 168)`}>
        <path stroke={C.fur} d="M136 168c30 4 46-14 40-44" />
        <path stroke={C.light} strokeLinecap="butt" d="M156 166.5c4-1.5 7-3.5 10-6.5M173.5 150c1.5-3 2.5-6 3-10" />
      </g>
      <rect fill={C.roll} x="42" y="92" width="116" height="20" rx="10" />
      <rect fill={C.pack} x="48" y="104" width="104" height="66" rx="18" />
      <ellipse fill={C.dark} cx="80" cy="184" rx="18" ry="10" />
      <ellipse fill={C.dark} cx="120" cy="184" rx="18" ry="10" />
      <path fill={C.fur} d="M62 146c0-28 16-44 38-44s38 16 38 44c0 26-14 38-38 38s-38-12-38-38Z" />
      <path fill={C.dark} d="M80 150c0-18 8-28 20-28s20 10 20 28c0 20-6 32-20 32s-20-12-20-32Z" />
      <g stroke={C.pack} fill="none" strokeWidth="8" strokeLinecap="round">
        <path d="M76 112c-6 12-8 24-6 38" />
        <path d="M124 112c6 12 8 24 6 38" />
      </g>
      {flag > 0 && (
        <g transform={`translate(162 118) scale(${flag}) translate(-162 -118)`}>
          <path stroke="#5f554c" fill="none" strokeWidth="5" strokeLinecap="round" d="M162 118V30" />
          <path fill={ACCENT} d={`M164 32c12-6 20 ${6 + Math.sin(frame / 5) * 3} 32 0v24c-12 6-20 ${-6 + Math.sin(frame / 5) * 3}-32 0Z`} />
        </g>
      )}
      {!laptop && (
        <g stroke={C.dark} fill="none" strokeWidth="16" strokeLinecap="round">
          <path d="M68 128c-10 6-14 14-12 26" />
          <path transform={`rotate(${arm} 132 126)`} d={flag > 0 ? 'M132 126c14-2 22-10 26-22' : 'M132 126c14 0 24-8 28-22'} />
        </g>
      )}
      <g transform={`translate(${look * 3} ${breathe}) rotate(${puzzled * (9 + Math.sin(frame / 18) * 2)} 100 100)`}>
        <path fill={C.fur} d="M50 58c-14-26-4-44 8-42 12 2 22 12 26 24Z" />
        <path fill={C.fur} d="M150 58c14-26 4-44-8-42-12 2-22 12-26 24Z" />
        <path fill={C.light} d="M51 42c-3-12 2-19 8-18 6 2 12 8 14 14Z" />
        <path fill={C.light} d="M149 42c3-12-2-19-8-18-6 2-12 8-14 14Z" />
        <path fill={C.fur} d="M100 28c36 0 62 20 62 48 0 26-28 42-62 42S38 102 38 76c0-28 26-48 62-48Z" />
        <path fill={C.dark} opacity="0.6" d="M66 76c-6 10-6 24 4 36 10-6 14-20 14-34ZM134 76c6 10 6 24-4 36-10-6-14-20-14-34Z" />
        <path fill={C.light} d="M40 84c10-8 24-6 30 4 4 10-2 20-10 20-12-4-20-14-20-24ZM160 84c-10-8-24-6-30 4-4 10 2 20 10 20 12-4 20-14 20-24Z" />
        <ellipse fill={C.light} cx="74" cy={52 - puzzled * 5} rx="9" ry="6" transform="rotate(-18 74 52)" />
        <ellipse fill={C.light} cx="126" cy={52 + puzzled * 2} rx="9" ry="6" transform="rotate(18 126 52)" />
        <ellipse fill={C.light} cx="100" cy="96" rx="24" ry="18" />
        <path fill={C.eye} d="M91 86h18c2 6-5 11-9 11s-11-5-9-11Z" />
        <path stroke={C.eye} fill="none" strokeWidth="3" strokeLinecap="round" d={puzzled > 0.5 ? 'M100 97v4M90 106c4-4 7 1 10-1s6-4 10 0' : 'M100 97v4M89 102c3 5 9 5 11 0 2 5 8 5 11 0'} />
        {[76, 124].map((x) => (
          <g key={x} transform={`translate(${x + look * 3} 74) scale(1 ${blink})`}>
            <circle fill={C.eye} r="7" />
            <circle fill={C.light} cx="2.5" cy="-2.5" r="2.3" />
          </g>
        ))}
      </g>
      {laptop && (
        <g>
          {/* Seen from behind the screen, so the face stays visible */}
          <path fill="#7288ad" d="M54 138h92a6 6 0 0 1 6 6v40H48v-40a6 6 0 0 1 6-6Z" />
          <path fill="#b3bccc" d="M38 184h124l6 9a4 4 0 0 1-4 5H36a4 4 0 0 1-4-5Z" />
          {/* No brand, just the trail mountain */}
          <path fill="none" stroke="#f3eddd" strokeWidth="3.4" strokeLinejoin="round" d="m87 171 12-17 5 8 3-4 7 13Z" />
          <g stroke={C.dark} strokeWidth="14" strokeLinecap="round">
            <path d={`M58 ${186 + Math.sin(frame / 2.6) * 1.6}h2`} />
            <path d={`M140 ${186 + Math.cos(frame / 2.6) * 1.6}h2`} />
          </g>
        </g>
      )}
    </svg>
  );
}
