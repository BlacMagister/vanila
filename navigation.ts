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
