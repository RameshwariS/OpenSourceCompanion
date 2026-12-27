# Open Source Companion promo video

A 40 second film, made with Remotion, React and TypeScript.

```bash
npm install
npm run studio   # preview and edit
npm run render   # writes both videos and the thumbnail to out/
```

| To change | Edit |
|---|---|
| Scene times and colours | `src/theme.ts` |
| Scenes 1 and 2 (night) | `src/Night.tsx` |
| Scenes 3 to 6 (day) | `src/Day.tsx` |
| Sound effect timing, music level | `src/Film.tsx` |
| Thumbnail | `src/Thumbnail.tsx` |

**Website footage** (`public/footage`) comes from the live site: `npm run capture` films it again and needs Google
Chrome. `ISSUE=/issues/owner/repo/1` picks the featured issue, which must be in the current results to lead the list,
and `ONLY=home,board` limits what is filmed. The board shows sample data, since that page needs an account.

**Music and sounds** are original, made by `python scripts/music.py public/audio` (needs numpy and
soundfile). There is no voiceover. The score runs at 120 bpm with a scene change on a beat every time, so move `CUTS`
in half seconds and change the times in `music.py` with them.
