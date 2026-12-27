import { AbsoluteFill } from 'remotion';
import { Ground, useFonts } from './Film';
import { Panda } from './Panda';
import { ACCENT, DAY, HEADING, NIGHT } from './theme';
import { Shot, SiteFrame, sizes } from './ui';

/** 1280x720. Few, very large words: it has to work at the size of a stamp */
export function Thumbnail() {
  useFonts();
  const w = 530;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Ground day={0} move={0.4} />
      <SiteFrame x={734} y={126} w={w} h={402} style={{ transform: 'rotate(-3deg)', border: `4px solid ${DAY.line}` }}>
        <Shot name="home-d" scale={w / sizes['home-d'][0]} />
      </SiteFrame>
      <svg width={1280} height={720} style={{ position: 'absolute' }} fill="none"><path d="M0 672H1280" stroke={ACCENT} strokeWidth="12" /></svg>
      <div style={{ position: 'absolute', left: 60, top: 70, fontFamily: HEADING, fontWeight: 800, fontSize: 110, lineHeight: 1.02, letterSpacing: '-0.02em', color: NIGHT.ink }}>Your first<br />open-source<br /><span style={{ color: ACCENT }}>issue</span></div>
      <div style={{ position: 'absolute', left: 440, top: 672 - 300 * 0.93 }}><Panda size={300} flag={1} /></div>
    </AbsoluteFill>
  );
}
