import { inBounds, inLake, onPier } from "./valley.ts";

// The cutaway hides the door on the inside. Only the threshold is solid,
// never the space behind the hinge where Rubi might already be standing.
export function doorBlocks(
  x: number,
  z: number,
  opened: boolean,
  angle: number,
) {
  return Math.abs(z) < 0.45 && Math.abs(x) < 1.1 && (!opened || angle < 1.5);
}

export function doorAction(x: number, z: number, opened: boolean) {
  if (Math.abs(x) >= 1.48 || Math.abs(z) >= 1.94) return "";
  if (!opened) return "Buka pintu";
  return Math.abs(z) < 0.49 ? "" : "Tutup pintu";
}

// Keep camera hysteresis only at the doorway. The side walls end at x=±4.05.
export function inCottage(x: number, z: number, wasInside: boolean) {
  if (Math.abs(x) >= 4.05 || z <= -6.5) return false;
  return z < 0.29 || (wasInside && Math.abs(x) < 1 && z < 0.68);
}

export type Block = [number, number, number, number];

// Static obstacles occupy a handful of cells. Movement only queries one.
export function collisionGrid(blocks: Block[]) {
  const cells = new Map<number, Block[]>();
  const cell = (v: number) => Math.floor(v / 4);
  const key = (i: number, j: number) => i + j * 256;
  for (const block of blocks) {
    const [cx, cz, w, d] = block;
    for (let i = cell(cx - w); i <= cell(cx + w); i++) {
      for (let j = cell(cz - d); j <= cell(cz + d); j++) {
        const k = key(i, j);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k)!.push(block);
      }
    }
  }
  return (x: number, z: number) => {
    if (!inBounds(x, z) || (inLake(x, z) && !onPier(x, z))) return false;
    const nearby = cells.get(key(cell(x), cell(z)));
    if (nearby)
      for (let i = 0; i < nearby.length; i++) {
        const b = nearby[i];
        if (Math.abs(x - b[0]) < b[2] && Math.abs(z - b[1]) < b[3])
          return false;
      }
    return true;
  };
}
