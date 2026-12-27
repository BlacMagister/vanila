import * as T from "three";
import { material, type Surface } from "./materials.ts";
import { SurfaceBatch } from "./surfaces.ts";
import { clearing, lake } from "./valley.ts";
import type { Block } from "./navigation.ts";

export function landscape(scene: T.Scene, blocks: Block[], rand: () => number) {
  const box = new T.BoxGeometry(),
    sphere = new T.DodecahedronGeometry(1);
  const transform = new T.Object3D();
  const timber = "#8b4934",
    trim = "#ffd690";
  // Separate landmarks let the camera and shadow frusta cull each area.
  const landmarks: { mesh: T.Mesh; bounds: T.Box3 }[] = [];
  function landmark(name: string) {
    const group = new T.Group(),
      parts = new SurfaceBatch();
    group.name = name;
    scene.add(group);
    function add(
      kind: Surface,
      color: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      round = false,
      angle = 0,
    ) {
      transform.position.set(x, y, z);
      transform.scale.set(w, h, d);
      transform.rotation.z = angle;
      parts.add(kind, color, round ? sphere : box, transform);
    }
    function finish() {
      parts.finish(group);
      for (const obj of group.children) {
        const mesh = obj as T.Mesh;
        mesh.geometry.computeBoundingBox();
        const bounds = mesh.geometry.boundingBox!.clone();
        // Include the volume swept down to the ground along the sun's rays.
        const height = Math.max(0, bounds.max.y);
        bounds.min.y = -0.05;
        bounds.min.z -= height * 0.5;
        bounds.max.x += (height * 8) / 14;
        bounds.expandByScalar(0.8);
        landmarks.push({ mesh, bounds });
      }
    }
    return { add, finish };
  }
  const path = landmark("Jalur taman");
  const fork = landmark("Jalur telaga dan sakura");
  const south = landmark("Jalur selatan");
  for (let i = 0; i < 32; i++) {
    (i < 16 ? path : south).add(
      "stone",
      "#efd094",
      0,
      -0.05,
      i * 0.73,
      1.42,
      0.11,
      0.77,
      true,
    );
    if (i > 1)
      for (const s of [-1, 1])
        fork.add(
          "stone",
          "#efd094",
          s * i * 0.74,
          -0.055,
          9,
          0.79,
          0.105,
          1.38,
          true,
        );
  }
  path.finish();
  fork.finish();
  south.finish();

  const east = landmark("Telaga Biru");
  // Concentric banks, water and a walkable boardwalk.
  const circle = new T.CircleGeometry(1, 48);
  const uv = circle.getAttribute("uv");
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 3);
  for (const bank of [true, false]) {
    const surface = material(
      bank ? "stone" : "glass",
      bank ? "#eaca89" : "#32bdd0",
    );
    const disc = new T.Mesh(circle, surface);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(lake.x, bank ? 0 : 0.012, lake.z);
    disc.scale.set(lake.rx + (bank ? 0.54 : 0), lake.rz + (bank ? 0.54 : 0), 1);
    disc.receiveShadow = true;
    scene.add(disc);
  }
  for (let i = 0; i < 19; i++)
    east.add(
      "oak",
      i % 2 ? "#d88a4b" : "#e6a764",
      23,
      0.025,
      0.19 + i * 0.4,
      2.98,
      0.12,
      0.382,
    );
  for (const side of [-1, 1])
    for (const z of [0.1, 3.1, 6.1]) {
      const x = 23 + 1.49 * side;
      east.add("oak", timber, x, 0.25, z, 0.22, 0.82, 0.23);
      east.add("brass", trim, x, 0.72, z, 0.28, 0.16, 0.28);
      blocks.push([x, z, 0.31, 0.35]);
    }
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18,
      x = 23 + Math.cos(a) * 7.92,
      z = 5.98 * Math.sin(a);
    if (Math.abs(x - 23) < 2 && z > 0) continue;
    east.add(
      "stone",
      i % 3 ? "#829897" : "#c8c6b3",
      x,
      0.08,
      z,
      0.48,
      0.19 + rand() * 0.2,
      0.47,
      true,
    );
    if (i % 2 === 0) {
      for (let k = 0; k < 5; k++)
        east.add(
          "leaf",
          "#689438",
          x + k * 0.09,
          0.33,
          z,
          0.075,
          0.48 + rand() * 0.5,
          0.08,
          false,
          (k - 2) * 0.19,
        );
      const lx = 23 + (x - 23) * 0.76,
        lz = z * 0.75;
      east.add("leaf", "#478856", lx, 0.04, lz, 0.46, 0.042, 0.42, true);
      east.add("petal", "#ffb8cd", lx, 0.16, lz, 0.21, 0.16, 0.2, true);
    }
  }
  // Broken lines of reflected light on the water.
  for (let i = 0; i < 64; i++) {
    const x = rand() * 13 - 6.5,
      z = rand() * 9 - 4.5;
    if ((x / 7) ** 2 + (z / 5) ** 2 < 1)
      east.add(
        "glass",
        "#a3edf1",
        23 + x,
        0.018,
        z,
        0.24 + rand() * 0.68,
        0.008,
        0.06,
      );
  }
  east.finish();

  const west = landmark("Kebun Sakura");
  for (const [x, z] of [
    [-28, 1],
    [-18, -0.6],
    [-23, -3],
    [-32, 5],
    [-14, -4],
  ]) {
    blocks.push([x, z, 0.68, 0.68]);
    west.add("bark", timber, x, 1.7, z, 0.66, 3.5, 0.68);
    for (const s of [-1, 1])
      west.add(
        "bark",
        timber,
        x + 0.85 * s,
        2.9,
        z,
        0.36,
        2.8,
        0.41,
        false,
        -s * 0.82,
      );
    for (let i = 0; i < 9; i++) {
      const a = i * 0.785;
      west.add(
        "petal",
        ["#ff8eb4", "#ffbac6", "#ffd5da"][i % 3],
        x + (i === 8 ? 0 : 2 * Math.sin(a)),
        i === 8 ? 5.3 : 4 + rand() * 0.65,
        z + (i === 8 ? 0 : 1.4 * Math.cos(a)),
        1.9,
        1.32,
        1.52,
        true,
      );
    }
  }
  for (let i = 0; i < 8; i++)
    west.add(
      "linen",
      i % 2 ? "#e26259" : "#ffe5af",
      -23,
      0.018,
      3.4 + i * 0.5,
      5,
      0.05,
      0.5,
    );
  west.add("oak", "#b26232", -24.7, 0.34, 4, 1, 0.59, 0.72);
  west.add("linen", "#ffe0b7", -24.7, 0.64, 4, 1.08, 0.12, 0.8);
  blocks.push([-24.7, 4, 0.77, 0.62]);
  for (let i = 0; i < 3; i++)
    west.add(
      "petal",
      i === 1 ? "#ffbd32" : "#df4437",
      -25 + i * 0.31,
      0.83,
      4,
      0.19,
      0.18,
      0.18,
      true,
    );
  west.finish();

  const garden = landmark("Taman Hati");
  // Heart-shaped flower bower and a pair of benches.
  for (const s of [-1, 1]) {
    garden.add("oak", timber, s * 2.9, 1.95, 22, 0.32, 3.92, 0.32);
    blocks.push([s * 2.9, 22, 0.5, 0.5]);
    for (let i = 0; i < 20; i++) {
      const t = (i / 19) * Math.PI;
      const x = s * 3 * Math.sin(t) ** 3;
      const y =
        3.73 +
        0.155 *
          (13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t));
      garden.add("leaf", "#378658", x, y, 22, 0.42, 0.38, 0.37, true);
      garden.add(
        "petal",
        i % 3 ? "#fe6286" : "#fff2c5",
        x,
        y,
        22.27,
        0.32,
        0.29,
        0.26,
        true,
      );
    }
    const bx = s * 5.6;
    blocks.push([bx, 23, 1.84, 0.93]);
    for (const k of [-1, 1])
      garden.add("oak", timber, bx + k, 0.4, 23, 0.23, 0.82, 0.72);
    garden.add("oak", trim, bx, 0.77, 23, 3.1, 0.17, 1);
    garden.add("oak", "#c87745", bx, 1.2, 22.55, 3.1, 1, 0.19);
  }
  garden.finish();

  // A continuous treeline behind the walkable valley, with gaps at each path.
  const trees: { x: number; z: number; h: number }[] = [];
  for (let i = 0; i < 190; i++) {
    const x = rand() * 89 - 44.5,
      z = rand() * 29 - 25,
      h = 2.6 + rand() * 3.6;
    if (
      (Math.abs(x) < 6 && z > -9) ||
      (Math.abs(x) < 10 && z > 2) ||
      (x > 12 && x < 34 && z > -9) ||
      (x < -11 && z > -9)
    )
      continue;
    trees.push({ x, z, h });
    if (z > -7 && Math.abs(x) < 35) blocks.push([x, z, 0.61, 0.61]);
  }
  for (let i = 0; i < 40; i++)
    trees.push({
      x: (i % 2 ? 1 : -1) * (36.5 + rand() * 4),
      z: rand() * 38 - 6,
      h: 3 + rand() * 4,
    });
  const hills = landmark("Bukit");
  for (let i = 0; i < 40; i++)
    hills.add(
      "soil",
      "#609e89",
      i * 2.7 - 54,
      0,
      -33,
      8,
      2 + rand() * 4,
      9,
      true,
    );
  hills.finish();

  const foliage = new T.ConeGeometry(1, 1, 9);
  const trunk = new T.InstancedMesh(
    box,
    material("bark", timber),
    trees.length,
  );
  const crowns = new T.InstancedMesh(
    foliage,
    material("pine", 0xffffff),
    trees.length * 3,
  );
  const greens = ["#14645a", "#22805b", "#45994e"].map((c) => new T.Color(c));
  for (let i = 0; i < trees.length * 3; i++)
    crowns.setColorAt(i, greens[i % 3]);
  const petals = new T.InstancedMesh(sphere, material("petal", 0xffffff), 720);
  const flowers = Array.from({ length: 720 }, () => {
    const x = rand() * 74 - 37,
      z = rand() * 42 - 9;
    return {
      x,
      z,
      color: new T.Color(
        (z > 18
          ? ["#ff4f84", "#fff1da", "#ea5281"]
          : ["white", "#ffba21", "#fa7056"])[Math.floor(rand() * 3)],
      ),
    };
  }).filter(({ x, z }) => !clearing(x, z));
  for (const mesh of [trunk, crowns, petals]) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false; // Culled per instance below.
    scene.add(mesh);
  }
  transform.rotation.set(0, 0, 0);
  const sphereTest = new T.Sphere();
  // Include casters outside the view when their shadows can still reach it.
  return (
    view: T.Frustum,
    shadow: T.Frustum | null,
    px: number,
    pz: number,
  ) => {
    for (const part of landmarks)
      part.mesh.visible = view.intersectsBox(part.bounds);
    let n = 0;
    for (const { x, z, h } of trees) {
      sphereTest.center.set(x, h * 0.53, z);
      sphereTest.radius = h * 0.64;
      if (
        !view.intersectsSphere(sphereTest) &&
        !shadow?.intersectsSphere(sphereTest)
      )
        continue;
      if (z > pz && z < pz + 12 && Math.abs(x - px) < h * 0.32 + 0.45) continue;
      transform.position.set(x, 1, z);
      transform.scale.set(0.58, 2, 0.58);
      transform.updateMatrix();
      trunk.setMatrixAt(n, transform.matrix);
      for (let k = 0; k < 3; k++) {
        const r = h * (0.31 - k * 0.05);
        transform.position.y = h * (0.4 + 0.21 * k);
        transform.scale.set(r, h * 0.59, r);
        transform.updateMatrix();
        crowns.setMatrixAt(n * 3 + k, transform.matrix);
      }
      n++;
    }
    trunk.count = n;
    crowns.count = 3 * n;
    n = 0;
    sphereTest.radius = 0.92;
    transform.scale.set(0.12, 0.105, 0.12);
    for (const { x, z, color } of flowers) {
      sphereTest.center.set(x, 0.28, z);
      if (
        Math.abs(x - px) > 16 ||
        Math.abs(z - pz) > 14 ||
        (!view.intersectsSphere(sphereTest) &&
          !shadow?.intersectsSphere(sphereTest))
      )
        continue;
      transform.position.copy(sphereTest.center);
      transform.updateMatrix();
      petals.setColorAt(n, color);
      petals.setMatrixAt(n++, transform.matrix);
    }
    petals.count = n;
    if (n) petals.instanceColor!.needsUpdate = true;
    for (const m of [petals, trunk, crowns])
      m.instanceMatrix.needsUpdate = true;
  };
}
