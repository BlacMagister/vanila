import * as T from "three";

// Periodic, multi-scale value noise for seamless ground and cloud textures.
export function noise(size: number, volume = false) {
  let seed = 781;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const field = new Float32Array(size * size * (volume ? size : 1));
  for (let n = 4, amp = 0.55; n <= size; n *= 2, amp *= 0.54) {
    const lattice = Float32Array.from(
      { length: n * n * (volume ? n : 1) },
      random,
    );
    const sample = (x: number, y: number, z: number) =>
      lattice[(x % n) + n * ((y % n) + n * (volume ? z % n : 0))];
    const smooth = (x: number) => x * x * (3 - 2 * x);
    const mix = T.MathUtils.lerp;
    for (let i = 0; i < field.length; i++) {
      const x = ((i % size) * n) / size,
        y = ((Math.floor(i / size) % size) * n) / size,
        z = (Math.floor(i / (size * size)) * n) / size;
      const a = Math.floor(x),
        b = Math.floor(y),
        c = Math.floor(z),
        u = smooth(x - a),
        v = smooth(y - b);
      const slice = (k: number) =>
        mix(
          mix(sample(a, b, k), sample(a + 1, b, k), u),
          mix(sample(a, b + 1, k), sample(a + 1, b + 1, k), u),
          v,
        );
      field[i] += amp * mix(slice(c), slice(c + 1), smooth(z - c));
    }
  }
  return field;
}
