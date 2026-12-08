# Paperboat engineering

## Delivery

`/paperboat/` is a static-exported Next route with the existing shared header.
The client imports Three.js and the scene only when this route mounts. No service
API, tracking, saved user state or server is involved in the core game.
Optional Purrple Cat music streams from lofi.radio only after the audio player is enabled. Query
`?seed=42` reproduces a stream; without a seed, each visit uses browser crypto.

## River and non-stalling motion

`river.ts` is a stateless seeded field. Each 44-unit cell has exactly one small
waterfall. The start position varies by up to 8 units, so starts are at most
52 units apart. Adjacent pairs have a fixed total descent of 1.44 units with
random individual heights from 0.25 to 1.19. Computing the pair and its first drop
keeps absolute heights continuous and constant-time without accumulated tables.

Boat progress and lateral displacement run at a fixed 1/60 s step. Gravity uses
the actual surface gradient, including the centerline metric. Relative drag
relaxes speed toward a positive current, with continuous stronger water coupling
for a slow hull. No minimum-speed clamp, recovery timer, teleport or emergency
impulse exists. Calm-water coasting distance is integrated using the same drag
law and used as a reference for larger drops. Smaller drops can settle toward the
positive current before the next cascade; no stopping is introduced.

Rocks are the same seeded stones in rendering and collision detection. The boat
uses an elongated capsule, not just a point. Contact resolves penetration and
normal impulse, loses energy, and applies angular response. A spatially continuous
side current flows around each rock. Stones are separated longitudinally and do
not seal the channel. Momentary collision reversals are possible; a permanent
jam is not intended. This is a reduced stream-surface model, not full fluid or
six-degree-of-freedom rigid-body simulation. Bobbing and small roll are visual.

## Bounded scene

Only eight 26-unit chunks are loaded. Each owns its water and bank geometry;
shared rock, tree and grass geometries/materials are reused. Instanced scenery
limits draw calls. Retired chunks and their instance resources are disposed.

The boat remains near local zero. Chunk transforms are recomputed relative to
its global river position; global distance stays in JavaScript doubles. This
avoids feeding large travel coordinates into the GPU. Wake buffers are reused.
Camera and water stop when paused/hidden; dragging still works while paused.
All observers, listeners, audio nodes, meshes and the WebGL context are released
when leaving the page. Audio starts only after the sound button is activated.

## Tests

`tests/paperboat.test.ts` checks seeded continuity, downhill water, bounded drop
spacing, coasting, collision slowdown and escape, render-rate independence, and
six different hour-long simulated journeys without stuck 60-second windows.

`e2e/paperboat.spec.ts` uses real Chromium/WebGL to launch, drag the camera, pause,
resume, reach a waterfall, check the eight-chunk bound, create another stream,
leave the route and handle unavailable WebGL on desktop and mobile.

## Review and validation

The full formatting/lint/typecheck/unit gate passed with 77 tests. The four
desktop/mobile WebGL scenarios passed, including a real touch gesture, waterfall
passage and a readable no-WebGL state. Shader compiler console errors are part
of the browser failure check; an early GLSL reserved-name mistake was caught and
fixed before publication.

An independent bounded finish review returned ship, checked the code and current
desktop/mobile screenshots, and confirmed the origami geometry and resource
lifecycle. It did not independently rerun browser tests or prove all possible
seeds. Its minor recoverable sound-notice issue was corrected.

The existing Next.js version still emits a security-upgrade reminder during
builds; framework upgrades are outside this game's change set.

## Miniature art pass

`miniature.ts` prefilters a small procedural studio-light environment and owns a
RenderPass → nine-tap tilt-shift → OutputPass chain. Tone mapping and sRGB output
are applied once by OutputPass. Internal multisampled targets and environment
textures have explicit teardown. Pixel ratio starts capped at 1.25 and can fall
to 0.65 after sustained slow frames. Frame elapsed time is bounded at 0.5 seconds
while fixed physics substeps remain 1/60 s. Static shadows refresh only when the
chunk-anchored light moves; its cached projection matrix still updates each frame.

Four tree varieties combine three to five cloud-like crown volumes with
matching forked/bent trunks. Their geometry and materials are shared. Four
faceted gray rock variants fit the same collision footprint; sparse pale veins
follow water obstacles. Decorative rocks are confined to the shoreline. Grass,
flowers, bush/tree clusters and waterfall foam are instanced. Bank normals are calculated from the
global terrain field, and a geometry test checks front-face orientation against
upward normals on both sides. Physics and obstacle placement are unchanged.

The full four-case desktop/mobile WebGL gate passed after the faceted rock pass.
The subsequent tree-variety-only update is checked with fresh rendered desktop
and mobile captures; stream physics, camera, shaders and controls are unchanged.

