import type { BoatState } from "./physics";
type Racer = { readonly state: Pick<BoatState, "distance"> };

export function selectFollowLeader(current: number, boats: readonly Racer[]) {
  if (!boats.length) throw new RangeError("A camera target requires at least one boat");
  let leader = 0;
  for (let id = 1; id < boats.length; id++)
    if (boats[id].state.distance > boats[leader].state.distance) leader = id;
  // A lead smaller than a hull is not a meaningful camera handover.
  // The actual race order remains independent of this visual hysteresis.
  return !boats[current] || boats[leader].state.distance - boats[current].state.distance > 0.75
    ? leader
    : current;
}
