# tsechoev.dev

An interactive terminal portfolio for Bogdan Tsechoev. Next.js 16.4.4, React 19.3.1,
TypeScript, App Router, and static export. Hosted on GitHub Pages.

## Develop

Node.js 22.18+ (or 24+) and npm are required. `.nvmrc` selects Node.js 22.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. `npm run preview` serves the production `out/` directory.

## Checks

```sh
npm run check
npm run build
```

For desktop/mobile browser checks, run `npx playwright install --with-deps chromium`
once, then `npm run test:e2e` after building. Screenshots are written to the ignored
`test-results/` directory. The preview server binds only to loopback.

The build generates `out/`, including server-rendered introductory content and
command discovery, the downloadable CV, Open Graph image, robots, and sitemap.
JavaScript enables command execution; CV and email links also work without it.

Quality gates and the review record are documented in [development](docs/development.md)
and [code review](docs/code-review.md).

## Commands and controls

`whoami`, `experience`, `skills`, `opensource`, `education`, `contact`, `cv`,
`atlas [--globe]`, `play intro`, `stop`, `help`, `history`, `clear`, `theme [dark|light]`, `pwd`.

Aliases: `about`, `oss`, `resume`, `countries`, `ls`.

Enter submits; Tab cycles command completions; Up/Down navigate history and
restore the unfinished input. Escape clears input; Ctrl+L clears output; Cmd+L keeps its browser behavior.
Ctrl+C cancels a draft without executing or recording it. Ctrl+U deletes before
the cursor; Ctrl+K deletes after it. Text selection preserves Ctrl+C copying.
Tab shows ambiguous completions. Desktop starts at the prompt; background clicks
refocus it. The borderless prompt uses a blinking block cursor (steady
with reduced motion). Mobile retains its keyboard and explicit submit button.
Commands append to scrollback, capped at 100 entries. Only output scrolls; the
prompt stays visible. New commands follow output to the prompt, like a shell; long answers remain in scrollback. `clear` and Ctrl/Cmd+L remove output and the welcome message
without deleting command recall. Reading older output does not trigger scrolling.
The welcome and help output use plain text, without command buttons or accordion menus. History and appearance remain session-local;
no analytics, cookies, remote fonts, API calls, or shell execution are involved.
Martian Mono (SIL Open Font License) is bundled from `@fontsource/martian-mono`
through `next/font/local`, with local WOFF2 files and no Google Fonts requests.

## Content and structure

- `spec/site-spec.md`: product and interaction contract.
- `src/lib/profile.ts`: November 2026 CV-based content and country dataset.
- `src/lib/commands.ts`: pure command parser and completion.
- `src/components/terminal.tsx`: interactive shell.
- `src/components/output.tsx`: command output views.
- `src/components/commands/`: individual content commands, selected by a typed registry.
- `src/hooks/use-terminal.ts`: session state, keyboard controls and cursor tracking.
- `src/app/`: routes, metadata, global styles.
- `tests/`: command and interaction tests.
- `public/bogdan-tsechoev-resume.pdf`: supplied CV.
- `public/bogdan-tsechoev-resume.md`: Markdown transcription of the supplied PDF, with the same wording and contact links. Update both formats together when the CV changes.
- `public/og.svg`: editable social-image source; `public/og.png` is the shared asset.

Atlas entries use `{ name, code }` in `countries`, ordered alphabetically.
The 19 entries come from Bogdan's atlas screenshots; the output has no regional
groups, cities or visit statistics. No entries are inferred from residence or
employment. Open-source entries link to the CV's two
repositories, not fabricated individual PRs or live contribution counts.

## ASCII globe

`atlas --globe` renders a rotating ASCII sphere with visited country/territory
polygons filled in green. `countries --globe` works through the existing alias;
`atlas` without a flag shows the list. There is no standalone `globe` command.
Small territories can be below the raster or ASCII resolution; no point markers
or enlarged borders stand in for them. The view has pause/resume and a link to
the full `atlas` list. The renderer and masks use ordinary imports; there is no dynamic globe loader.
Canvas draws cached glyph sprites without per-frame React/DOM changes.
Drag in any direction or use all four arrow keys to position the sphere; release
adds decaying multi-axis inertia. The quaternion trackball supports pole crossings
and roll near the rim. Touch gestures rotate the globe; scroll the page outside it. Pause and reduced motion disable automatic movement and inertia.
Frames follow the display/browser requestAnimationFrame cadence without a fixed FPS cap.
Rotation follows requestAnimationFrame with elapsed-time
angular movement, so speed does not depend on refresh rate. Rotation stops
for reduced motion, offscreen output, hidden tabs and unmounted history entries.

