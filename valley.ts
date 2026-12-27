// Shared by the game and the room server. All dimensions are in scene units.
export const bounds = { left: -34, right: 34, north: -6.1, south: 31 };
export const lake = { x: 23, z: 0, rx: 8, rz: 6 };

export function inBounds(x: number, z: number) {
  return (
    x > bounds.left && x < bounds.right && z > bounds.north && z < bounds.south
  );
}

export function inLake(x: number, z: number) {
  return ((x - lake.x) / lake.rx) ** 2 + ((z - lake.z) / lake.rz) ** 2 < 1;
}
export function onPier(x: number, z: number) {
  return Math.abs(x - lake.x) < 1.35 && z > 0.15 && z < 7;
}

export function trail(x: number, z: number) {
  return (
    (Math.abs(x) < 1.65 && z >= 0 && z < 23) ||
    (Math.abs(z - 9) < 1.5 && Math.abs(x) < 24) ||
    (Math.abs(x - 23) < 1.7 && z > 0 && z < 10)
  );
}

export function clearing(x: number, z: number) {
  return (
    (Math.abs(x) < 4.45 && z < 0.8 && z > -7) ||
    trail(x, z) ||
    inLake(x, z) ||
    (Math.abs(x + 23) < 4 && Math.abs(z - 5) < 3.3) ||
    (Math.abs(x) < 4 && Math.abs(z - 24) < 3.7)
  );
}

export function zone(x: number, z: number) {
  if (z > 18 && Math.abs(x) < 12) return "Taman Hati";
  if (x > 13) return "Telaga Biru";
  if (x < -13) return "Kebun Sakura";
  return "Pondok Rubi";
}
