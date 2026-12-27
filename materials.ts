import * as T from "three";
import { noise } from "./noise.ts";

// Period in world units, mean roughness, normal strength and metalness.
// Only the hardware is metallic. Glass and finished leather are smooth dielectrics.
export const profiles = {
  oak: { period: 2.65, rough: 0.52, relief: 0.44, metal: 0 },
  plaster: { period: 1.8, rough: 0.88, relief: 0.8, metal: 0 },
  slate: { period: 2.24, rough: 0.56, relief: 0.83, metal: 0 },
  brick: { period: 1.24, rough: 0.84, relief: 0.94, metal: 0 },
  glass: { period: 1.95, rough: 0.16, relief: 0.06, metal: 0 },
  brass: { period: 0.36, rough: 0.28, relief: 0.24, metal: 0.92 },
  linen: { period: 0.88, rough: 0.89, relief: 0.36, metal: 0 },
  wool: { period: 1.05, rough: 0.91, relief: 0.42, metal: 0 },
  quilt: { period: 1.08, rough: 0.88, relief: 0.54, metal: 0 },
  shade: { period: 0.65, rough: 0.78, relief: 0.28, metal: 0 },
  soil: { period: 6.25, rough: 0.94, relief: 1.4, metal: 0 },
  stone: { period: 2.9, rough: 0.82, relief: 0.84, metal: 0 },
  bark: { period: 1.9, rough: 0.9, relief: 0.95, metal: 0 },
  pine: { period: 2.9, rough: 0.84, relief: 0.84, metal: 0 },
  leaf: { period: 0.5, rough: 0.66, relief: 0.49, metal: 0 },
  petal: { period: 0.34, rough: 0.66, relief: 0.21, metal: 0 },
  fur: { period: 0.72, rough: 0.9, relief: 0.38, metal: 0 },
  leather: { period: 0.4, rough: 0.53, relief: 0.44, metal: 0 },
  lacquer: { period: 0.28, rough: 0.21, relief: 0.08, metal: 0 },
};
export type Surface = keyof typeof profiles;
const N = 128;
const tau = 2 * Math.PI;
const wave = (x: number) => Math.cos(tau * x);
const seam = (x: number, width: number) =>
  Math.max(0, 1 - Math.abs(x - Math.round(x)) / width);
const saturate = (x: number) => Math.min(1, Math.max(0, x));
const field = noise(N);
const at = (x: number, y: number) => (y & (N - 1)) * N + (x & (N - 1));

// The gap between the two nearest stone centers forms a recessed joint.
// Sample periodic centers so the path continues across tile boundaries.
function pavers(u: number, v: number) {
  const x = 4 * u,
    y = 5 * v;
  let first = Infinity,
    second = Infinity,
    tint = 0;
  for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
    for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) {
      const id = ((i + 4) % 4) + 4 * ((j + 5) % 5);
      const dx = x - i - 0.5 - 0.22 * wave(id * 0.371);
      const dy = y - j - 0.5 - 0.22 * wave(id * 0.713);
      const r = dx * dx + dy * dy;
      if (r < first) {
        second = first;
        first = r;
        tint = 0.073 * wave(id * 0.13);
      } else second = Math.min(second, r);
    }
  }
  return (
    0.6 +
    tint -
    0.36 * (1 - T.MathUtils.smoothstep(second - first, 0.012, 0.18))
  );
}

// A tileable relief field drives colour, surface normals and micro-occlusion.
function sample(kind: Surface, x: number, y: number) {
  const u = x / N,
    v = y / N;
  const n = field[at(x, y)] - 0.5,
    f = field[at(4 * y, 4 * x)] - 0.5;
  const speck = field[at(17 * x + 3 * y, 13 * y - x)] - 0.5;
  switch (kind) {
    case "oak": {
      const knot = Math.exp(-5 * (2 - wave(u - 0.28) - wave(v - 0.57)));
      const t = v + 0.085 * n + 0.016 * wave(u) + 0.085 * knot;
      const rings = wave(10 * t + 0.13 * wave(3 * t));
      return (
        0.56 +
        0.31 * n +
        0.115 * rings +
        0.065 * wave(32 * t) -
        0.22 * knot -
        0.18 * seam(10 * t, 0.14)
      );
    }
    case "bark":
      return (
        0.5 +
        0.54 * n +
        0.25 * f +
        0.19 * wave(13 * u + 1.5 * n) -
        0.15 * seam(23 * u + 2 * n, 0.22)
      );
    case "slate":
    case "brick": {
      const slate = kind === "slate";
      const row = v * (slate ? 4 : 6);
      const col = u * (slate ? 5 : 3) + 0.5 * Math.floor(row);
      const joint = Math.max(seam(col, 0.055), seam(row, 0.085));
      return (
        0.56 +
        0.32 * n +
        0.18 * f +
        0.065 * wave(Math.floor(col) * 0.4 + Math.floor(row) * 0.5) -
        0.53 * joint -
        (slate ? 0.11 * (row - Math.floor(row)) : 0)
      );
    }
    case "wool":
    case "quilt":
    case "shade":
    case "linen": {
      const weave = 0.07 * (wave(28 * u) + wave(28 * v)) + 0.09 * speck;
      if (kind === "wool") {
        const diamond = Math.abs(wave(2 * u) + wave(2 * v));
        return 0.48 + weave + 0.18 * n + 0.34 * seam(diamond, 0.18);
      }
      if (kind === "quilt")
        return (
          0.57 +
          weave +
          0.25 * n -
          0.31 * Math.max(seam(3 * (u + v), 0.095), seam(3 * (u - v), 0.095))
        );
      return (
        0.53 + weave + 0.22 * n + (kind === "shade" ? 0.08 * wave(16 * u) : 0)
      );
    }
    case "fur":
      return (
        0.56 +
        0.3 * n +
        0.42 * (field[at(x * 6 + y, y * 2)] - 0.5) +
        0.12 * speck
      );
    case "leather":
      return 0.52 + 0.36 * n + 0.4 * f + 0.22 * speck;
    case "brass":
      return 0.6 + 0.32 * n + 0.42 * (field[at(x, 12 * y)] - 0.5);
    case "glass":
      return 0.55 + 0.3 * n + 0.37 * seam(u - v + 0.2, 0.14);
    case "lacquer":
      return 0.6 + 0.18 * n + 0.06 * f;
    case "leaf":
      return (
        0.54 +
        0.3 * n +
        0.23 * wave(u) +
        0.13 * seam(6 * v - 2 * Math.abs(u - 0.5), 0.15)
      );
    case "pine": {
      // Clusters of short needles with uneven, downward-facing tips.
      const needles = field[at(5 * x + 2 * y, y * 2)] - 0.5;
      return (
        0.55 +
        0.54 * n +
        0.3 * f +
        0.29 * needles +
        0.06 * wave(6 * v + 1.8 * n + f)
      );
    }
    case "petal":
      return 0.54 + 0.4 * n + 0.08 * wave(9 * u + wave(v));
    case "soil":
      return 0.52 + 0.97 * n + 0.36 * f + 0.19 * speck;
    case "stone":
      return (
        pavers(u + 0.025 * n, v + 0.018 * f) +
        0.22 * n +
        0.17 * f +
        0.095 * speck
      );
    case "plaster":
      return 0.59 + 0.23 * n + 0.14 * f + 0.13 * speck;
  }
}

