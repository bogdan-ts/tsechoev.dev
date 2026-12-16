import { MAX_BOATS } from "./config";
import { BoatSimulation, FIXED_STEP, type BoatState } from "./physics";
import { HULL_RADIUS, random } from "./river";

// Closest points on the two centerline segments of capsule hulls.
export function resolveBoatContact(a: BoatState, b: BoatState) {
  // Bounding circles reject distant pairs before allocating capsule candidates.
  const reach = 1.3 + HULL_RADIUS * 2;
  if ((a.distance - b.distance) ** 2 + (a.lateral - b.lateral) ** 2 >= reach ** 2) return false;
  const da = [Math.cos(a.heading) * 1.3, Math.sin(a.heading) * 1.3];
  const db = [Math.cos(b.heading) * 1.3, Math.sin(b.heading) * 1.3];
  const pa = [a.distance - da[0] / 2, a.lateral - da[1] / 2];
  const pb = [b.distance - db[0] / 2, b.lateral - db[1] / 2];
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  const candidates: number[][] = [];
  for (const t of [0, 1]) {
    const x = pa[0] + t * da[0],
      y = pa[1] + t * da[1];
    const u = clamp(((x - pb[0]) * db[0] + (y - pb[1]) * db[1]) / 1.69);
    candidates.push([t, u]);
    const bx = pb[0] + t * db[0],
      by = pb[1] + t * db[1];
    const v = clamp(((bx - pa[0]) * da[0] + (by - pa[1]) * da[1]) / 1.69);
    candidates.push([v, t]);
  }
  const cross = da[0] * db[1] - da[1] * db[0];
  if (Math.abs(cross) > 1e-8) {
    const x = pb[0] - pa[0],
      y = pb[1] - pa[1];
    const t = (x * db[1] - y * db[0]) / cross,
      u = (x * da[1] - y * da[0]) / cross;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) candidates.push([t, u]);
  }
  let best = Infinity,
    ta = 0,
    tb = 0,
    nx = 0,
    ny = 0;
  for (const [t, u] of candidates) {
    const x = pa[0] + t * da[0] - pb[0] - u * db[0],
      y = pa[1] + t * da[1] - pb[1] - u * db[1];
    const d = Math.hypot(x, y);
    if (d < best) {
      best = d;
      ta = t;
      tb = u;
      nx = x;
      ny = y;
    }
  }
  const diameter = HULL_RADIUS * 2;
  if (best >= diameter) return false;
  if (best < 1e-8) {
    nx = a.distance - b.distance;
    ny = a.lateral - b.lateral;
    if (Math.hypot(nx, ny) < 1e-8) {
      nx = 0;
      ny = 1;
    }
  }
  const length = Math.hypot(nx, ny);
  nx /= length;
  ny /= length;
  const correction = (diameter - best + 1e-5) / 2;
  a.distance += nx * correction;
  a.lateral += ny * correction;
  b.distance -= nx * correction;
  b.lateral -= ny * correction;
  // A nearly parallel pair has a contact patch, not a single arbitrary end.
  // Keep the true closest-point normal/depth, but apply its impulse at the
  // overlap midpoint so tiny heading changes cannot flip the torque end to end.
  if (Math.abs(cross) < 1.69 * 0.1) {
    const ux = da[0] / 1.3,
      uy = da[1] / 1.3;
    const start = (pb[0] - pa[0] - da[0] / 2) * ux + (pb[1] - pa[1] - da[1] / 2) * uy;
    const end = start + db[0] * ux + db[1] * uy;
    const lo = Math.max(-0.65, Math.min(start, end));
    const hi = Math.min(0.65, Math.max(start, end));
    if (hi > lo) {
      ta = ((lo + hi) / 2 + 0.65) / 1.3;
      const x = pa[0] + ta * da[0],
        y = pa[1] + ta * da[1];
      tb = clamp(((x - pb[0]) * db[0] + (y - pb[1]) * db[1]) / 1.69);
    }
  }
  const inertia = 0.6;
  const ax = (ta - 0.5) * da[0] - nx * HULL_RADIUS,
    ay = (ta - 0.5) * da[1] - ny * HULL_RADIUS;
  const bx = (tb - 0.5) * db[0] + nx * HULL_RADIUS,
    by = (tb - 0.5) * db[1] + ny * HULL_RADIUS;
  const an = ax * ny - ay * nx,
    bn = bx * ny - by * nx;
  const approach =
    (a.speed - b.speed) * nx +
    (a.sideways - b.sideways) * ny +
    a.angularVelocity * an -
    b.angularVelocity * bn;
  if (approach < 0) {
    const impulse = (-1.12 * approach) / (2 + (an * an + bn * bn) / inertia);
    a.speed += nx * impulse;
    a.sideways += ny * impulse;
    b.speed -= nx * impulse;
    b.sideways -= ny * impulse;
    a.angularVelocity += (an * impulse) / inertia;
    b.angularVelocity -= (bn * impulse) / inertia;
    const at = ax * nx + ay * ny,
      bt = bx * nx + by * ny;
    const tangent =
      (a.speed - b.speed) * -ny +
      (a.sideways - b.sideways) * nx +
      a.angularVelocity * at -
      b.angularVelocity * bt;
    const friction = Math.max(
      -impulse * 0.08,
      Math.min(impulse * 0.08, -tangent / (2 + (at * at + bt * bt) / inertia)),
    );
    a.speed -= ny * friction;
    a.sideways += nx * friction;
    b.speed += ny * friction;
    b.sideways -= nx * friction;
    a.angularVelocity += (at * friction) / inertia;
    b.angularVelocity -= (bt * friction) / inertia;
  }
  return true;
}

