# Client

The React app (Vite, Tailwind CSS v4). See the README in the folder above for the whole project.

```bash
npm run dev      # start the app
npm run lint
npm run build    # also writes the guide as static HTML
npm test         # needs a build first
```

## The trail guide theme

| To change | Edit |
| --- | --- |
| The product name | `src/config/brand.js`, the only place it is written |
| Colors, light and dark | The tokens at the top of `src/index.css` |
| Fonts | `--font-heading`, `--font-sans` and `--font-mono` in the same file |
| Progress steps and success messages | `src/constants/contribution.js` |
| Difficulty names | `src/constants/difficulty.js` |

Rules the theme follows:

- Use tokens (`bg-surface`, `text-ink-muted`), never a color value or a stock Tailwind color. `tests/theme.test.js` fails otherwise, and also when a text color no longer meets WCAG AA.
- Orange is for main actions (`btn-primary`) and progress only. Text on it is dark bark, because cream and white are too light to read there. For small orange text and lines use `accent-strong`.
- The red panda (`RedPanda.jsx`) is only for onboarding, empty states and success moments.
- Contour lines (`ContourLines.jsx`) are only for the landing page hero and empty states, and never behind text.
- Buttons, labels and navigation use the real terms: issue, PR, merge, review. Trail words are for difficulty badges, progress steps and success messages.
