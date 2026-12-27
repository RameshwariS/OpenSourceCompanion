// node scripts/render.mjs stills Landscape 60 200 ...   -> out/stills/*.jpg
// node scripts/render.mjs video Landscape [scale]       -> out/*.mp4
// node scripts/render.mjs thumbnail                     -> out/*.png
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
const [mode, id = 'Thumbnail', ...rest] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: new URL('../src/index.ts', import.meta.url).pathname });
const composition = await selectComposition({ serveUrl, id });
const NAMES = { Landscape: 'open-source-companion-1920x1080', Vertical: 'open-source-companion-1080x1920', Thumbnail: 'open-source-companion-thumbnail' };
if (mode === 'stills') {
  const frames = rest.map(Number);
  const next = async () => { for (let f; (f = frames.shift()) !== undefined; ) await renderStill({ serveUrl, composition, frame: f, scale: 0.5, imageFormat: 'jpeg', output: `out/stills/${id}-${String(f).padStart(4, '0')}.jpg` }); };
  await Promise.all([next(), next(), next()]);
} else if (mode === 'thumbnail') {
  await renderStill({ serveUrl, composition, output: `out/${NAMES[id]}.png` });
} else {
  const scale = Number(rest[0] ?? 1);
  let shown = -1;
  await renderMedia({ serveUrl, composition, codec: 'h264', crf: scale < 1 ? 28 : 17, scale, imageFormat: 'jpeg', jpegQuality: 95, audioBitrate: '256k', concurrency: 4, outputLocation: `out/${NAMES[id]}${scale < 1 ? '-draft' : ''}.mp4`,
    onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p > shown) console.log(id, `${(shown = p) * 10}%`); } });
}
console.log(id, 'done');