export class BoatRace {
  readonly boats: BoatSimulation[];
  readonly boatIds: number[] = [0];
  private accumulator = 0;
  private readonly previous: BoatState[] = [];
  constructor(private readonly seed: number) {
    this.boats = [new BoatSimulation(seed, true, true)];
    this.boats[0].state.lateral = [-1.6, 0, 1.6][Math.floor(random(seed, 0, 320) * 3)];
    this.previous.push({ ...this.boats[0].state });
  }
  get leader() {
    let leader = this.boats[0];
    for (let i = 1; i < this.boats.length; i++) {
      if (this.boats[i].state.distance > leader.state.distance) leader = this.boats[i];
    }
    return leader;
  }
  get order() {
    return this.boats
      .map((_, i) => i)
      .sort((a, b) => this.boats[b].state.distance - this.boats[a].state.distance || a - b);
  }
  addBoat() {
    if (this.boats.length >= MAX_BOATS) return false;
    const leader = this.leader,
      base = leader.state;
    const boat = new BoatSimulation(this.seed, true, true);
    const offset = Math.floor(random(this.seed, this.boats.length, 321) * 3);
    const lanes = [0, 1, 2].map((i) => [-1.6, 0, 1.6][(i + offset) % 3]);
    for (let behind = 0; behind <= 12; behind += 2.6) {
      for (const lane of lanes) {
        boat.state.distance = base.distance - behind;
        boat.state.lateral = lane;
        const free = this.boats.every(
          (other) =>
            Math.abs(other.state.distance - boat.state.distance) > 2.5 ||
            Math.abs(other.state.lateral - lane) > 1.15,
        );
        const safe = boat.river
          .nearbyRocks(boat.state.distance)
          .every(
            (rock) =>
              Math.hypot(rock.s - boat.state.distance, rock.lateral - lane) > rock.radius + 1.25,
          );
        if (free && safe) {
          boat.state.speed = base.speed;
          boat.state.time = base.time;
          const id = Array.from({ length: MAX_BOATS }, (_, id) => id).find(
            (id) => !this.boatIds.includes(id),
          );
          if (id === undefined) return false;
          this.boatIds.push(id);
          this.boats.push(boat);
          this.previous.push({ ...boat.state });
          return true;
        }
      }
    }
    return false;
  }
  removeBoat(index: number) {
    if (this.boats.length <= 1 || !Number.isInteger(index) || !this.boats[index]) return false;
    this.boats.splice(index, 1);
    this.previous.splice(index, 1);
    this.boatIds.splice(index, 1);
    return true;
  }
  renderState(id: number): Readonly<BoatState> {
    const current = this.boats[id]?.state,
      previous = this.previous[id];
    if (!current || !previous) throw new RangeError("Unknown boat");
    const alpha = Math.max(0, Math.min(1, this.accumulator / FIXED_STEP));
    return {
      ...current,
      distance: previous.distance + (current.distance - previous.distance) * alpha,
      lateral: previous.lateral + (current.lateral - previous.lateral) * alpha,
      heading: previous.heading + (current.heading - previous.heading) * alpha,
      sideways: previous.sideways + (current.sideways - previous.sideways) * alpha,
      time: previous.time + (current.time - previous.time) * alpha,
    };
  }
  private resolveFleetContacts() {
    if (this.boats.length < 2) return;
    const river = this.boats[0].river;
    // Rendering places boats at (s, river.x(s) + lateral), with their heading
    // measured relative to the river tangent. Capsules must use that same frame.
    const world = this.boats.map(({ state }) => {
      const tangent = river.tangent(state.distance);
      const metric = Math.hypot(1, tangent.x, tangent.y);
      const forward = state.speed / metric;
      return {
        ...state,
        lateral: river.sample(state.distance).x + state.lateral,
        heading: Math.atan(tangent.x) + state.heading,
        speed: forward,
        sideways: state.sideways + tangent.x * forward,
      };
    });
    // Pair corrections can push a middle boat into its other neighbour.
    for (let pass = 0; pass < 12; pass++) {
      let contact = false;
      for (let i = 0; i < world.length; i++)
        for (let j = i + 1; j < world.length; j++)
          contact = resolveBoatContact(world[i], world[j]) || contact;
      if (!contact) break;
    }
    for (let id = 0; id < world.length; id++) {
      const solved = world[id],
        state = this.boats[id].state;
      const tangent = river.tangent(solved.distance);
      state.distance = solved.distance;
      state.lateral = solved.lateral - river.sample(solved.distance).x;
      state.speed = solved.speed * Math.hypot(1, tangent.x, tangent.y);
      state.sideways = solved.sideways - tangent.x * solved.speed;
      state.angularVelocity = solved.angularVelocity;
    }
  }
  advance(delta: number) {
    this.accumulator += Math.max(0, delta);
    while (this.accumulator + 1e-10 >= FIXED_STEP) {
      for (let id = 0; id < this.boats.length; id++) {
        Object.assign(this.previous[id], this.boats[id].state);
        this.boats[id].step(FIXED_STEP);
      }
      this.resolveFleetContacts();
      this.accumulator -= FIXED_STEP;
    }
  }
}
