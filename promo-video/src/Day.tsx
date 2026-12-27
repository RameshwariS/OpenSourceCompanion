import type { ReactNode } from 'react';
import { AbsoluteFill } from 'remotion';
import { getLength, getPointAtLength } from '@remotion/paths';
import { Panda } from './Panda';
import { drift, pop, ramp, useStage } from './motion';
import { ACCENT, ACCENT_STRONG, BODY, DAY, HEADING, TRAIL_Y } from './theme';
import { Cursor, Shot, SiteFrame, Trail, Words, points, sizes } from './ui';

/** Scene 3. The path clears and the real homepage comes up with the sun */
export function Meet() {
  const { frame, width: W, height: H, portrait } = useStage();
  const k = portrait ? 'm' : 'd';
  const w = portrait ? 860 : 1240;
  const h = portrait ? 880 : 760;
  const y = portrait ? 540 : 262;
  const up = pop(frame, 9, 17);
  const push = ramp(frame, 20, 168, 1, 1.05, (t) => t);
  const panda = portrait ? 330 : 400;
  return (
    <AbsoluteFill>
      <Trail d={`M0 ${H * TRAIL_Y}H${W}`} progress={ramp(frame, 2, 60)} />
      <Words text="Meet Open Source Companion." at={3} size={portrait ? 112 : 104} color={DAY.ink} align="center" style={{ position: 'absolute', left: 60, right: 60, top: portrait ? 200 : 92 }} />
      <SiteFrame x={(W - w) / 2} y={y} w={w} h={h} style={{ opacity: ramp(frame, 9, 17), transform: `translateY(${(1 - up) * 260}px) scale(${push})`, transformOrigin: '50% 60%' }}>
        <Shot name={`home-${k}`} scale={w / sizes[`home-${k}`][0]} />
      </SiteFrame>
      <div style={{ position: 'absolute', left: portrait ? 30 : 96, top: H * TRAIL_Y - panda * 0.93, opacity: frame < 24 ? 0 : 1, transform: `translateX(${ramp(frame, 24, 52, -520, 0)}px) translateY(${-Math.abs(Math.sin(frame / 4)) * 14 * ramp(frame, 46, 54, 1, 0)}px)` }}>
        <Panda size={panda} wave={ramp(frame, 54, 62) * ramp(frame, 118, 130, 1, 0)} look={ramp(frame, 60, 74)} />
      </div>
    </AbsoluteFill>
  );
}

export const TOUR = { language: 30, difficulty: 53, search: 75, guide: 150, ready: 270 };

