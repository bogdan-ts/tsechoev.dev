# Code audit — 2026-12-08

## Scope and method

Reviewed the source paths for the terminal, profile pages, globe, Paperboat and deployment. Focus: state consistency, browser resource ownership, pointer handling, hot-path repeated work and dependency advisories. This is a bounded engineering review, not a proof that every possible defect is absent. Generated geographic masks, third-party library internals and media content were not independently audited.

## Findings addressed

| Finding                                                                        | Impact                                                                              | Change                                                                                           |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Terminal normalizes commands but theme side effect uses a case-sensitive regex | `THEME LIGHT` changes terminal state without persisting/updating the document theme | Reuse parsed theme command result                                                                |
| Theme storage may be readable while writes fail                                | A newly selected theme immediately reverts to stale persisted state                 | Prefer temporary in-memory state only after write failure; clear fallback after successful write |
| Orbit accepts any pointer/button                                               | A second touch or right click can steal/end the active drag                         | Primary-pointer ownership, matching pointer IDs on move/end                                      |
| Directional shadow targets not explicitly released                             | Scene lifecycle depends on whole WebGL-context destruction for those targets        | Call `LightShadow.dispose()` before renderer disposal                                            |
| Wake recomputes shared stations                                                | 96 river samples per visible boat/frame, including duplicates                       | Reusable 25-station scratch buffer; identical Float32 vertex output                              |
| Dependency audit reports vulnerable packages                                   | Toolchain and framework advisories                                                  | Next.js/eslint-config-next 16.5.1 plus non-breaking transitive updates                           |
| Workflow validates only main                                                   | Regressions can be merged before any CI build/browser feedback                      | Validate PRs; no Pages upload/deployment for PRs; concurrency scoped per ref                     |

## Performance evidence

The wake change reduces centerline sample calls from 96 to 25 per visible boat/frame (288 to 75 for three visible boats, about 74% fewer calls in this operation). Tests compare every output vertex against the original algorithm for three seeds and five river positions, including negative positions and cascades. This is **not** a claim of 74% faster total rendering or a measured FPS gain.

## Verification

Results are recorded after the final check/build/browser run. Dependency checks use the npm registry snapshot at review time; advisory results can change later.

## Deliberately unchanged / follow-up candidates

- Retain the current procedural river and race physics; existing long-running simulation/distribution tests remain the safety net.
- Terminal recall remains unbounded within a session by existing contract; visible scrollback is bounded at 100 outputs. A future history cap would be a behavior decision, not a silent optimization.
- Startup constructor failure after partial WebGL setup deserves a separately scoped fault-injection/lifecycle test before restructuring initialization.
- Static export has no deployed Next.js server, so server-only advisories do not automatically mean the public static site was exploitable.
- No broad memoization, worker migration or visual quality reduction without profiling evidence.

## Paperboat-specific TypeScript / React pass

| Area                       | Reviewed / changed                                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `experience.tsx`           | Presentation only; scene lifecycle and commands moved to `usePaperboat`                                                                                             |
| `use-paperboat.ts`         | Stable imperative action callbacks, StrictMode-safe lazy setup, cancelled-instance guards, invalidated audio promises on cleanup/retry, functional retry updates    |
| `hud.tsx`                  | Small typed components, memoized heading/game/audio boundaries so telemetry changes do not reconcile unrelated UI; approved DOM/classes preserved                   |
| `config.ts`, `boat.ts`     | Single readonly palette and capacity contract shared by rendering, simulation and HUD                                                                               |
| `scene.ts`                 | Readonly telemetry contract, primary-pointer ownership, explicit shadow-target cleanup, idempotent disposal and disposed-command guards, reused wake scratch buffer |
| `landscape.ts`             | Hoist invariant river/profile samples outside each row's vertex loop; baseline snapshots prove identical seeded bank position/normal/color/UV bytes                 |
| `race.ts`                  | Bounding-circle broad phase rejects separated hull pairs before candidate-array allocation; existing impulse/energy/determinism tests remain unchanged              |
| `physics.ts`, `river.ts`   | Reviewed integration, seed behavior, contact bounds and fixed-step state; retain established math and no-jam/distribution regression tests                          |
| `shapes.ts`                | Shared geometries/materials and temporary geometry disposal retained; no geometry rewrite without evidence                                                          |
| `water.ts`, `miniature.ts` | Shared shader/material and render-target ownership reviewed; no visual-quality reduction or shader rewrite                                                          |
| `music.ts`, `sound.ts`     | Reviewed opt-in creation, generation tokens, shuffle, volume and independent pause behavior; retain existing audio regressions                                      |

New hook regressions cover StrictMode, stale callbacks after retry, disposed commands and rapid audio toggle rejection ordering. These are behavioral/lifecycle tests rather than snapshots of component implementation. Terrain snapshots intentionally freeze binary geometry before optimization, and passed afterward without updating the baseline.

The broad phase and row-sample hoisting remove repeated work but have no claimed device-FPS gain without a hardware benchmark. The imperative Three.js engine remains outside React state; no per-frame React updates or new state-management dependency were introduced.
