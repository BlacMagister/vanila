import * as T from "three";
import { material } from "./materials.ts";

export function meadow(scene: T.Scene, rand: () => number) {
  const plane = new T.PlaneGeometry(100, 100);
  const uv = plane.getAttribute("uv");
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * 16, uv.getY(i) * 16);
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
  const grass = new T.InstancedMesh(tuft, blade, 2400);
  const dummy = new T.Object3D();
  for (let i = 0; i < grass.count;) {
    const x = rand() * 28 - 14,
      z = rand() * 22 - 10;
    if (Math.abs(x) < 1.8 || (z < 0.8 && Math.abs(x) < 4.5)) continue;
    dummy.position.set(x, -0.02, z);
    dummy.rotation.y = rand() * 6.28;
    dummy.scale.setScalar(0.5 + rand() * 0.8);
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
    grass.setColorAt(
      i++,
      new T.Color().setHSL(0.19 + rand() * 0.08, 0.61, 0.23 + rand() * 0.22),
    );
  }
  grass.receiveShadow = true;
  scene.add(grass);
  return grass;
}