/** Scene 4. Search, guide and issue page: three real pages inside one steady frame */
export function Tour() {
  const { frame, width: W, height: H, portrait } = useStage();
  const k = portrait ? 'm' : 'd';
  const w = portrait ? 880 : 1220;
  const h = portrait ? 1050 : 780;
  const x = portrait ? (W - w) / 2 : 612;
  const y = portrait ? 620 : 118;
  const scale = w / sizes[`header-${k}`][0];
  const head = sizes[`header-${k}`][1] * scale;
  const paneH = h - head;

  const pt = points(k);
  const formScroll = portrait ? ramp(frame, TOUR.difficulty + 6, TOUR.search - 6, 0, 330) : 0;
  const place = (n: string) => [pt[n][0] * scale, pt[n][1] * scale] as const;
  const stops = [[w * 0.8, paneH * 0.95], place('language'), place('difficulty'), place('search')];
  const t = ramp(frame, 14, TOUR.language - 3) + ramp(frame, TOUR.language + 6, TOUR.difficulty - 3) + ramp(frame, TOUR.difficulty + 6, TOUR.search - 3);
  const i = Math.min(2, Math.floor(t));
  const cur = [0, 1].map((a) => stops[i][a] + (stops[i + 1][a] - stops[i][a]) * (t - i));

  const form = frame < TOUR.language + 2 ? 0 : frame < TOUR.difficulty + 2 ? 1 : 2;
  const results = ramp(frame, TOUR.search + 4, TOUR.search + 24);
  const guide = ramp(frame, TOUR.guide - 6, TOUR.guide + 14);
  const ready = ramp(frame, TOUR.ready - 6, TOUR.ready + 14);
  const guideTop = portrait ? 70 : 62;
  const guideScroll = guideTop + ramp(frame, TOUR.guide + 34, TOUR.guide + 66, 0, portrait ? 470 : 400) + ramp(frame, TOUR.guide + 82, TOUR.ready - 8, 0, portrait ? 560 : 420);
  const readyScale = portrait ? 2.04 : 1.48;
  const [rw, rh] = sizes[`ready-${k}`].map((n) => n * readyScale);

  const layer = (offset: number, children: ReactNode, bg = DAY.canvas) => <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: bg, transform: `translateY(${offset}px)` }}>{children}</div>;
  const words = [['Discover.', 6], ['Learn.', TOUR.guide], ['Contribute.', TOUR.ready]] as const;
  const active = frame < TOUR.guide ? 0 : frame < TOUR.ready ? 1 : 2;
  const size = portrait ? 104 : 78;
  const step = portrait ? 122 : 136;
  const top = portrait ? 200 : 250;
  const left = portrait ? 100 : 74;
  const float = drift(frame, 1, 4);

  return (
    <AbsoluteFill>
      <Trail d={`M0 ${H * TRAIL_Y}H${W}`} progress={0.12 + ramp(frame, 0, 370, 0, 0.88, (v) => v)} dashes={0.45} />
      {/* The three words are stops on a small trail of their own */}
      <div style={{ position: 'absolute', left: left + 15, top: top + size * 0.6, width: 6, height: step * 2, borderRadius: 6, background: DAY.line }}>
        <div style={{ width: 6, borderRadius: 6, background: ACCENT, height: step * (ramp(frame, TOUR.guide - 8, TOUR.guide + 10) + ramp(frame, TOUR.ready - 8, TOUR.ready + 10)) }} />
      </div>
      {words.map(([word, at], n) => (
        <div key={word}>
          <div style={{ position: 'absolute', left, top: top + n * step + size * 0.6 - 18, width: 36, height: 36, boxSizing: 'border-box', borderRadius: 36, border: `5px solid ${frame >= at ? ACCENT_STRONG : DAY.lineStrong}`, background: frame >= at ? ACCENT_STRONG : DAY.surface, scale: String(frame >= at ? 0.6 + 0.4 * pop(frame, at, 9) : 1) }} />
          <Words text={word} at={at} size={size} color={n === active ? DAY.ink : DAY.muted} style={{ position: 'absolute', left: left + 62, top: top + n * step }} />
        </div>
      ))}
      <SiteFrame x={x} y={y} w={w} h={h} style={{ transform: `translate(${float.x}px, ${float.y}px) scale(${ramp(frame, 0, 370, 0.985, 1.015, (v) => v)})` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: head, height: paneH, overflow: 'hidden' }}>
          {frame < TOUR.guide + 20 && layer(-results * paneH, <div style={{ marginTop: -formScroll, height: (sizes[`form0-${k}`][1] - 22) * scale, overflow: 'hidden' }}><Shot name={`form${form}-${k}`} scale={scale} /></div>)}
          {frame < TOUR.guide + 20 && layer((1 - results) * paneH, <Shot name={`results-${k}`} scale={scale} style={{ marginTop: 14, transform: `translateY(${-ramp(frame, TOUR.search + 34, TOUR.guide + 6, 0, portrait ? 420 : 250)}px)` }} />)}
          {frame >= TOUR.guide - 6 && layer((1 - guide) * paneH, <Shot name={`guide-${k}`} scale={scale} style={{ transform: `translateY(${-guideScroll * scale}px)` }} />)}
          {frame >= TOUR.ready - 6 && layer((1 - ready) * paneH, (
            <div style={{ position: 'absolute', left: (w - rw) / 2, top: (paneH - rh) / 2, transform: `scale(${ramp(frame, TOUR.ready, TOUR.ready + 100, 0.96, portrait ? 1.01 : 1.05)})` }}>
              <Shot name={`ready-${k}`} scale={readyScale} style={{ borderRadius: 12 * readyScale }} />
              <div style={{ position: 'absolute', inset: -9, borderRadius: 14 * readyScale, border: `6px solid ${ACCENT}`, opacity: ramp(frame, TOUR.ready + 22, TOUR.ready + 34) }} />
            </div>
          ))}
          {frame < TOUR.search + 12 && <div style={{ opacity: ramp(frame, TOUR.search + 5, TOUR.search + 11, 1, 0) }}><Cursor x={cur[0]} y={cur[1] - formScroll} clicks={[TOUR.language, TOUR.difficulty, TOUR.search]} /></div>}
        </div>
        <Shot name={`header-${k}`} scale={scale} style={{ position: 'absolute', left: 0, top: 0 }} />
      </SiteFrame>
      {!portrait && (
        <div style={{ position: 'absolute', left: 170, top: H * TRAIL_Y - 260 * 0.93 }}>
          <Panda size={260} look={1} wave={ramp(frame, 280, 290)} />
        </div>
      )}
    </AbsoluteFill>
  );
}

// The board: which column the card is in, and when it leaves for it
const STATUSES = ['interested', 'planning', 'working', 'pr_opened', 'changes_requested', 'merged', 'closed'];
export const MOVES = [{ to: 2, at: 38 }, { to: 3, at: 83 }, { to: 5, at: 128 }];
export const FLIGHT = 22;

