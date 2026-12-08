# Paperboat: miniature diorama

Local experience inside the existing portfolio; the shared header and mechanics
are unchanged. The user supplied three screenshots of the Link's Awakening
remake and requested that visual approach instead of the first flat/low-poly
prototype. Rounded toy-like forms, rich plants, soft light, dimensional banks,
expressive water and restrained tilt-shift are the direction. Exact fidelity to
the reference game's production quality is not claimed.

## Shapes and materials

- Raised, beveled banks have a stone toe, warm earth sides and a grass lip.
  The terrain uses global-field normals to avoid lighting seams between chunks.
- Four irregular, faceted gray boulder shapes vary in height and silhouette.
  Sparse pale veins follow water-rock surfaces. Rock geometry fits the existing
  collision radius; scenery stones occur only in water and at the shoreline.
- Four simple tree silhouettes use broad, twisted, irregular or tall crowns
  with three to five unequal volumes and matching forked/bent trunks. Seeded
  rotation, scale and greens vary them further, without small leaf plates.
  Low bushes, dimensional grass tufts and five-petal flowers fill the banks.
- Foliage and stones use softly reflective PBR materials and a prefiltered
  studio environment. Paper stays mostly matte, with crisp hull pockets and
  the central triangular fold from the user's origami reference.
- Procedural surface detail is runtime geometry/shaders/textures, not imported
  game assets or a raster image standing in for the scene.

## Palette

- Grass field: `#6eac28`, with layered greens `#4e8d1c`, `#70b624`, `#89bc25`.
- Earth: `#997043`; wet shoreline: `#92987c`; stones: `#69717e` to `#a8aeba`.
- Water: blue-green depth and shallow-edge variation, animated caustic patterns,
  restrained highlights, broken edge foam and softly streaked cascades with surface foam at the foot.
  No solid white foam meshes are used.
- Paper: warm ivory `#f5efdd`; interface ink remains `#233f37`.

## Composition and motion

The actual WebGL scene fills the viewport below the shared header. A small scene
title occupies the upper left; no marketing hero, score or dashboard. Typography
inherits the site's self-hosted Martian Mono. Controls retain 44px minimum height.

The orthographic camera keeps a roughly isometric elevation and automatically
orbits at 0.028 rad/s while running. Drag rotation is rate limited and damped.
A nine-sample screen-space tilt-shift pass softly blurs the distant upper/lower
edges while the boat's central area stays sharp. DOM controls are not blurred.

Reduced motion disables automatic orbit and decorative hull motion. Pause stops
simulation, water animation and camera, but not the independent audio player. No sound plays before explicit activation.
Mouse/touch dragging and arrow keys rotate the view; Space pauses a focused canvas.

## Rendering budget

Eight chunks remain the limit. Grass, foliage, flowers and foam use instancing.
Device pixel ratio starts capped at 1.25 and adapts down to 0.65 after sustained
slow frames. Static light shadows refresh on chunk changes, not every frame.
Two internal post-processing buffers, their
passes and the studio environment are disposed with the scene. The miniature
finish extends rendering, not the physics or procedural stream contract.

A temporary FPS readout sits in the upper-right scene corner. It measures actual
render intervals over at least one wall-clock second; ready/paused states are
explicit. It does not update React state each frame or announce live readings.

Bank profiles now range from low sandy shores to higher grassy shelves, with
independent left/right transitions. Warm sand blends into grass and vegetation
is moved inland on wide beaches. Waterfall heights and obstacle-free stretches
vary to break the repeated cascade–stone rhythm.

## Childhood races

Three paper colors identify ivory, blue and coral hulls. After launching the
first boat, the central control becomes Add boat and then a disabled 3 / 3 boats
limit. With multiple boats a compact upper-left strip shows running order,
leader/gaps and camera selection. Auto follows the leader; selecting a colored
boat follows that hull without affecting its physics. The panel is absent for
solo play. The river, fixed orbit gestures and quiet presentation are retained;
no timer, score, steering or catch-up animation is added.

One audio player mixes Purrple Cat music and a very quiet stream. A small
credit near the lower-right controls shows the current title, author, station
and CC BY 4.0 links; no second music toggle or autoplay is introduced.

Latest audio layout: the combined player is separate from the game pause controls,
near the lower right. It has a 44px Play/Pause target, master volume range and
current title. Music by/source/license credit is smaller (8px) directly below.
Pausing the game does not silence the player.

New stream is grouped with Pause/Resume at the lower left. Launch/Add boat stays
centered independently; the audio player remains separate at the lower right.
