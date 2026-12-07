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
