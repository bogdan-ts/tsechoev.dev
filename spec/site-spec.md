# Terminal portfolio contract

An English-language interactive terminal portfolio. Only the terminal: a plain
full-page background, self-hosted Martian Mono via next/font/local, restrained green accents, no site header,
footer, decorative window controls, borders, status bars, or oversized hero.
On first load show a short introduction and the full
command list, server-rendered for SEO and no-JavaScript visitors, with ordinary
contact/CV links. Show detailed `whoami` output only when requested.

## Content

Use the November 2026 supplied CV: Senior Full-Stack Engineer, Manila, Philippines,
open to any time zone, bogdan.tsechoev@gmail.com. Postgres.ai ended February 2026.
Do not infer current employment or hiring availability. Open source links to the
two CV repositories with contribution context, not invented PRs or counts. Atlas
uses the 19 entries in Bogdan's supplied atlas screenshots, including Hong Kong
and Macau as separate territories. Render one alphabetical list of names, without
regional groups, cities, notes or visit statistics. Replace the PDF.

## Commands

- `whoami` / `about`: identity, summary, selected measurable outcomes.
- `help` / `ls`: all commands with descriptions.
- `experience`: three roles and achievements.
- `skills`: grouped technologies and languages.
- `opensource` / `oss`: PostgresAI and Database Lab Engine contributions.
- `education`: both degrees.
- `contact`: email, GitHub, LinkedIn; no automatic navigation.
- `cv` / `resume`: download link to the new PDF.
- `atlas` / `countries`: supplied countries and territories in one list.
- `atlas --globe` / `countries --globe`: rotating ASCII Earth with visited areas filled.
  `globe` is not a standalone command. Reject unknown or repeated atlas flags
  with `Usage: atlas [--globe]`; Tab completes the atlas flag.
- `history`: session commands including itself.
- `clear`: clear output, retain history.
- `theme [dark|light]`: toggle or select theme.
- `pwd`: a virtual path, not a real server path.

Trim whitespace, ignore command-name case, treat blank input as a no-op. Unknown
commands and invalid arguments return helpful errors. Never execute shell input;
render it as text. Append each command and answer to scrollback, preserving the
welcome until clear. Keep the last 100 output entries with stable identities;
keep command recall separately for Up/Down without truncating it with scrollback.
The terminal fills the viewport; only its output scrolls, while the prompt stays
visible at the bottom. The scroll container spans the full viewport width, placing
its scrollbar at the right screen edge. Apply small inner text padding (16px on
desktop, 12px on mobile), with no outer frame or margins around the terminal.
After submitting a command, follow the newest output to the prompt, like a shell. Long history scrolls inside the viewport-sized terminal, never the outer page. Stop asynchronous following when the visitor scrolls back. Clear and Ctrl/Cmd+L remove scrollback
and the welcome message, but retain command recall.
Tab cycles completions, Up/Down
recall history and restore the input draft, Ctrl/Cmd+L clears output, Escape clears
input. Ctrl+C cancels the draft with a visible ^C and never executes or records it;
preserve Ctrl+C when text is selected for copying. Ctrl+U deletes before the cursor,
Ctrl+K deletes after it. Ambiguous Tab completions are shown as terminal text.
The prompt has no input box or placeholder; a focused prompt has a blinking block
cursor that follows typing, selection and horizontal scrolling (steady with reduced motion). Desktop fine-pointer users start with
input focus; clicking terminal background focuses input without hijacking links,
buttons, or text selection. Quick-command buttons support touch. No initial mobile autofocus. Use a
labelled input, live status, visible focus, reduced-motion support, and no overflow
at 375px. Do not persist personal command history.

## Architecture and acceptance

Latest stable Next.js/React, App Router, TypeScript, static export to `out/` for
existing GitHub Pages hosting. Server-rendered initial content and isolated client
terminal. Metadata, Open Graph image, sitemap and robots; no remote font requests
or unnecessary backend. Command tests first, then implementation, interaction
tests, typecheck, production build and desktop/mobile browser smoke checks.

Keep each content command in its own readable React component. The output renderer
uses an exhaustive typed component registry; command metadata and profile data
remain separate from presentation. Keep session/input logic in a terminal hook,
not mixed into command views. Shared prompt and command-list markup is reused.
Review all site copy with stop-slop; preserve CV facts and numerical claims.

