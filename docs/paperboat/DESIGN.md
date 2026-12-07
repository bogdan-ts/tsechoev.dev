# Paperboat scene direction

Local experience inside the existing portfolio, not a site-wide redesign.
The shared header is unchanged. The boat shape and isometric, slowly orbiting
camera are user-specified; the daytime landscape treatment is the initial
implementation, open to visual feedback.

## Visual system

- Ground: layered, softly faceted grassy banks; olive greens around `#7c9563`.
- Water: blue-green, shallow-edge variation and broken flow-aligned highlights.
- Paper: warm ivory `#f5efdd`, visible hull pockets and central triangular fold.
- Stones: muted gray-green `#9ba493`; obstacles match their collision locations.
- Interface ink: `#233f37` over light terrain and a subtle readability fade below.
- Typography: inherit the site's self-hosted Martian Mono, 24px scene title,
  11–12px controls, 10–11px secondary hints. No dashboard or score display.
- Spacing: 32px desktop inset, 20px mobile; 44px minimum control height.
- Camera: orthographic, approximately isometric elevation, 0.028 rad/s automatic
  orbit while running. Manual rotation rate is limited and damped.

## First viewport

The actual WebGL stream and folded boat fill the available viewport below the
shared header. The scene, not a picture or marketing hero, leads. A small title
and one-line invitation sit at upper left. Launch is below; sound and New stream
remain quiet. Once launched, Pause replaces the launch invitation.

## Motion and accessibility

Slow auto-orbit, water motion, hull bob and a restrained wake. Reduced motion
removes auto-orbit and decorative hull motion. Pause freezes simulation, camera,
water and audio; no autoplay sound. Labels and visible focus are retained.
Pointer drag, touch and arrow keys rotate the view; Space pauses the canvas.
