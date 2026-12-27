import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { evolvePath } from '@remotion/paths';
import sizesJson from '../public/footage/sizes.json';
import { pop, ramp, useStage } from './motion';
import { ACCENT, BODY, DAY, HEADING } from './theme';

export const sizes = sizesJson as unknown as Record<string, [number, number]>;
export const points = (kind: string) => (sizesJson as unknown as Record<string, Record<string, [number, number]>>)[`form-${kind}-points`];

/** A capture of the website, `scale` times its size in the browser */
export function Shot({ name, scale, style }: { name: string; scale: number; style?: CSSProperties }) {
  const [w, h] = sizes[name];
  return <Img src={staticFile(`footage/${name}.png`)} style={{ display: 'block', width: w * scale, height: h * scale, maxWidth: 'none', ...style }} />;
}

/** Words rise out of a mask one after the other */
export function Words({ text, at, size, color, align = 'left', style, gap = 3 }: { text: string; at: number; size: number; color: string; align?: 'left' | 'center'; style?: CSSProperties; gap?: number }) {
  const { frame } = useStage();
  return (
    <div style={{ fontFamily: HEADING, fontWeight: 800, fontSize: size, lineHeight: 1.12, letterSpacing: '-0.015em', color, textAlign: align, ...style }}>
      {text.split(' ').map((word, i) => (
        <span key={i}>
          <span style={{ display: 'inline-block', overflow: 'hidden', padding: '0.06em 0.03em 0.14em', margin: '-0.06em -0.03em -0.14em', verticalAlign: 'top' }}>
            <span style={{ display: 'inline-block', transform: `translateY(${ramp(frame, at + i * gap, at + i * gap + 16, 125, 0)}%)` }}>{word}</span>
          </span>{' '}
        </span>
      ))}
    </div>
  );
}

/** The orange trail. Drawn up to `progress`, with faint dashes where it still has to go. */
export function Trail({ d, progress, dashes = 0.0, width = 9, dashColor = ACCENT }: { d: string; progress: number; dashes?: number; width?: number; dashColor?: string }) {
  const stage = useStage();
  const { strokeDasharray, strokeDashoffset } = evolvePath(Math.max(0.0001, Math.min(1, progress)), d);
  return (
    <svg width={stage.width} height={stage.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {dashes > 0 && <path d={d} stroke={dashColor} strokeWidth={width * 0.7} strokeDasharray="2 26" opacity={dashes} />}
      <path d={d} stroke={ACCENT} strokeWidth={width} strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset} opacity={progress > 0.001 ? 1 : 0} />
    </svg>
  );
}

/** The website in a plain frame. Everything inside is captured from the real site. */
export function SiteFrame({ x, y, w, h, children, style }: { x: number; y: number; w: number; h: number; children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 26, overflow: 'hidden', background: DAY.canvas, border: `3px solid ${DAY.line}`, boxShadow: '0 34px 80px rgba(74, 42, 30, 0.20), 0 6px 18px rgba(74, 42, 30, 0.10)', ...style }}>
      {children}
    </div>
  );
}

export function Cursor({ x, y, clicks }: { x: number; y: number; clicks: number[] }) {
  const { frame } = useStage();
  const press = Math.max(0, ...clicks.map((c) => 1 - Math.min(1, Math.abs(frame - c) / 4)));
  return (
    <div style={{ position: 'absolute', left: x, top: y }}>
      {clicks.map((c) => {
        const p = ramp(frame, c, c + 16);
        return p > 0 && p < 1 && <div key={c} style={{ position: 'absolute', left: -44, top: -44, width: 88, height: 88, borderRadius: 99, border: `5px solid ${ACCENT}`, transform: `scale(${0.2 + p})`, opacity: 1 - p }} />;
      })}
      <svg width="54" height="54" viewBox="0 0 24 24" style={{ position: 'absolute', left: -7, top: -5, transform: `scale(${1 - press * 0.16})`, transformOrigin: '10px 8px', filter: 'drop-shadow(0 4px 6px rgba(42,36,32,.35))' }}>
        <path d="M4 2.5 19 11l-6.6 1.7L9 19Z" fill={DAY.ink} stroke="#fffdf7" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/** Moves the whole scene along the trail: in from the right, out to the left */
export function Pan({ length, children, first, last }: { length: number; children: ReactNode; first?: boolean; last?: boolean }) {
  const { frame, width } = useStage();
  const x = (first ? 0 : ramp(frame, 0, PAN, width, 0)) + (last ? 0 : ramp(frame, length, length + PAN, 0, -width));
  return <AbsoluteFill style={{ transform: `translateX(${x}px)` }}>{children}</AbsoluteFill>;
}
export const PAN = 18;

export function Chip({ children, at, style }: { children: ReactNode; at: number; style?: CSSProperties }) {
  const { frame } = useStage();
  return <div style={{ position: 'absolute', fontFamily: BODY, whiteSpace: 'nowrap', opacity: ramp(frame, at, at + 8), scale: String(0.7 + 0.3 * pop(frame, at)), ...style }}>{children}</div>;
}