## ASCII globe

Render an orthographic sphere using bundled Natural Earth masks, not random
characters or network maps. Fill visited country/territory polygons in the accent
colour; leave other land neutral. Do not use point markers or enlarge small
territories. Derive the visited mask from the same 19 atlas entries. The raster
and ASCII resolutions limit small-border detail. Link to `atlas` for names.
Start facing Asia.

Use responsive character dimensions, retaining a circular appearance and no
horizontal overflow at 375px. Rotation is deterministic on initial render, runs
at browser frame cadence with requestAnimationFrame and elapsed-time-based angular motion,
and has an accessible pause/resume control. Disable motion
for reduced-motion users and stop timers when offscreen, the tab is hidden, or
the output is cleared. Animation must not scroll the terminal or steal focus.
Keep text accessible without announcing each ASCII animation frame. The command
works offline after page assets load; preserve SSG and no runtime API dependency.
Keep projection/rendering separate from React and test front/back clipping,
rotation, polygon coverage, pause, reduced motion and timer cleanup.

The globe must read as a lit sphere, not a flat disc. Compute a camera-fixed light
from the upper left using surface normals, ambient light and limb darkening.
Apply the same lighting to ocean, land and visited polygons, combining character
density with quantized brightness. Visited areas retain their green material but
must not bypass shading. Use a denser responsive grid while preserving the
displayed physical size and circular proportions. Cache geometry/light samples
per resolution so animation frames only rotate and sample the geographic masks.

# Simple version

- Header links between Terminal (`/`) and Profile (`/profile/`), identifying the current version.
- Simple is statically rendered, usable without JavaScript, with Whoami (`/profile/`) and Atlas (`/profile/atlas/`) on separate pages.
- Whoami includes description, experience, skills, open source, education, contact and CV, shared with the terminal command.
- Atlas stays separate, with 19 places, no cities or regions, and an automatically displayed globe above the list.
- Preserve terminal keyboard and scrollback behavior; both versions fit mobile widths.

## Canvas globe and interaction

- Keep ASCII geography and visited-country fills; render animation to one accessible canvas, without per-frame React state or DOM changes.
- Use ordinary globe imports with no dynamic loader, in both versions.
- Use every browser requestAnimationFrame callback with no FPS selector or fixed cap; rotation uses elapsed time, not frame count.
- Horizontal pointer dragging rotates the globe; release adds decaying inertia. Pause stops automatic rotation and inertia but allows manual positioning. Reduced motion disables automatic movement and inertia.
- Suspend work offscreen, in hidden tabs. Cancel animation and observers on unmount.
- Preserve mobile vertical scrolling outside the globe, keyboard arrow positioning, pause controls, theme changes, local fonts and high-DPI sharpness.
- Improve land/ocean contrast and clip glyphs to a smooth circular limb. No external runtime services or Worker.
- Compare DOM node counts and Chromium task/layout time over the same three-second desktop animation window; report observations rather than universal speed claims.

## Rare comet Easter egg

- Schedule one comet after 45–120 seconds of active animation, then another 45–120 seconds after the previous pass ends. Never spawn a burst or overlap passes.
- Randomize direction, crossing angle, warm/cool tint and foreground/background depth. Draw a short-lived ASCII head, fading tail and twinkling sparks.
- Background trails are occluded by the full sphere silhouette, not visible through gaps between ASCII characters. Foreground trails cross in front.
- Use the existing Canvas clock/FPS/lifecycle: freeze on pause, reduced motion, offscreen and hidden tabs. No extra timers, React frame updates or network assets.

## Repository quality contract

- Preserve published commands, content, URLs, static export, native display cadence and comet behavior.
- Command transitions must be pure and safe when multiple commands are dispatched in one React batch. IME composition must not trigger terminal shortcuts or command execution.
- Separate terminal domain transitions, caret/scroll DOM synchronization and rendering. Keep stable callbacks so typing does not re-render historical content.
- Separate globe environment observation, pointer control and Canvas resource ownership. Dispose all observers/frames; handle unavailable Canvas contexts without throwing or displaying an empty interactive surface.
- Cache Canvas font metrics outside the frame loop; bound sprite caches and avoid non-null assertions around browser resources.
- Each static page must have matching canonical and Open Graph URLs. Keyboard focus, no-JavaScript profile/list content and mobile scrolling must remain usable.
- Enforce formatting, lint, strict TypeScript (including e2e), unit tests, static build and browser/accessibility checks in CI. Pin installed dependency versions and document local quality checks.