function Board({ x, y, w, h, scale }: { x: number; y: number; w: number; h: number; scale: number }) {
  const { frame } = useStage();
  const pitch = 304 * scale;
  let from = 0;
  let column = 0;
  let flying: { a: number; b: number; p: number } | null = null;
  for (const m of MOVES) {
    if (frame >= m.at + FLIGHT) column = m.to;
    else if (frame >= m.at) flying = { a: from, b: m.to, p: ramp(frame, m.at, m.at + FLIGHT) };
    from = m.to;
  }
  const camera = MOVES.reduce((c, m, i) => c + (m.to - (i ? MOVES[i - 1].to : 0)) * ramp(frame, m.at + 2, m.at + FLIGHT + 8), 0);
  const pad = 26;
  const maxCam = pitch * 7 - 16 * scale - (w - pad * 2);
  const camX = Math.min(maxCam, Math.max(0, camera * pitch - (w - pad * 2 - 288 * scale) / 2));
  const [ox, oy] = (sizes['card-m-offset'] as [number, number]).map((n) => n * scale);
  return (
    <SiteFrame x={x} y={y} w={w} h={h} style={{ transform: `translateY(${(1 - pop(frame, 12, 17)) * 220}px)`, opacity: ramp(frame, 12, 20) }}>
      <div style={{ position: 'absolute', left: pad, top: (h - 291 * scale) / 2 - 3, transform: `translateX(${-camX}px)` }}>
        {STATUSES.map((status, i) => (
          <div key={status} style={{ position: 'absolute', left: i * pitch, top: 0 }}>
            <Shot name={!flying && column === i ? `full-${status}-m` : `col-${status}-m`} scale={scale} style={{ borderRadius: 12 * scale }} />
          </div>
        ))}
        {flying && (
          <div style={{ position: 'absolute', left: ox + (flying.a + (flying.b - flying.a) * flying.p) * pitch, top: oy - Math.sin(flying.p * Math.PI) * 26, rotate: `${Math.sin(flying.p * Math.PI) * 4}deg`, scale: String(1 + Math.sin(flying.p * Math.PI) * 0.05), borderRadius: 12 * scale, overflow: 'hidden', boxShadow: `0 ${26 * Math.sin(flying.p * Math.PI)}px 50px rgba(74,42,30,.28)` }}>
            <Shot name={`card-${STATUSES[flying.p < 0.5 ? flying.a : flying.b]}-m`} scale={scale} />
          </div>
        )}
      </div>
    </SiteFrame>
  );
}

const CLIMB = ['M0 0H190', 'M190 0C300 0 250 -112 330 -152S520 -172 470 -272', 'M470 -272C420 -372 560 -412 600 -492'];

