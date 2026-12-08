import { River, FALL_CELL, CURRENT, waterCoupling, GRAVITY, HULL_RADIUS } from "./river";
export const FIXED_STEP = 1 / 60;
export type BoatState = {
  distance: number;
  lateral: number;
  speed: number;
  sideways: number;
  heading: number;
  angularVelocity: number;
  time: number;
  falls: number;
  collisions: number;
};

export class BoatSimulation {
  readonly river: River;
  readonly state: BoatState = {
    distance: 0,
    lateral: -0.12,
    speed: 2.2,
    sideways: 0,
    heading: 0,
    angularVelocity: 0,
    time: 0,
    falls: 0,
    collisions: 0,
  };
  private accumulator = 0;
  private lastContact = -Infinity;
  constructor(
    seed: number,
    private readonly obstacles = true,
    private readonly spatialFlow = false,
  ) {
    this.river = new River(seed);
  }
  advance(delta: number) {
    this.accumulator += Math.max(0, delta);
    while (this.accumulator + 1e-10 >= FIXED_STEP) {
      this.step(FIXED_STEP);
      this.accumulator -= FIXED_STEP;
    }
  }
  step(dt: number) {
    const state = this.state,
      river = this.river,
      before = state.distance;
    const sample = river.sample(before),
      tangent = river.tangent(before);
    const metric = Math.sqrt(1 + tangent.x ** 2 + tangent.y ** 2);
    const stones = this.obstacles ? river.nearbyRocks(before) : [];
    let crossCurrent = -0.12 * state.lateral + Math.sin(before * 0.035 + river.seed) * 0.08;
    for (const stone of stones) {
      const forward = before - stone.s,
        across = state.lateral - stone.lateral;
      const radius = stone.radius + HULL_RADIUS;
      const influence = Math.exp(-((forward / 2.4) ** 2)) * Math.exp(-((across / 1.8) ** 2));
      // A consistent sideways eddy breaks the cylinder's head-on stagnation point.
      // It exists in the water field before impact, not as a stalled-boat boost.
      const side = Math.abs(across) > 0.18 ? Math.sign(across) : stone.side;
      crossCurrent += side * influence * 0.95;
      if (forward < 0 && Math.abs(forward) < radius * 2) crossCurrent += side * influence * 0.35;
    }
    const lane = state.lateral / (sample.width / 2);
    const current = this.spatialFlow
      ? CURRENT * (1 - 0.32 * lane * lane) +
        0.09 * Math.sin(before * 0.085 + state.lateral * 1.7 + river.seed)
      : CURRENT;
    const drag = waterCoupling(state.speed);
    const decay = Math.exp(-drag * dt);
    const gravity = (GRAVITY * Math.max(0, -sample.slope)) / metric;
    state.speed = current + (state.speed - current) * decay + (gravity * (1 - decay)) / drag;
    state.sideways += (crossCurrent - state.sideways) * (1 - Math.exp(-1.3 * dt));
    state.distance += (state.speed * dt) / metric;
    state.lateral += state.sideways * dt;
    state.time += dt;

    for (const stone of stones) {
      const along = Math.cos(state.heading),
        acrossHeading = Math.sin(state.heading);
      const closest = Math.max(
        -0.65,
        Math.min(
          0.65,
          (stone.s - state.distance) * along + (stone.lateral - state.lateral) * acrossHeading,
        ),
      );
      const ds = state.distance + closest * along - stone.s,
        dq = state.lateral + closest * acrossHeading - stone.lateral;
      const radius = stone.radius + HULL_RADIUS;
      const length = Math.hypot(ds, dq);
      if (length >= radius) continue;
      const ns = ds / Math.max(length, 0.00001),
        nq = dq / Math.max(length, 0.00001);
      state.distance += ns * (radius - length + 0.0001);
      state.lateral += nq * (radius - length + 0.0001);
      const approach = state.speed * ns + state.sideways * nq;
      if (approach < 0) {
        state.speed -= 1.08 * approach * ns;
        state.sideways -= 1.08 * approach * nq;
        state.speed *= 0.84;
        state.sideways *= 0.84;
        state.angularVelocity += nq * approach * 0.7 + stone.side * 0.18;
        if (state.time - this.lastContact > 0.7) {
          state.collisions++;
          this.lastContact = state.time;
        }
      }
    }
    const edge = river.sample(state.distance).width / 2 - HULL_RADIUS - 0.12;
    if (Math.abs(state.lateral) > edge) {
      state.lateral = Math.sign(state.lateral) * edge;
      state.sideways *= -0.2;
      state.speed *= 0.98;
    }
    const targetHeading = Math.atan2(state.sideways, Math.max(0.3, state.speed));
    state.angularVelocity += (targetHeading - state.heading) * 2.2 * dt;
    state.angularVelocity *= Math.exp(-2.3 * dt);
    state.heading += state.angularVelocity * dt;
    const first = Math.floor(Math.min(before, state.distance) / FALL_CELL);
    const last = Math.floor(Math.max(before, state.distance) / FALL_CELL);
    for (let cell = first; cell <= last; cell++) {
      const end = river.fall(cell).end;
      if (before < end && state.distance >= end) state.falls++;
    }
  }
}
