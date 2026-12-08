# Paper Stream

A meditative Three.js toy: launch a folded paper boat into an endless,
procedurally generated stream. No score, hazards, failure, ads or account.
Reference: the user's photograph of a traditional origami boat, with raised
ends, open folded hull and central triangular fold. Build actual 3D geometry.

## Generation

- Fresh random seed on a new stream; the same seed reproduces the same path.
- Smooth bends, variable width, banks, pebbles, plants and small waterfalls.
- Water elevation only decreases. Drop spacing is bounded, not a random chance
  that can fail forever. Geometry and scenery recycle around the boat.
- A floating local origin prevents large-coordinate visual drift. Procedural
  queries depend on global distance, not the current render origin.
- Keep an explicit bound on loaded chunks, objects and GPU resources.

## Motion contract

- Model streamwise progress separately from the rendered spline position.
- Water carries the boat at positive base current speed. Relative drag makes
  speed relax toward this current after a waterfall; it cannot stall.
- Gravity along descending water accelerates the boat on a small waterfall.
  Never add an invisible emergency boost or teleport the boat between drops.
- Space waterfalls using the drag relaxation model and an upper distance cap.
  Every generated interval has a waterfall before the model's slow threshold.
- Use fixed simulation steps. Check finite positive speed, regular falls and
  deceleration over many seeds and a simulated hour, not just a short demo.
- Follow the curved stream without bank collisions or a sinking boat. Render
  bobbing, pitch and roll separately from the deterministic progress model.

## Experience

- The scene is the interface: warm daylight, clear blue-green water, layered
  grassy banks, an ivory origami boat, subtle foam and a real flowing current.
- A short landing invitation, Launch boat, pause, sound and New stream.
- No autoplay sound. Stop animation when paused or the document is hidden.
- Mouse/touch works; keyboard controls have labels and visible focus.
- Desktop and mobile framing keep the boat and the next stretch visible.
- Reduced-motion preference removes camera/bobbing flourishes; a pause control
  is always available. WebGL failure provides a readable fallback.

## Confirmed refinement

The page lives at `/paperboat/` inside the existing website. Keep the shared site
header. Camera is orthographic/isometric, slowly orbits automatically, and can
also be rotated slowly by dragging. There is no boat steering. Physical stones
in the stream must collide with the boat and reduce its momentum. A local
around-obstacle current and a clear passage prevent permanent jams, not a
conditional speed boost. Momentary collision stops are natural; permanent stalls
are not. Test collisions separately from unconstrained forward motion.

## User art-direction update

The user supplied three screenshots of the Link's Awakening remake as a visual
reference. Replace the first flat/low-poly treatment with a toy-diorama look:
rounded, softly highlighted objects, raised grass-topped banks with earth sides,
dense dimensional plants, bright blue-green patterned water, soft shadows and
restrained tilt-shift around a sharp boat. Preserve mechanics and the original
paper-boat shape. This is an original scene using that visual approach, not a
claim to reproduce the reference's assets or production quality exactly.

Follow-up references pin forked trunks and a few large unequal cloud-like crown
volumes, without tiny leaf plates. Rocks must be varied angular gray boulders
with occasional pale veins, not egg-shaped pebbles. Place them only in the water
and at the shoreline, never scattered across grassy fields.

Use several simple tree varieties from the follow-up reference set: broad full
crowns, bent trunks with separated heads, tall slim silhouettes, and irregular
forked trees. Vary silhouettes as well as color/scale; fine leaf detail is not
needed.

## Waterfall refinement and temporary diagnostics

Remove solid white foam meshes at cascades. Use flowing, irregular water ribbons
and soft surface foam at the foot instead of uniform bright stripes. Preserve
waterfall geometry and physics. Show temporary measured render FPS, sampled over
at least one wall-clock second, with explicit ready/paused states.

## Landscape variety

Decouple stone placement from cascades: some river cells have no obstacles, and
stones may occur before or after a drop, with safe clearance. Mix small and full
height cascades without uphill seams. Vary bank elevation on each side smoothly;
occasional low sandy beaches have wider shoreline and sparse vegetation. Keep
all geometry and planting aligned, with deterministic seeds and bounded memory.

## Independent obstacle cadence

Obstacles must use a spatial grid independent of waterfall cells, no fall-based
spawn positioning, rejection or relocation. Keep rare obstacles, a 20-unit
minimum longitudinal gap, and seeded bounded-memory lookup. Rendering and
collision queries must use the same obstacle grid. Verify phase distribution
across waterfall cells statistically, not only a few before/after examples.

## Three-boat childhood races

Start with one boat. Once launched, Add boat introduces one more boat alongside
current racers, up to three total (also allowed while paused). New stream resets
to one. Identify boats by ivory/blue/coral paper and a compact running order.
Follow the leader by default; selecting a boat follows it even if it falls behind.
Keep world chunks bounded around the followed boat; hide racers outside loaded
terrain rather than teleporting or boosting them.

All boats share the seeded river and fixed simulation timestep. Races use a
spatially varying current (slower near banks, local eddies), equal hulls and real
obstacle/boat contact impulses. No predefined fastest color, catch-up boost or
steering. Resolve capsule hull contacts symmetrically with dissipative impulses
and yaw response; avoid spawning overlaps or inside obstacles. Pause freezes all
racers; resumed/new races must not retain old boats or resource allocations.
This remains a reduced surface-flow model, not full fluid dynamics.

## Shared background sound control

One audio Play/Pause controls both Purrple Cat music and a very quiet stream.
No separate music switch, no autoplay/network media load before activation.
Use the ten Bloom tracks sourced from lofi.radio, licensed CC BY 4.0 by Purrple
Cat; stream directly from the artist’s lofi.radio URLs; keep no music files in the
repository. Display author/source/license credit. Shuffle
without repeating until the playlist is exhausted. Audio pause preserves track
position; game pause/visibility affects only simulation. Route teardown releases
the player and stream.
Reduce stream gain to 8% of its previous level and soften impact sounds.
Playback failures leave a recoverable notice, not a broken 3D scene.

## Independent audio player (latest user direction)

The combined music/quiet-stream player has its own Play/Pause and master volume.
Game Pause/Resume affects only the simulation; it must not pause audio. Opted-in
audio can continue in a hidden tab while the race stops rendering. The small
Music by credit belongs below this player. Player pause keeps the current track
position; resume does not skip it. Route teardown releases everything.