/** Scene 5. The same three steps as on the website, on the hill and on the real board */
export function Outcome() {
  const { frame, width: W, height: H, portrait } = useStage();
  const base = H * TRAIL_Y;
  const ox = portrait ? 40 : 0;
  const lens = CLIMB.map(getLength);
  const parts = [ramp(frame, 0, 26), ramp(frame, MOVES[1].at - 26, MOVES[1].at + FLIGHT), ramp(frame, MOVES[2].at - 14, MOVES[2].at + FLIGHT)];
  const seg = parts[2] > 0 ? 2 : parts[1] > 0 ? 1 : 0;
  const pos = getPointAtLength(CLIMB[seg], Math.max(0.01, lens[seg] * parts[seg]))!;
  const moving = parts[seg] > 0 && parts[seg] < 1;
  const size = 230;
  const nodes = [
    { x: 190, y: 0, name: 'Trailhead', text: 'Pick an issue', at: 24, dx: 100, dy: 22 },
    { x: 470, y: -272, name: 'Base camp', text: 'Open a PR', at: MOVES[1].at + FLIGHT, dx: 58, dy: -34 },
    { x: 600, y: -492, name: 'Summit', text: 'Get it merged', at: MOVES[2].at + FLIGHT, dx: 104, dy: -84 },
  ];
  return (
    <AbsoluteFill>
      <Words text="Your open-source journey starts here." at={8} size={portrait ? 98 : 88} color={DAY.ink} align={portrait ? 'left' : 'center'} style={{ position: 'absolute', left: portrait ? 80 : 60, right: portrait ? 80 : 60, top: portrait ? 180 : 82 }} />
      <Board x={portrait ? 70 : 960} y={portrait ? 460 : 282} w={portrait ? 940 : 880} h={portrait ? 500 : 560} scale={portrait ? 1.52 : 1.7} />
      <div style={{ position: 'absolute', left: ox, top: base, width: 0, height: 0 }}>
        <svg width={1} height={1} style={{ position: 'absolute', overflow: 'visible' }} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M80 0 600 -500 760 -250 810 -300 990 0Z" fill="#d8e8d3" stroke={DAY.primary} strokeWidth="6" />
          <path d="M600 -500 540 -442 590 -412 622 -440 660 -406Z" fill={DAY.surface} stroke={DAY.primary} strokeWidth="5" />
          <path d={`M${-ox} 0H${W - ox}`} stroke={ACCENT} strokeWidth="9" strokeDasharray="2 26" opacity="0.45" />
          {CLIMB.map((d, i) => (
            <g key={d}>
              <path d={d} stroke={DAY.surface} strokeWidth="13" />
              <path d={i ? d : `M${-ox} 0H190`} stroke={ACCENT} strokeWidth="11" pathLength={1} strokeDasharray={`${parts[i]} 2`} opacity={parts[i] > 0.005 ? 1 : 0} />
            </g>
          ))}
        </svg>
        {nodes.map((n) => {
          const done = frame >= n.at;
          return (
            <div key={n.name}>
              <div style={{ position: 'absolute', left: n.x - 24, top: n.y - 24, width: 48, height: 48, boxSizing: 'border-box', borderRadius: 48, border: `6px solid ${done ? ACCENT_STRONG : DAY.lineStrong}`, background: done ? ACCENT_STRONG : DAY.surface, scale: String(done ? 0.6 + 0.4 * pop(frame, n.at, 9) : 1) }}>
                {done && <svg viewBox="0 0 24 24" style={{ width: 30, height: 30, margin: 3 }} fill="none" stroke={DAY.canvas} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 13 4 4L19 7" /></svg>}
              </div>
              <div style={{ position: 'absolute', left: n.x + n.dx, top: n.y + n.dy, whiteSpace: 'nowrap', color: DAY.ink, opacity: done ? 1 : 0.55 }}>
                <div style={{ fontFamily: HEADING, fontWeight: 800, fontSize: 35, lineHeight: 1.1 }}>{n.name}</div>
                <div style={{ fontFamily: BODY, fontSize: 26, color: DAY.muted }}>{n.text}</div>
              </div>
            </div>
          );
        })}
        <div style={{ position: 'absolute', left: pos.x - size / 2, top: pos.y - size * 0.93 - (moving ? Math.abs(Math.sin(frame / 3.2)) * 12 : 0) - 20 }}>
          <Panda size={size} flag={frame >= MOVES[2].at + FLIGHT ? pop(frame, MOVES[2].at + FLIGHT, 10) : 0} />
        </div>
      </div>
    </AbsoluteFill>
  );
}

/** Scene 6. The trail becomes the logo */
export function Close() {
  const { frame, width: W, height: H, portrait } = useStage();
  const u = portrait ? 15 : 13;
  const ix = W / 2 - 12 * u;
  const iy = portrait ? 520 : 200;
  const sx = ix + 2 * u;
  const sy = iy + 21 * u;
  const y = H * TRAIL_Y;
  const path = portrait
    ? `M0 ${y}C30 ${y} 32 ${y - 60} 32 ${y - 160}V${sy + 260}S60 ${sy} ${sx} ${sy}`
    : `M0 ${y}C170 ${y} 90 ${sy + 330} 110 ${sy + 180}S300 ${sy} ${sx} ${sy}`;
  const at = 40;
  const line = (from: number, to: number) => ({ pathLength: 1, strokeDasharray: `${ramp(frame, from, to)} 2`, opacity: frame > from ? 1 : 0 });
  const t = portrait ? 950 : 575;
  return (
    <AbsoluteFill>
      <Trail d={path} progress={ramp(frame, 4, at)} />
      <svg viewBox="0 0 24 24" width={24 * u} height={24 * u} style={{ position: 'absolute', left: ix, top: iy, overflow: 'visible' }} fill="none" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 21 11 8 15 14 17 11 22 21Z" stroke={DAY.primary} {...line(at - 2, at + 24)} />
        <path d="M11 8V2" stroke={DAY.primary} {...line(at + 14, at + 24)} />
        <path d="M11 2 16 4 11 6Z" fill={ACCENT} stroke={ACCENT} style={{ transform: `scaleX(${pop(frame, at + 22, 9)})`, transformOrigin: '11px 4px' }} />
      </svg>
      <Words text="Open Source Companion" at={22} size={portrait ? 128 : 128} color={DAY.primary} align="center" style={{ position: 'absolute', left: portrait ? 110 : 60, right: portrait ? 90 : 60, top: t }} />
      <div style={{ position: 'absolute', left: 60, right: 60, top: t + (portrait ? 330 : 178), textAlign: 'center', fontFamily: BODY, fontWeight: 500, fontSize: portrait ? 46 : 50, color: DAY.ink, opacity: ramp(frame, 48, 62), transform: `translateY(${ramp(frame, 48, 66, 24, 0)}px)` }}>Start your open-source journey today.</div>
    </AbsoluteFill>
  );
}
