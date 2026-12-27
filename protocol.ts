import { inBounds, inLake, onPier } from "./valley.ts";
import { doorAction, inCottage } from "./navigation.ts";

export type Pose = { x: number; z: number; yaw: number };
export type Home = { opened: boolean; lit: boolean; night: boolean };
export type Action = keyof Home;
export type Player = Pose & { slot: number };
export type Packet =
  | { type: "welcome"; self: Player; friend: Player | null; home: Home }
  | { type: "peer"; friend: Player | null }
  | { type: "home"; home: Home }
  | { type: "full" };
export const roomPattern = /^[a-f0-9]{32}$/;
export function validPose(p: Pose) {
  return (
    [p.x, p.z, p.yaw].every(Number.isFinite) &&
    Math.abs(p.yaw) <= Math.PI + 0.001 &&
    inBounds(p.x, p.z) &&
    (!inLake(p.x, p.z) || onPier(p.x, p.z))
  );
}
export function nearby(
  p: Pick<Pose, "x" | "z">,
  home: Home,
  inside = inCottage(p.x, p.z, false),
): Action | null {
  if (doorAction(p.x, p.z, home.opened)) return "opened";
  if (inside && p.z < -2 && p.x < -1) return "night";
  if (inside && p.z < -3.58 && p.x > 1.19) return "lit";
  return null;
}
export function canClose(p: Pick<Pose, "x" | "z">) {
  return Math.abs(p.x) >= 1.1 || Math.abs(p.z) >= 0.49;
}
