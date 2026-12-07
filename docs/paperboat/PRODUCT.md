# Paperboat

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

User-specified Three.js, integrated into the existing Next.js/TypeScript portfolio
at tsechoev.dev/paperboat/. This document covers only the new game route, not a redesign of the portfolio.

## Users and purpose

Bogdan wants a simple, meditative browser toy inspired by a wood-splitting toy:
release an origami paper boat and watch it drift down an endless random stream.
No score, steering, failure or time pressure.

## Confirmed interaction

An isometric camera slowly orbits the boat automatically. The visitor can also
rotate it slowly by mouse or touch. Stones cause natural collisions, slowing
and turning the boat. Water flows around obstacles and carries it onward.
Small waterfalls recur with bounded spacing, accelerate the boat, and interrupt
its gradual deceleration. Procedural scenery is new on every new stream.

## Constraints

Use the user's traditional origami boat photo for shape. Preserve shared site
header geometry. Bound geometry/resources for an indefinitely long journey.
No runtime service or API, no autoplay sound. Support desktop, mobile, pause,
reduced motion and readable loading/failure states.

## Open decisions

Final visual treatment, sound palette and exact initial camera angle are not
specified. Provisional direction: a softly lit miniature riverside landscape,
blue-green water, layered grassy banks and warm ivory paper. These are adjustable
implementation assumptions, not claimed user preferences.
