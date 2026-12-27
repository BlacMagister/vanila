import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { material, profiles, type Surface } from "./materials.ts";

// Project one face at a time, in local units. Grain follows the long axis of
// each plank, even if it is subsequently tilted to follow the roof pitch.
function project(
  g: T.BufferGeometry,
  kind: Surface,
  offset: number,
  origin: T.Vector3,
) {
  const p = g.getAttribute("position");
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2);
  const period = profiles[kind].period;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  const dimensions = new T.Vector3();
  g.computeBoundingBox();
  g.boundingBox!.getSize(dimensions);
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    const normal = b.cross(c);
    const nx = Math.abs(normal.x),
      ny = Math.abs(normal.y),
      nz = Math.abs(normal.z);
    const horizontal = ny >= nx && ny >= nz;
    let u = nx > nz && !horizontal ? 2 : 0;
    let v = horizontal ? 2 : 1;
    if (
      kind === "oak" &&
      dimensions.getComponent(v) > dimensions.getComponent(u)
    )
      [u, v] = [v, u];
    for (let j = i; j < i + 3; j++) {
      a.fromBufferAttribute(p, j);
      if (kind === "stone") a.add(origin);
      uv.setXY(
        j,
        a.getComponent(u) / period + offset,
        a.getComponent(v) / period + offset * 0.61,
      );
    }
  }
  g.setAttribute("uv", uv);
}

// Batch by material within one independent transform (wall, hinge or joint).
export class SurfaceBatch {
  private parts = new Map<Surface, T.BufferGeometry[]>();
  add(
    kind: Surface,
    tint: T.ColorRepresentation,
    source: T.BufferGeometry,
    transform: T.Object3D,
  ) {
    const geometry = source.index ? source.toNonIndexed() : source.clone();
    const { x, y, z } = transform.scale;
    geometry.scale(x, y, z);
    const parts = this.parts.get(kind) ?? [];
    project(
      geometry,
      kind,
      kind === "oak" || kind === "pine" ? parts.length * 0.317 : 0,
      transform.position,
    );
    geometry.applyQuaternion(transform.quaternion);
    const pos = transform.position;
    geometry.translate(pos.x, pos.y, pos.z);
    const rgb = new T.Color(tint);
    const colors = new Float32Array(
      geometry.getAttribute("position").count * 3,
    );
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(geometry);
    this.parts.set(kind, parts);
  }

  finish(group: T.Object3D) {
    for (const [kind, parts] of this.parts) {
      const mesh = new T.Mesh(mergeGeometries(parts), material(kind));
      mesh.name = kind;
      mesh.matrixAutoUpdate = false; // Part transforms have already been baked in.
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    this.parts.clear();
  }
}

// Blender material names come from the palette in fox.py. Keep the four
// animated joints intact while combining their static children.
const foxPalette: Record<string, Surface> = {
  "187879": "linen",
  ffbd30: "linen",
  ea652a: "fur",
  fff1ce: "fur",
  "352335": "lacquer",
  "904123": "leather",
  cc7431: "leather",
  "843437": "fur",
  ffab75: "fur",
  "633632": "leather",
};
export function prepareFox(model: T.Object3D) {
  const parents = new Set<T.Object3D>();
  model.traverse((o) => {
    if (o instanceof T.Mesh && o.parent) parents.add(o.parent);
  });
  for (const parent of parents) {
    const batch = new SurfaceBatch();
    for (const part of [...parent.children]) {
      if (!(part instanceof T.Mesh)) continue;
      const mat = part.material as T.MeshStandardMaterial;
      const darkLeg = mat.name === "352335" && parent.name.startsWith("leg");
      batch.add(
        darkLeg ? "leather" : (foxPalette[mat.name] ?? "fur"),
        mat.color,
        part.geometry,
        part,
      );
      parent.remove(part);
    }
    batch.finish(parent);
  }
}