- Initialize the random comet schedule only after mounting/starting animation, never during static rendering.

## Free globe orientation

- Use a quaternion trackball for dragging in any direction, including pole crossings and roll near the rim. Do not clamp latitude or introduce Euler-angle gimbal lock.
- All four arrow keys rotate around screen-relative horizontal/vertical axes. Inertia follows the last drag axis and decays with elapsed time; auto-spin remains independent of frame rate.
- Keep illumination camera-fixed. Cache visible-sphere normals/lighting independently of orientation; rotate normals into geographic coordinates per frame.
- Capture touch gestures on the globe for full-axis control. Normal page scrolling remains available outside it. Pause/reduced motion stop automatic movement but allow manual positioning.

## Atlas page naming

The simple-mode globe page is named Atlas in navigation, its heading and metadata. The canonical URL is `/profile/atlas/` and the primary terminal command is `atlas [--globe]`. Keep legacy `/simple/travel/` as an immediate static redirect and `travel` as an undocumented compatibility alias; `countries` also remains an alias. Only the canonical route belongs in the sitemap.

## Prerecorded audio introduction

- Simple profile offers Listen to my intro, pause/resume, a readable transcript,
  and an AI-generated voice / ElevenLabs disclosure. No autoplay.
- Terminal supports `play intro` (and `play`), `stop`, and hidden `sudo hire me`.
  The Easter egg speaks the approved robot line and shows normal contact links.
- One active audio element per mounted surface; switching tracks stops the old
  track. Repeated play restarts, pause resumes from the same position. Clear,
  Ctrl+L, Ctrl+C and unmount stop playback. History never replays old audio.
- Audio is fetched only after explicit interaction, from same-origin static
  `/audio/intro.mp3` and `/audio/hire.mp3`. No runtime synthesis or API key.
- Playback errors leave contacts usable and offer a retry, not false success.
- Approved generated MP3 files ship with the static export; never publish without
  both recordings. Secrets are not part of the repository or build.

### Audio presentation refinement

Keep the Simple player inside the About section, directly below the role and
before the summary, not as a separate profile-grid item. Use a compact borderless
play/pause row with one small icon, a stable recording label and duration. Show
Stop as an icon only during playback; keep its accessible name. A quiet
Transcript toggle reveals approved text and the AI voice credit. Preserve
44px touch targets, keyboard focus, lazy audio and retry behavior. Terminal
shares the compact controls; no oversized two-button panel or extra label.

## Shared header geometry

Terminal and every Simple route use the same SiteHeader geometry, including
height, padding, bottom border, title position, navigation position and theme
toggle size. Simple must not override header spacing or remove its border.
Switching versions or opening Atlas must not move the header at desktop or
mobile widths, in either saved theme. Keep Terminal's current header as the
reference; document typography below it remains unchanged.

## Code-audit regression contract — December 8, 2026

- Theme commands are case-insensitive end to end: parser, document theme and persistence agree.
- If browser storage is readable but not writable, the current user selection still takes effect in memory. Successful writes restore normal persisted/cross-tab behavior.
- Paperboat orbit has one primary pointer owner; secondary touches, unrelated pointer endings and non-primary buttons do not move or terminate that gesture.
- Wake sampling may reuse shared stations, but output vertices and procedural seeds remain unchanged.
- Scene disposal releases the directional light's shadow render targets explicitly.
- Pull requests run validation without publishing Pages; only main can deploy, and PR runs cannot cancel a main deployment.

### Paperboat React/TypeScript lifecycle

- Keep the approved HUD markup/styles and all game/audio semantics unchanged during the code audit.
- Browser resource ownership and imperative engine commands belong to a dedicated hook, not the presentation component.
- Late callbacks/promises from an obsolete or unmounted scene must not update the current UI.
- Racing telemetry updates must not reconcile unrelated heading, game-button and audio-player subtrees when their props are unchanged.
- Engine cleanup must be idempotent and no commands may revive a disposed scene.

## Paperboat navigation and accessibility — December 8, 2026

