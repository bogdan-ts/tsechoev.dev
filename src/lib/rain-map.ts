function hash(seed: number) {
  let a = Math.imul(seed ^ (seed >>> 16), 0x7feb352d);
  a = Math.imul(a ^ (a >>> 15), 0x846ca68b);
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
}
function ease(v: number) {
  return v * v * (3 - 2 * v);
}
export function noise(seed: number, x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = ease(x - i),
    v = ease(y - j);
  const k = seed + Math.imul(i, 1973) + Math.imul(j, 9277);
  return (
    (hash(k) * (1 - u) + hash(k + 1973) * u) * (1 - v) +
    (hash(k + 9277) * (1 - u) + hash(k + 11250) * u) * v
  );
}
export function generateMap(seed: number) {
  let index = 0;
  const random = () => hash(seed + Math.imul(++index, 0x9e3779b9));
  const flip = random() < 0.5;
  const across = (x: number) => (flip ? 100 - x : x);
  const spring = { x: across(19 + Math.floor(random() * 15)), y: 15 + Math.floor(random() * 7) };
  const pond = { x: across(61 + Math.floor(random() * 15)), y: 81 };
  const route = [[spring.x, spring.y]];
  for (let y = 29; y <= 65; y += 12) route.push([across(10 + random() * 21), y]);
  route.push([across(28 + random() * 10), 72], [across(46 + random() * 5), 77], [pond.x, pond.y]);
  const stones = [
    { x: across(49 + random() * 12), y: 11 + random() * 8 },
    { x: across(40 + random() * 8), y: 49 + random() * 12 },
    { x: across(72 + random() * 12), y: 35 + random() * 20 },
  ];
  const hills = new Float32Array(10000);
  for (let i = 0; i < 10000; i++) {
    const x = i % 100,
      y = Math.floor(i / 100);
    hills[i] =
      3.4 * noise(seed, x / 31, y / 31) +
      1.4 * noise(seed + 71, x / 16, y / 16) +
      0.45 * noise(seed + 91, x / 8, y / 8);
  }
  return { spring, pond, route, stones, hills };
}