Surface-normal lighting stays fixed above and to the left while the map rotates.
Ocean, neutral land and green visited areas share ambient light and limb darkening.
Character density and brightness carry the shading. The denser responsive ASCII
grid keeps the physical globe size. Visible-sphere normals and lighting are cached;
the orientation matrix maps them to geographic coordinates each frame. Glyph clipping smooths the silhouette and muted blue oceans
separate unvisited land from water. High-DPI rendering is capped at 2×.

Geography comes from [Natural Earth](https://www.naturalearthdata.com/), distributed
by [world-atlas](https://github.com/topojson/world-atlas). The checked-in land mask
and visited polygon mask total about 54 KB; geometry tools are development-only.
No map service, external request or backend is needed at runtime. Attribution and
the redistribution license ship in `public/world-atlas-license.txt`.

After changing the atlas list, regenerate geometry with Node.js 22.18+:

```sh
npm run generate:globe
```

`scripts/generate-globe-data.ts` samples land outlines and fills the selected
country shapes. Projection and ASCII rendering live in
`src/lib/globe.ts`; Canvas painting and its glyph cache are in
`src/lib/globe-canvas.ts`. Animation lifecycle lives in `src/hooks/use-globe.ts`,
with frame-independent inertia in `src/lib/globe-motion.ts` and trackball math
in `src/lib/globe-orientation.ts`.

## Deployment

Pushing to `main` runs unit/interaction tests, typecheck, build, desktop/mobile
browser tests, and deploys `out/` to GitHub Pages.
`public/CNAME` preserves the custom domain. `output: "export"` deliberately avoids
runtime-only features such as server actions or ISR: this terminal needs no server.
Production changes take effect only after the workflow successfully deploys.

## License

CC BY-NC-ND 4.0.

### Globe profiling

With a preview server running, compare the same three-second Chromium window:

```sh
node --experimental-strip-types scripts/benchmark-globe.ts http://127.0.0.1:3000/
```

The script reports DOM changes, paint counts and CDP task/script/layout time.
Headless rendering and host load affect timing; these are local diagnostics,
not device-wide performance guarantees.

The globe also has a rare comet Easter egg. A pass is scheduled after 45–120
seconds of active animation, with another quiet interval after it ends. Direction,
angle, tint and front/back depth vary; the sphere fully occludes background
sparks. Comets share the existing pause, reduced-motion and visibility lifecycle.
There are no comet timers or additional network assets.

The canonical globe page is `/profile/atlas/`. The old `/simple/travel/` URL
redirects there without JavaScript; `travel` remains a compatibility command alias.

## Prerecorded audio

Simple has a compact audio row below the role, with play/pause, duration and a
transcript toggle. Terminal supports
`play intro`, `stop`, and the hidden `sudo hire me` Easter egg. Audio is only
requested after interaction. Clear, Ctrl+L, Ctrl+C and route unmount stop playback.
The player handles loading, pause/resume, completion and retryable errors without
replaying historical command output. Voices are disclosed as AI-generated.

Approved recordings ship as `public/audio/intro.mp3`
(voice `JzWc4a3twFzkLcv2RM00`) and `public/audio/hire.mp3`
(voice `weA4Q36twV5kwSaTEL0Q`). Approved scripts live in `src/lib/audio.ts`.
Generated once with ElevenLabs using `eleven_multilingual_v2`, they are served as
ordinary static assets. Never store API credentials in this repo.
There are no ElevenLabs runtime calls, SDKs or browser credentials.

## Paperboat

`/paperboat/` is a standalone meditative Three.js scene with the shared site
header: an origami boat, endless seeded stream, small cascades and stones.
Launch and watch; drag or use arrow keys to slowly turn the orthographic camera.
Space pauses a focused canvas. Sound is opt-in. New stream chooses a fresh seed;
`/paperboat/?seed=42` reproduces a journey. There is no boat steering or score.

Three.js is dynamically imported only by this route. River and reduced capsule
physics are pure TypeScript; eight recycled chunks and a floating render origin
bound resources. See [engineering notes](docs/paperboat/engineering.md) and
[experience contract](docs/paperboat/spec.md).

Profile is served at `/profile/`. Legacy `/simple/`, `/simple/atlas/` and `/simple/travel/` are static HTML redirects (including without JavaScript); canonical metadata and sitemap use `/profile/` routes.
With JavaScript enabled, compatibility redirects also preserve query parameters and section fragments. Without JavaScript, the HTML fallback opens the canonical page root.
