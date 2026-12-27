import { clearing } from "./valley.ts";
import * as T from "three";
import { material } from "./materials.ts";

export function meadow(scene: T.Scene, rand: () => number) {
  const plane = new T.PlaneGeometry(150, 150);
  const uv = plane.getAttribute("uv");
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * 24, uv.getY(i) * 24);
  const ground = new T.Mesh(plane, material("soil", "#b1d265"));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);
  // Build a tuft of folded blades once and instance it over the meadow.
  const verts: number[] = [],
    bladeUV: number[] = [];
  for (let j = 0; j < 8; j++) {
    const a = j * 2.4,
      x = Math.cos(a) * 0.12,
      z = Math.sin(a) * 0.12,
      h = 0.14 + rand() * 0.23;
    bladeUV.push(0, 0, 1, 0, 0.5, 1);
    verts.push(
      x - z * 0.33,
      0,
      z + x * 0.33,
      x + z * 0.33,
      0,
      z - x * 0.33,
      x * 1.7,
      h,
      z * 1.7,
    );
  }
  const tuft = new T.BufferGeometry();
  tuft.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  tuft.setAttribute("uv", new T.Float32BufferAttribute(bladeUV, 2));
  tuft.computeVertexNormals();
  const blade = material("leaf", 0xffffff);
  blade.side = T.DoubleSide;

  // Precompute transforms in four-unit cells. Only copy potentially visible
  // instances when crossing a half-unit boundary, never regenerate in motion.
  const cells: { x: number; z: number; start: number; end: number }[] = [];
  const capacity = 17 * 26 * 80;
  const matrices = new Float32Array(capacity * 16),
    tints = new Float32Array(capacity * 3);
  let next = 0;
  const dummy = new T.Object3D(),
    color = new T.Color();
  for (let cz = -6; cz <= 10; cz++)
    for (let cx = -13; cx <= 12; cx++) {
      const start = next;
      for (let i = 0; i < 80; i++) {
        const x = (cx + rand()) * 4,
          z = (cz + rand()) * 4;
        if (clearing(x, z)) continue;
        dummy.position.set(x, -0.02, z);
        dummy.rotation.y = rand() * 6.28;
        dummy.scale.setScalar(0.5 + rand() * 0.8);
        dummy.updateMatrix();
        dummy.matrix.toArray(matrices, next * 16);
        color.setHSL(0.19 + rand() * 0.08, 0.61, 0.23 + rand() * 0.22);
        color.toArray(tints, next++ * 3);
      }
      cells.push({ x: cx * 4 + 2, z: cz * 4 + 2, start, end: next });
    }

  // At most nine columns by eight rows, even on an ultrawide screen.
  const grass = new T.InstancedMesh(tuft, blade, 9 * 8 * 80);
  grass.setColorAt(0, color);
  grass.instanceColor!.setUsage(T.DynamicDrawUsage);
  grass.instanceMatrix.setUsage(T.DynamicDrawUsage);
  grass.receiveShadow = true;
  grass.frustumCulled = false;
  scene.add(grass);
  const test = new T.Sphere(new T.Vector3(), 0.95);
  return (view: T.Frustum, px: number, pz: number, low: boolean) => {
    let n = 0;
    for (const cell of cells) {
      if (Math.abs(cell.x - px) > 16.5 || cell.z - pz < -18 || cell.z - pz > 11)
        continue;
      const limit = low
        ? Math.ceil(((cell.end - cell.start) * 650) / 2400) + cell.start
        : cell.end;
      for (let i = cell.start; i < limit; i++) {
        const k = i * 16;
        test.center.set(matrices[k + 12], 0.2, matrices[k + 14]);
        if (!view.intersectsSphere(test)) continue;
        for (let j = 0; j < 16; j++)
          grass.instanceMatrix.array[n * 16 + j] = matrices[k + j];
        grass.instanceColor!.setXYZ(
          n,
          tints[i * 3],
          tints[i * 3 + 1],
          tints[i * 3 + 2],
        );
        n++;
      }
    }
    grass.count = n;
    for (const attr of [grass.instanceMatrix, grass.instanceColor!]) {
      attr.clearUpdateRanges();
      if (n) attr.addUpdateRange(0, n * attr.itemSize);
      attr.needsUpdate = true;
    }
  };
}
