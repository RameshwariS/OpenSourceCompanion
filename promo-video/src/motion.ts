import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FPS } from './theme';

export const ramp = (frame: number, from: number, to: number, a = 0, b = 1, easing = Easing.bezier(0.45, 0, 0.2, 1)) =>
  interpolate(frame, [from, to], [a, b], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing });
export const pop = (frame: number, at: number, damping = 14) => spring({ frame: frame - at, fps: FPS, config: { damping, stiffness: 120 } });
export const drift = (frame: number, seed: number, amount = 8) => ({
  x: Math.sin(frame / 38 + seed * 1.7) * amount,
  y: Math.cos(frame / 47 + seed * 2.3) * amount,
});
export function useStage() {
  const { width, height } = useVideoConfig();
  return { frame: useCurrentFrame(), width, height, portrait: height > width };
}