- The shared site header links to Paperboat on every route, marks its current route and remains usable without JavaScript and at narrow mobile widths.
- The river canvas shows `grab` at rest and `grabbing` only while its primary drag is active; release/cancel restores the resting cursor.
- The canvas has an accessible name and keyboard instructions. Space toggles pause once per press, not on held-key repeat; arrow keys remain available.
- Boat follow controls expose current rank/gap to assistive technology without announcing telemetry continuously.
- Reduced-motion preference disables animated camera jumps between selected boats.
- Automated accessibility checks cover Paperboat before launch and with three boats, alongside existing profile/terminal checks. Keyboard navigation, focus and mobile overflow are verified separately.
- The initial Launch boat action is visibly prominent (56px minimum height), unlike quiet in-game controls. Space on the focused river also launches it; the large launch action disappears after launch.

## Boat jitter regression — December 8, 2026

- Keep the 60 Hz simulation and collision results deterministic; do not smooth or retune physical state to conceal visual jitter.
- Render position, heading and bobbing time between the last two solved simulation states using the accumulator fraction, so 120/144 Hz displays do not repeat discrete poses.
- Initialize visual history at the actual spawn position for a late boat.
- Auto camera keeps its current target through sub-0.75m lead changes; the race leaderboard still reports the actual order. A clear overtake changes the camera target.
- Manual selection, pause, reset and reduced-motion behavior remain available.
- Side-by-side near-parallel contacts apply impulses at the shared contact patch midpoint, rather than an arbitrary capsule endpoint. Symmetric compression must not create alternating end-point torque; contact energy and render-rate determinism remain tested.

## Visible hull contacts — December 8, 2026

- Boat contact volumes enclose the visible paper hull, not only its narrower waterline.
- Resolve fleet contacts in the same world-space position and orientation as the rendered boats, including river bends; convert corrected positions/velocities back to river coordinates.
- Three-boat piles converge without leaving visible intersections. Preserve smooth rendering, deterministic stepping and the symmetric-contact torque regression.
- Regression checks compare independently projected visible hull polygons throughout multi-seed races at interpolated render times.

## Cloudflare Web Analytics — December 8, 2026

- Load the supplied public Cloudflare beacon token once from the root layout using a non-blocking module script after hydration.
- Include all site routes, including direct entry to Paperboat and client-side navigation. Keep Cloudflare's built-in SPA measurement enabled; do not emit duplicate manual pageviews.
- Do not require Cloudflare API credentials, move hosting/DNS, add a cookie banner or bypass visitors' analytics blockers.
- A blocked/unavailable beacon must not prevent rendering or navigation.
- Browser tests stub the external module: verify configuration, one execution across navigation, and graceful failure without sending real test analytics.

## Rock contact accuracy

- Rock contacts use the visible boat diamond and the convex footprint of the same normalized rock vertices, variant and rotation as rendering, in world coordinates.
- A clear bow gap must not generate an impact; preserve deflection, dissipation and seeded long-run progress.

## Paperboat usability refinement

- Preserve heading, subtitle and existing round follow selectors.
- Provide dismissible drag guidance and an expandable, touch-readable camera/control explanation.
- Increase player metadata to 12px and credits to 11px while keeping credits subordinate.
- Allow removing any chosen boat down to one without changing seed, stream, phase or remaining boat state. Removed camera targets return to automatic following; remove the matching interpolation history. Surviving boat identities/colors remain stable; new boats reuse only a free palette slot.

### Profile route compatibility

Profile lives at `/profile/`, with Atlas at `/profile/atlas/`. All internal links, canonical metadata and sitemap entries use these routes. Preserve `/simple/`, `/simple/atlas/` and `/simple/travel/` as immediate static HTML redirects, with canonical destinations and visible fallback links. Redirects must work without JavaScript. With JavaScript enabled, preserve query strings and section fragments; the no-JavaScript HTML fallback navigates to the canonical page root. GitHub Pages static export cannot issue application-level HTTP 301/308 redirects.

### Shell-first interface

The terminal starts with a short welcome and a plain-text help hint followed by the prompt. Do not render quick-command buttons, accordion menus, Type a command or Back to prompt controls. Help is ordinary scrollback: commands and keyboard shortcuts are printed text, not collapsible UI. At every viewport, the terminal plus site header fits one dynamic viewport; longer output stays inside the terminal scroll region.
