# Rain Garden

Unlisted prototype at /rain-garden/. Keep it out of navigation and the sitemap, with noindex, until approved. No goals, currency or failure state.

## 1. Playable slice

- Retire the ceramic container and the current art style. Review new scene concepts before rebuilding the renderer. Rain, moss, a spring, a lower pool and a spillway. Water moves on its own before any input.
- Drag through soil to lower the bed. Only connected downhill terrain should carry water. Drag a stone to divert flow. Tap water to float a leaf. Undo the last edit or restore the original layout.
- Opt in to procedural rain and running water. No external audio or music.
- Verify the water model in isolation, then exercise the exported route on desktop and phone. Keep site navigation and the terminal usable at narrow widths.

## 2. Playtest

Can a new player open a second channel, see why water stops, then move a stone and launch another leaf without instructions? Tune the slope, current, touch targets and sound before adding content. Measure frame pacing on a real phone.

## 3. Longer sessions

Add a smoothing gesture, local saves with restore, an observation view, keyboard terrain editing and richer material-specific audio. Test a tipping fern, wet moss and small cascades only after the simple loop feels good.

## Overhead iteration

Fixed overhead view. Keep the center open for drawing between an upper-left spring and lower-right pool. An existing stream skirts the left bank. A stroke cuts the soil immediately, but the advancing water must take time to reach it. Undo restores both the terrain and water state. Keep edge vegetation outside the primary drawing path. No container or orbit controls.

## Toy garden art pass

Retain the fixed editable playfield. Use a sunlit sculpted clearing, depth-tinted turquoise water, raised banks, rounded wet stones and small glints. Light comes from the upper left. Check the actual moving scene at phone and desktop sizes; a background plate must never replace interactive terrain.

## Water pass

Shallow sand and pebbles show through the water. Use a deeper blue in pools, moving sunlight on the bed and broken foam along the live shoreline. Keep all effects procedural and verify a freshly dug path in the browser.

## Paperboat water direction

Replace the bright pool effect with Paperboat's linear deep and shallow colors, warped noise and subdued highlights. Determine shore distance from the live flood mask rather than fixed river UVs. Carry small highlights along the simulated current. No decorative stars or gravel dots.

## Continuous banks

Keep the simulation grid independent of rendering. Reconstruct the wet outline with smooth first derivatives across cell seams, preserve narrow channels and antialias the boundary. Shade a narrow sandy bevel rather than painting the whole dry basin as a shadow. Round the initial route without modifying player strokes. Inspect a pool and a new branch at desktop and mobile scale.

## Stones and leaf

Use three distinct silhouettes with soft contact shadows and an amber beech leaf. Keep the stone footprint close to the existing simulation obstacle. Compensate for viewport stretch when rotating the leaf. Its heading should ease along the shortest arc and stay stable in still water.

## Material consistency

Use rounded, softly shaded forms instead of photographic cutouts. Ground each stone with short warm contact shadows. Give the leaf a subtle wake that fades at rest.

## Seeded 3D garden

- Use an orthographic Three.js scene with a deformable height mesh, solid rounded rocks and a folded leaf responding to current. Retain the Canvas fallback without WebGL2.
- Generate smooth hills with three octaves of seeded value noise on a downhill grade. Carve a winding starter stream to a pond, leave an open drawing area and place rocks clear of the stream. Terrain heights drive both rendering and water transfer.
- New map chooses a fresh seed. Reset reconstructs the current seed. A numeric seed query reproduces a scene for debugging.
- Verify reproducibility, variation, connected water, dry land, stable simulation, real WebGL rendering, drawing and reset.

## Continuous playable landscape

No background plate, painted border or fixed edge decoration. Frame the playable portion of the simulation, including its outermost editable cells. Use per-vertex terrain shading and position vegetation from local height and slope. Clear it where the surface is cut, restore on undo and regenerate with the map. Render the live water separately from the solid land.
