// The website's own tokens (client/src/index.css): dark mode for the night, light mode for the day
export const NIGHT = { canvas: '#101a2e', surface: '#17233a', sunken: '#1f2e49', line: '#2d3d5a', lineStrong: '#7288ad', ink: '#f3eddd', muted: '#b3bccc', primary: '#9ad0ad', contour: '#22314e' };
export const DAY = { canvas: '#faf5e9', surface: '#fffdf7', sunken: '#f1eada', line: '#ddd2bc', lineStrong: '#857a6b', ink: '#2a2420', muted: '#5f554c', primary: '#1f3d2b', contour: '#e0d3b6' };
export const ACCENT = '#e07a2f';
export const ACCENT_STRONG = '#a85012';
export const HEADING = '"Nunito Variable", sans-serif';
export const BODY = '"Inter Variable", sans-serif';

export const FPS = 30;
export const s = (seconds: number) => Math.round(seconds * FPS);
/** Scene starts, in seconds, as approved in the storyboard */
export const CUTS = { problem: 0, struggle: 5, meet: 10, tour: 15, guide: 20, ready: 24, outcome: 27, close: 34, end: 40 };
/** Where the trail crosses the edges of every scene, as a part of the height */
export const TRAIL_Y = 0.9;
