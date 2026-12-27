import type { ReactNode } from 'react';
import { AbsoluteFill } from 'remotion';
import { Panda } from './Panda';
import { drift, pop, ramp, useStage } from './motion';
import { ACCENT, BODY, HEADING, NIGHT, TRAIL_Y, s } from './theme';
import { Chip, Trail, Words } from './ui';

const pill = (size: number) => ({ fontSize: size, fontWeight: 600, color: NIGHT.ink, background: NIGHT.surface, border: `2.5px solid ${NIGHT.lineStrong}`, borderRadius: 99, padding: '0.45em 1em' });

/** Scene 1. A beginner, a laptop, and words nobody has explained yet */
export function Problem() {
  const { frame, width: W, height: H, portrait } = useStage();
  const size = portrait ? 620 : 640;
  const cx = portrait ? W / 2 : W * 0.71;
  const py = H * TRAIL_Y - size * 0.93;
  const terms = portrait
    ? [['fork', -350, -110, 18], ['upstream', 200, -190, 34], ['rebase', -300, -300, 50], ['good first issue?', 40, -390, 66], ['pull request', 170, 20, 82]] as const
    : [['fork', -440, 190, 18], ['upstream', 270, -20, 34], ['rebase', -420, -130, 50], ['good first issue?', 60, -200, 66], ['pull request', 235, 170, 82]] as const;
  const y = H * TRAIL_Y;
  return (
    <AbsoluteFill>
      <Trail d={`M0 ${y}H${W}`} progress={ramp(frame, 10, 70)} dashes={0.35} />
      <div style={{ position: 'absolute', left: cx - size / 2, top: py }}>
        {/* The screen lights the scene */}
        <div style={{ position: 'absolute', inset: '-20%', background: 'radial-gradient(closest-side, rgba(154,208,173,.20), transparent)', opacity: 0.85 + Math.sin(frame / 9) * 0.1 }} />
        <div style={{ position: 'relative' }}><Panda size={size} laptop look={Math.sin(frame / 22)} /></div>
      </div>
      {terms.map(([word, dx, dy, at], i) => {
        const d = drift(frame, i, 12);
        return (
          <Chip key={word} at={at} style={{ ...pill(portrait ? 42 : 36), left: cx + dx, top: py + (portrait ? 110 : 190) + dy, translate: `${d.x}px ${d.y}px`, rotate: `${(i % 2 ? 1 : -1) * 3}deg` }}>
            {word}
          </Chip>
        );
      })}
      <Words text="Want to contribute to open source?" at={2} size={portrait ? 112 : 124} color={NIGHT.ink} style={{ position: 'absolute', left: portrait ? 80 : 130, top: portrait ? 210 : 270, width: portrait ? W - 160 : 800 }} />
    </AbsoluteFill>
  );
}

const Lines = ({ widths }: { widths: number[] }) => <>{widths.map((w, i) => <div key={i} style={{ height: 14, width: `${w}%`, borderRadius: 9, background: NIGHT.sunken, marginTop: 16 }} />)}</>;
const Dot = ({ c }: { c: string }) => <span style={{ width: 20, height: 20, borderRadius: 20, border: `5px solid ${c}`, boxSizing: 'border-box', flex: 'none' }} />;
const row = { display: 'flex', alignItems: 'center', gap: 16, padding: '15px 0', borderTop: `2px solid ${NIGHT.line}`, fontSize: 25 } as const;

/** Plain drawings of what a repository shows, with nothing that pretends to be a real project */
const CARDS: { w: number; at: number; body: ReactNode }[] = [
  { w: 480, at: 14, body: <><b style={{ fontSize: 32 }}>big-project / core</b><Lines widths={[92, 74, 83]} /><div style={{ display: 'flex', gap: 14, marginTop: 24, fontSize: 23, color: NIGHT.muted }}><span>Code</span><span>Issues</span><span>Pull requests</span></div></> },
  { w: 520, at: 32, body: <><b style={{ fontSize: 32 }}>Issues</b><div style={{ height: 12 }} />{['Memory leak in worker pool', 'Refactor the event loop', 'Flaky test on CI', 'Docs are out of date'].map((t) => <div key={t} style={row}><Dot c={NIGHT.primary} />{t}</div>)}</> },
  { w: 500, at: 52, body: <><b style={{ fontSize: 32 }}>Pull request</b><div style={{ marginTop: 16, fontSize: 25, color: NIGHT.muted }}>Changes requested</div><div style={{ fontFamily: 'monospace', fontSize: 23, marginTop: 16, lineHeight: 1.6 }}><div style={{ background: '#3b1c17', color: '#f4a79b', padding: '0 12px' }}>- return cache[key]</div><div style={{ background: '#1d3f2b', color: '#a9dbba', padding: '0 12px' }}>+ return await load(key)</div></div></> },
  { w: 440, at: 70, body: <><b style={{ fontSize: 32 }}>CONTRIBUTING.md</b><Lines widths={[96, 88, 93, 60, 90, 72]} /></> },
];

/** Scene 2. Everything arrives at once and the trail ties itself in a knot */
export function Struggle() {
  const { frame, width: W, height: H, portrait } = useStage();
  const y = H * TRAIL_Y;
  const size = portrait ? 520 : 500;
  const cx = portrait ? W / 2 : 520;
  const at = portrait ? [[40, 560], [520, 640], [60, 900], [560, 1010]] : [[1010, 90], [1330, 260], [930, 420], [1400, 600]];
  const k = portrait ? 0.98 : 1;
  const kx = cx + size * 0.62;
  const loop = `M0 ${y}H${kx - 160}c120 0 190 -60 150 -120s-150 -30 -120 40s190 70 230 -10s-60 -130 -110 -60s40 150 150 150H${W}`;
  return (
    <AbsoluteFill>
      {CARDS.map((card, i) => {
        const p = pop(frame, card.at, 15);
        const d = drift(frame, i + 3, 10);
        return (
          <div key={i} style={{ position: 'absolute', left: at[i][0], top: at[i][1], width: card.w * k, boxSizing: 'border-box', padding: 32, borderRadius: 22, background: NIGHT.surface, border: `2.5px solid ${NIGHT.line}`, boxShadow: '0 24px 60px rgba(4,8,18,.5)', color: NIGHT.ink, fontFamily: BODY, opacity: ramp(frame, card.at, card.at + 8), transform: `translate(${d.x}px, ${d.y + (1 - p) * -170}px) rotate(${[-4, 3, 2, -3][i] * (0.4 + p * 0.6)}deg)` }}>
            {card.body}
          </div>
        );
      })}
      <Trail d={loop} progress={ramp(frame, 12, 105)} />
      <div style={{ position: 'absolute', left: cx - size / 2, top: y - size * 0.93 }}>
        <Panda size={size} puzzled={ramp(frame, 26, 48)} look={ramp(frame, 20, 40)} />
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ position: 'absolute', left: size * (0.78 + i * 0.13), top: size * (0.02 - i * 0.09), fontFamily: HEADING, fontWeight: 800, fontSize: 74 + i * 16, color: ACCENT, opacity: ramp(frame, 50 + i * 9, 56 + i * 9), scale: String(pop(frame, 50 + i * 9, 10)), rotate: `${8 + i * 8 + Math.sin(frame / 12 + i) * 5}deg` }}>?</div>
        ))}
      </div>
      <Words text="Where do you start?" at={s(0.7)} size={portrait ? 128 : 132} color={NIGHT.ink} style={{ position: 'absolute', left: portrait ? 80 : 130, top: portrait ? 210 : 150, width: portrait ? W - 160 : 760 }} />
    </AbsoluteFill>
  );
}