CI initially passed 66 browser cases but the desktop route-teardown assertion
exceeded its default five-second allowance. The trace showed Simple loading
afterward; no route or shader error was reported. This assertion now allows
30 seconds for software-WebGL queue flushing, still requires the actual Simple
URL/heading and removal of the game canvas, and does not retry the click.

## Varied river rhythm

Drop heights now range from 0.25 to 1.19 units. Adjacent pairs total 1.44 units,
so absolute water elevations are calculated in constant time without a growing
prefix table. Water stays continuous and downhill across negative/positive cells.
Small cascades may settle toward the positive current before the next drop; the
old 0.86-height coasting reference is not a minimum-height guarantee. No stall
rescue impulse or teleport was added.

Stone candidates use independent salts, cover both sides of each drop in
longitudinal position, and may be absent. Candidates overlapping cascades are
omitted rather than moved downstream. Bank height and beach width use smooth
seeded fields per side; normals, sand colors and plant positions share the field.

## Independent obstacle cadence fix

Obstacles now use their own 61-unit spatial grid, coprime to the 44-unit fall
grid. Each obstacle cell has a 65% spawn probability and a uniformly jittered
position with ten-unit margins. No waterfall query is involved in obstacle
generation: stones may lie on any river phase, including cascades. Neighboring
obstacles are at least 20 units apart; expected mean spacing is about 94 units.
Rendering and collision lookup both use ROCK_CELL. A distribution regression
covers 80 seeds × 160 cells and all eight waterfall-phase bins, sparse density,
minimum spacing, deterministic replay and collision-query discoverability.

## Three-boat races

BoatRace owns at most three equal-mass BoatSimulation instances on the same
seeded river. Its single 1/60-second accumulator advances all hulls before
resolving pair contacts. The contact solver finds closest capsule-centerline
points, separates penetration symmetrically and applies normal restitution
(0.12), bounded tangential friction (0.08) and angular impulses with inertia 0.6.
No color has a velocity multiplier; starting lanes vary by seed. The racing
current is slower near banks and includes a spatially continuous lane-dependent
eddy field. Existing solo BoatSimulation callers retain their old default flow.

Adding a boat searches free lanes alongside the leader, then nearby upstream
positions if necessary, rejecting hull/stone overlap. It inherits the local
forward momentum and race time, not an arbitrary speed advantage. Pause stops the
shared accumulator. The ranking is current downstream progress, not a finish
line or an unfair elapsed-time score for late arrivals.

The scene allocates three small visual slots once; inactive slots are hidden.
Each slot has a hull and wake buffer; contact shadows share geometry/material.
New stream reuses slots and resets the race to one. Geometry/material ownership
is explicit at teardown. Eight river chunks remain centered on the followed
racer. The camera follows the leader automatically or a selected boat; distant
racers outside loaded terrain are hidden, never moved forward to catch up.

Tests cover capacity, safe late entry, fixed-step determinism, linear momentum
and dissipative rotational contact energy, long three-boat journeys and actual
leader changes. Browser tests add while paused, enforce the three-boat cap,
freeze/resume the fleet, select a camera target and reset back to one boat.
This is a reduced stream-surface/capsule model, not full buoyancy or CFD.

## Purrple Cat audio

One audio Play/Pause control enables the ten Bloom tracks and a quiet stream together.
The playlist streams directly from `https://lofi.radio/songs/<title>.mp3`; no
music binaries are stored in the repository. This matches the station’s
track-based playback, not a purported Icecast/live-stream endpoint. The album
page https://purrplecat.itch.io/bloom explicitly licenses all ten tracks under
CC BY 4.0 for games. Artist, station/source and license links are visible.
No local edits or transcoding are shipped. No media element/source request is
created before opt-in. Tracks shuffle without repetition until the deck ends.
Game pause/visibility stops only the simulation; audio has its own control.
Teardown releases the media URL and
AudioContext. Async generation guards ignore superseded playback promises.
Stream gain is 8% of its old value (about −22 dB); impact gain is 0.006 rather
than 0.055. Low-pass cutoff falls from 2300 Hz to 1300 Hz.

Audio independence update: game pause/visibility no longer calls the player.
Only its own Play/Pause controls the combined soundtrack; pause preserves the
media URL/time. The master scales music (0.4 × volume) and the quiet stream.
Default master is 0.6. Renderer errors stop audio; ordinary music errors remain
recoverable without failing the 3D scene. Credits sit below the player.

Final race/audio validation: independent finish review returned ship, including
the final lower-left Pause/New stream grouping. Fleet E2E and audio-player E2E
passed on desktop/mobile. The latter uses a controlled existing MP3 fixture for
repeatability; a separate full-app check streamed real lofi.radio tracks and
played through race pause on both viewports without browser errors. No new
music binaries are committed. Final screenshot controls gap: 8px desktop, 2px
mobile, no horizontal overflow.
