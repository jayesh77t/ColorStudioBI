# ColorStudio BI

A browser-based **Power BI theme designer**. Design a color theme, see it applied to a live, interactive dashboard preview, check it for accessibility, and export a JSON file that Power BI Desktop can load.

No account, no database. Your themes live in your browser.

## Features

**Design**
- **54 curated presets** in 9 categories (Professional, Nature, Minimal, Vibrant, Dark, Pastel, Industry, Colorblind-Safe), with search, favorites and hover/focus live preview.
- **Color editor** for every theme role (accents, surfaces, text, borders, good/neutral/bad) and up to 12 chart data colors, with HEX/RGB/HSL input, reorder, copy and reset.
- **Palette generator** from a seed color: complementary, analogous, triadic, split-complementary, tetradic, monochromatic, pastel, dark, professional, random and a colorblind-safe (Okabe-Ito) mode.
- **Image color picker**: extracts a palette from a PNG, JPG or WEBP using k-means, entirely in the browser. Images are never uploaded.
- **AI theme prompt** (optional): describe a brand or mood and get a full theme from Gemini.
- **Typography, layout and chart styling**: font family, sizes, card radius/padding/shadow, grid gaps, legends, tooltips, line and bar styling.

**Preview**
- Five dashboard templates: Revenue, Sales, Finance, HR, Marketing.
- Desktop, tablet and mobile frames, zoom, and a full-screen mode.
- Undo and redo (Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z or Ctrl+Y) with 50 steps. A slider or color-picker drag counts as one step.

**Accessibility tools for your theme**
- WCAG contrast audit with one-click automatic fixes.
- Color vision deficiency simulator (deuteranopia, protanopia, tritanopia, monochrome) and a check that your first four chart series stay distinguishable.

**Power BI**
- **Export** a schema-compatible theme JSON, with options for chart backgrounds, KPI card backgrounds, transparent text boxes and shapes, and drop shadows.
- **Import** an existing theme JSON with validation and a confirmation step.
- **Live JSON editor** that stays in sync with the preview.
- **Saved themes** in localStorage: save, rename, duplicate, export and delete.

## Quick start

Requires **Node.js 22.12 or newer**.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Set `PORT` to use another port.

Production:

```bash
npm run build
npm start
```

## Optional: AI theme generation

Everything except the **AI** tab works without any setup. Without a key, the AI endpoint answers `503` with a clear message.

To enable it, create `.env.local` in the project root:

```
GEMINI_API_KEY=your-key
```

## Configuration

All variables are optional except `GEMINI_API_KEY` for the AI tab. Real environment variables override `.env.local`, which overrides `.env`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `GEMINI_API_KEY` | none | Enables AI theme generation |
| `GEMINI_MODEL` | `gemini-4-hydrogen` | Model name passed to the Gemini API. Set this if your key uses a different model. |
| `TRUST_PROXY` | `1` on Cloud Run, otherwise off | Number of reverse proxies in front of the app, so rate limiting sees real client IPs |
| `FRAME_ANCESTORS` | same origin only | Space-separated origins allowed to embed the production app in an iframe |
| `NODE_ENV` | `development` | `npm start` sets this to `production` |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Express + Vite dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm start` | Serves `dist/` in production mode. Run `npm run build` first. |
| `npm run typecheck` | TypeScript in strict mode |
| `npm run lint` | Oxlint with `jsx-a11y` and React hooks rules, warnings treated as errors |
| `npm test` | Vitest: unit, component, server and accessibility tests |
| `npm run check` | Typecheck, lint, tests and build in one go |
| `npm run clean` | Removes `dist/` and `coverage/` |

## Tech stack

React 19, TypeScript 7 (strict), Vite 8, Tailwind CSS 4, Zustand 5, lucide-react. Express 4 for the API and static hosting, Helmet and express-rate-limit for hardening, `@google/genai` for Gemini. Tested with Vitest, Testing Library, Supertest and axe-core. Linted with Oxlint.

## Project structure

```
server.ts                 Entry point: wires the API to Vite (dev) or dist/ (production)
server/
  app.ts                  Express app: security headers, rate limit, /api/ai/generate-theme
  aiTheme.ts              Request validation, prompt building, AI output validation
  gemini.ts               Gemini client behind a small injectable interface
src/
  components/
    dashboard/            Preview canvas, KPI row and charts
    panels/               Sidebar tools (colors, presets, AI, JSON, saved, ...)
    modals/               Import and export dialogs
    ui/                   Shared accessible primitives (Modal, SegmentedControl, SliderField, ...)
    workspace/            Top toolbar and tool rail
  store/                  Zustand store, undo history, debounced persistence
  utils/                  Color math, contrast, Power BI JSON, image extraction, sanitizing
  data/                   Presets and sample dashboard data
```

## Security

- Strict **Content-Security-Policy** in production (no inline scripts, no `eval`), plus `X-Content-Type-Options`, frame protection, `Permissions-Policy` and other Helmet defaults. The policy is off in development because Vite's hot reload needs inline scripts.
- The AI endpoint validates input (prompt length and mode), rate-limits to 10 requests per minute per client, times out after 25 seconds, and returns generic errors. Provider details stay in the server log.
- User text is passed to the model as an escaped data string, and the model's reply is validated field by field before it reaches the browser. The browser validates it again.
- Anything crossing a trust boundary (localStorage, imported JSON, AI output) is sanitized: colors must be valid hex, numbers are clamped, enums are checked, and font names are restricted to safe characters.
- Uploaded images are checked for type, file size and pixel count, and are processed locally.
- `npm audit` reports 0 known vulnerabilities at the time of writing.

## Accessibility

- Keyboard operable throughout: modals trap focus and restore it on close, presets and charts work with the keyboard, and drag-and-drop color reordering has up/down buttons.
- Skip link, landmarks, labelled controls, live regions for notifications, and `prefers-reduced-motion` support.
- Visible focus indicators and AA contrast in the app interface. The dashboard preview shows whatever colors you design, so use the Accessibility tab to audit them.
- Automated checks: axe-core runs in the test suite across every panel, dialog, dashboard template and device size.

## Performance

- Panels and dialogs are code-split and load on demand.
- Charts are memoized, and sample data is only regenerated when its filters change.
- Edits are persisted with a short debounce instead of on every input event.
- Hashed assets are served with a one-year immutable cache.

## Testing

```bash
npm test
```

Covers color math and contrast, theme sanitizing, Power BI JSON import/export (including a round trip of every preset), the store and undo history, the server endpoint (validation, rate limiting, timeouts, error mapping, security headers), and the main UI flows with accessibility assertions. Tests run with at most two workers because each jsdom worker uses a lot of memory.

## Privacy

Themes, saved themes and favorites stay in your browser's localStorage. Image colors are extracted locally. Only the text prompt typed into the AI tab is sent to the server, and then to Gemini. Interface fonts load from Google Fonts, so your browser contacts Google to download them.

## Using a theme in Power BI Desktop

1. Click **Export** and download the `.json` file.
2. In Power BI Desktop, open **View → Themes → Browse for themes**.
3. Select the file.

## Known limitations

- A few built-in presets (for example Pastel Pink and Viridis Safe) have preview text that falls slightly below WCAG AA contrast. The Accessibility tab flags this and can fix it for you.
- The default AI model name is `gemini-4-hydrogen`. If AI generation fails with a model error, set `GEMINI_MODEL`.

## License

No license file is included yet. Add one before publishing if you want others to be able to reuse the code.
