// Separable binomial filter on display data only. Reuse buffers during animation.
export function shoreField(
  input: Float32Array,
  out = new Float32Array(10000),
  tmp = new Float32Array(10000),
) {
  for (let i = 202; i < 9798; i++)
    tmp[i] =
      (input[i - 2] + 4 * input[i - 1] + 6 * input[i] + 4 * input[i + 1] + input[i + 2]) / 16;
  for (let i = 202; i < 9798; i++)
    out[i] = (tmp[i - 200] + 4 * tmp[i - 100] + 6 * tmp[i] + 4 * tmp[i + 100] + tmp[i + 200]) / 16;
  return out;
}
// Catmull-Rom: adjacent intervals share the same tangent.
export function sample(a: number, b: number, c: number, d: number, t: number) {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}
export function row(field: Float32Array, i: number, u: number) {
  return sample(field[i - 1], field[i], field[i + 1], field[i + 2], u);
}
export function surface(field: Float32Array, i: number, u: number, v: number) {
  return sample(
    row(field, i - 100, u),
    row(field, i, u),
    row(field, i + 100, u),
    row(field, i + 200, u),
    v,
  );
}
