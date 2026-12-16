# HUD simplification

Preserve the Paperboat title, subtitle, origami selectors and all simulation behavior.

- Show removal only for the selected boat; any boat can still be selected and removed, with one boat minimum.
- Collapse audio into Music; reveal independent playback, volume and attribution on demand. Do not fetch music just to open the panel.
- Collapse camera instructions into Help; remove the separate hint and Controls row.
- Keep Pause and New stream together; show Add boat only while there is capacity. Remove the redundant full-fleet counter.
- Retain native keyboard-operable disclosures, accessible names, focus indicators and touch targets.

Verification: HUD unit cases, existing fleet/audio browser scenarios updated for progressive disclosure, keyboard/axe checks, desktop/mobile screenshots.

Quiet mode hides the shared header and all HUD while keeping the canvas, simulation and audio mounted. A short click/tap or Escape restores it; dragging does not. Errors remain visible. Fullscreen API entry/exit is covered in Chromium desktop and mobile emulation, not real iOS Safari.