function texture(bytes: Uint8Array, color = false) {
  const map = new T.DataTexture(bytes, N, N);
  if (color) map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function bake(kind: Surface) {
  const profile = profiles[kind];
  const h = Float32Array.from({ length: N * N }, (_, i) =>
    saturate(sample(kind, i % N, Math.floor(i / N))),
  );
  const color = new Uint8Array(h.length * 4),
    normal = new Uint8Array(color.length),
    orm = new Uint8Array(color.length);
  for (let i = 0; i < h.length; i++) {
    const x = i % N,
      y = Math.floor(i / N),
      k = 4 * i;
    const dx = (h[at(x - 1, y)] - h[at(x + 1, y)]) * profile.relief;
    const dy = (h[at(x, y - 1)] - h[at(x, y + 1)]) * profile.relief;
    const z = 1 / Math.hypot(dx, dy, 1);
    normal[k] = Math.round(127.5 * (1 + dx * z));
    normal[k + 1] = Math.round(127.5 * (1 + dy * z));
    normal[k + 2] = Math.round(127.5 * (1 + z));
    const recess = Math.max(0, 0.69 - h[i]);
    const shade = 1 - recess * (kind === "soil" ? 0.66 : 0.52);
    color[k] = 255 * shade;
    color[k + 1] = 255 * (kind === "soil" ? 1 - recess * 0.41 : shade);
    color[k + 2] = 255 * (kind === "oak" ? 1 - recess * 0.64 : shade);
    // Linear ORM texture, using Three.js / glTF channel conventions.
    orm[k] = 255 * (1 - 0.45 * recess);
    orm[k + 1] = 255 * saturate(profile.rough + 0.25 * (0.5 - h[i]));
    orm[k + 2] = 255 * profile.metal;
    color[k + 3] = orm[k + 3] = normal[k + 3] = 255;
  }
  const packed = texture(orm);
  return {
    map: texture(color, true),
    normalMap: texture(normal),
    aoMap: packed,
    roughnessMap: packed,
    metalnessMap: profile.metal ? packed : null,
    metalness: profile.metal ? 1 : 0,
  };
}

const maps = new Map<Surface, ReturnType<typeof bake>>();
export function material(kind: Surface, color?: T.ColorRepresentation) {
  let textures = maps.get(kind);
  if (!textures) {
    textures = bake(kind);
    maps.set(kind, textures);
  }
  return new T.MeshStandardMaterial({
    ...textures,
    name: kind,
    color: color ?? 0xffffff,
    vertexColors: color === undefined,
  });
}

// An inexpensive reflected sky and meadow for brass, glass and polished eyes.
// Three.js prefilters this once. The visible sky remains independent.
export function reflectionSky() {
  const width = 256,
    height = 128;
  const pixels = new Uint8Array(width * height * 4);
  const grass = new T.Color("#85934b"),
    horizon = new T.Color("#fff4d8"),
    sky = new T.Color("#7eb9fc");
  const c = new T.Color();
  for (let i = 0; i < height; i++) {
    const altitude = Math.sin(((i + 0.5) / height - 0.5) * Math.PI);
    c.copy(horizon).lerp(
      altitude < 0 ? grass : sky,
      Math.pow(Math.abs(altitude), 0.45),
    );
    for (let x = 0; x < width; x++) {
      const k = 4 * (i * width + x);
      pixels[k] = 255 * c.r;
      pixels[k + 1] = 255 * c.g;
      pixels[k + 2] = 255 * c.b;
      pixels[k + 3] = 255;
    }
  }
  const env = new T.DataTexture(pixels, width, height);
  env.mapping = T.EquirectangularReflectionMapping;
  env.minFilter = env.magFilter = T.LinearFilter;
  env.needsUpdate = true;
  return env;
}
