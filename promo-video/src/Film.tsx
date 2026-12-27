/**
 * "Find the trail": a 40 second film for Open Source Companion.
 * Stage: a hiking map, from a midnight blue night to a cream morning (the website's two themes).
 * One orange trail leaves every scene where it enters the next, so all cuts are one walk to the right.
 */
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolateColors, staticFile } from 'remotion';
import { useState } from 'react';
import '@fontsource-variable/nunito/wght.css';
import '@fontsource-variable/inter/wght.css';
import { LINES } from './contours';
import { Close, FLIGHT, MOVES, Meet, Outcome, TOUR, Tour } from './Day';
import { Problem, Struggle } from './Night';
import { ramp, useStage } from './motion';
import { CUTS, DAY, NIGHT, s } from './theme';
import { PAN, Pan } from './ui';

export function useFonts() {
  useState(() => {
    const handle = delayRender('fonts');
    Promise.all([document.fonts.load('800 40px "Nunito Variable"'), ...[400, 500, 600].map((w) => document.fonts.load(`${w} 40px "Inter Variable"`))]).then(() => continueRender(handle));
  });
}

/** 0 is night, 1 is day */
export function Ground({ day, move = 0 }: { day: number; move?: number }) {
  const { width: W, height: H, portrait } = useStage();
  const mix = (a: string, mid: string, b: string) => interpolateColors(day, [0, 0.5, 1], [a, mid, b]);
  const glow = Math.sin(day * Math.PI);
  const w = portrait ? H * 2.2 : W * 1.5;
  return (
    <AbsoluteFill style={{ background: mix(NIGHT.canvas, '#d79a7c', DAY.canvas) }}>
      <AbsoluteFill style={{ opacity: glow, background: 'radial-gradient(75% 90% at 50% 105%, #ffd9a0, rgba(240,149,90,.55) 45%, transparent)' }} />
      <svg viewBox="0 0 1200 600" width={w} height={w / 2} preserveAspectRatio="xMidYMid slice" fill="none" strokeWidth="1.5" style={{ position: 'absolute', left: -move * (w - W), top: (H - w / 2) / 2 }}>
        <path d={LINES} stroke={mix(NIGHT.contour, '#e0ab8b', DAY.contour)} />
      </svg>
    </AbsoluteFill>
  );
}

const SCENES = [
  { from: CUTS.problem, to: CUTS.struggle, el: <Problem /> },
  { from: CUTS.struggle, to: CUTS.meet, el: <Struggle /> },
  { from: CUTS.meet, to: CUTS.tour, el: <Meet /> },
  { from: CUTS.tour, to: CUTS.outcome, el: <Tour /> },
  { from: CUTS.outcome, to: CUTS.close, el: <Outcome /> },
  { from: CUTS.close, to: CUTS.end, el: <Close /> },
];

// Sound effects: name, frame, volume. The music is written at 120 bpm, so a beat is 15 frames and every
// scene starts on one. Clicks and landings sit on the same grid.
type Fx = [name: string, at: number, volume: number];
const on = (scene: number, list: Fx[]): Fx[] => list.map(([name, at, volume]) => [name, s(scene) + at, volume]);
const FX: Fx[] = [
  ...on(CUTS.problem, [['keys', 8, 0.5], ['pop1', 18, 0.42], ['pop2', 34, 0.42], ['pop3', 50, 0.42], ['pop4', 66, 0.45], ['pop5', 82, 0.42], ['keys', 92, 0.35]]),
  ...on(CUTS.struggle, [['whoosh', -4, 0.4], ['card', 14, 0.5], ['card', 32, 0.55], ['card', 52, 0.6], ['card', 70, 0.65], ['huh1', 50, 0.4], ['huh2', 59, 0.42], ['huh3', 68, 0.45]]),
  ...on(CUTS.meet, [['whoosh', -4, 0.6], ['steps', 28, 0.4], ['pop4', 54, 0.4]]),
  ...on(CUTS.tour, [
    ['whoosh', -4, 0.45], ['pop1', 6, 0.35],
    ['click', TOUR.language, 0.75], ['click', TOUR.difficulty, 0.75], ['click', TOUR.search, 0.9],
    ['slide', TOUR.search + 4, 0.55], ['scroll', TOUR.search + 36, 0.4],
    ['slide', TOUR.guide - 6, 0.55], ['pop3', TOUR.guide, 0.45], ['scroll', TOUR.guide + 36, 0.45], ['scroll', TOUR.guide + 84, 0.45],
    ['slide', TOUR.ready - 6, 0.55], ['pop5', TOUR.ready, 0.45], ['pencil', TOUR.ready + 20, 0.45],
  ]),
  ...on(CUTS.outcome, [
    ['whoosh', -4, 0.45],
    ...MOVES.flatMap(({ at }, i): Fx[] => [['slide', at, 0.4], ['card', at + FLIGHT, 0.45], ...(i ? [['steps', at - 10, 0.4] as Fx] : [])]),
    ['step1', 24, 0.45], ['step2', MOVES[1].at + FLIGHT, 0.55], ['success', MOVES[2].at + FLIGHT, 0.6],
  ]),
  ...on(CUTS.close, [['whoosh', -4, 0.4], ['pencil', 6, 0.4], ['pencil', 38, 0.45], ['pop5', 62, 0.45], ['logo', 60, 0.6]]),
];

export function Film() {
  useFonts();
  const { frame } = useStage();
  const start = s(CUTS.meet);
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Ground day={ramp(frame, start - 8, start + 34, 0, 1, (t) => t)} move={frame / s(CUTS.end)} />
      {SCENES.map(({ from, to, el }, i) => {
        const length = s(to) - s(from);
        const last = i === SCENES.length - 1;
        return (
          <Sequence key={from} from={s(from)} durationInFrames={length + (last ? 0 : PAN)}>
            <Pan length={length} first={i === 0} last={last}>{el}</Pan>
          </Sequence>
        );
      })}
      <Audio src={staticFile('audio/music.wav')} volume={0.52} />
      {FX.map(([name, at, volume], i) => (
        <Sequence key={i} from={at}><Audio src={staticFile(`audio/${name}.wav`)} volume={Math.min(1, volume * 1.35)} /></Sequence>
      ))}
    </AbsoluteFill>
  );
}
