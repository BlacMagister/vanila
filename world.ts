import * as T from "three";
import { material, type Surface } from "./materials.ts";
import { SurfaceBatch } from "./surfaces.ts";

export function buildWorld(scene: T.Scene) {
  const facade = new T.Group(),
    door = new T.Group(),
    world = new T.Group();
  scene.add(world, facade, door);
  const box = new T.BoxGeometry(),
    ball = new T.DodecahedronGeometry(1),
    cone = new T.ConeGeometry(1, 1, 9);
  const fixed = new SurfaceBatch(),
    front = new SurfaceBatch(),
    hinge = new SurfaceBatch();
  const transform = new T.Object3D();
  function shape(
    batch: SurfaceBatch,
    kind: Surface,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    g: T.BufferGeometry = box,
    rz = 0,
  ) {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.z = rz;
    batch.add(kind, c, g, transform);
  }
  const wood = "#854530",
    trim = "#ffdda1",
    cream = "#ffefbf",
    roof = "#167376",
    dark = "#24404a";

  const blocks: number[][] = [];
  function solid(
    batch: SurfaceBatch,
    kind: Surface,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    blocks.push([x, z, w / 2 + 0.32, d / 2 + 0.32]);
    shape(batch, kind, c, x, y, z, w, h, d);
  }
  for (let i = 0; i < 15; i++)
    shape(
      fixed,
      "oak",
      i % 2 ? "#cd8955" : "#dc995e",
      0,
      0.005,
      -0.22 - i * 0.43,
      8,
      0.05,
      0.418,
    );
  solid(fixed, "plaster", cream, 0, 1.6, -6.5, 8, 3.2, 0.2);
  for (let s of [-1, 1]) {
    solid(fixed, "plaster", cream, s * 3.95, 1.6, -3.25, 0.2, 3.2, 6.5);
    for (let z of [-6.36, -3.25, -0.16])
      shape(fixed, "oak", wood, s * 3.8, 1.6, z, 0.23, 3.25, 0.24);
  }
  shape(fixed, "linen", "#ca5236", 0, 0.05, -3, 3.7, 0.04, 2.6);
  shape(fixed, "linen", "#ffbb65", 0, 0.08, -3, 3.4, 0.02, 2.31);
  shape(fixed, "wool", "#de6439", 0, 0.1, -3, 3.19, 0.03, 2.1);
  solid(fixed, "oak", wood, -2.55, 0.26, -4.45, 1.95, 0.52, 3.25);
  shape(fixed, "linen", cream, -2.55, 0.59, -4.45, 1.92, 0.28, 3.2);
  shape(fixed, "quilt", "#309e99", -2.55, 0.77, -3.94, 1.97, 0.21, 2.25);
  shape(fixed, "linen", "white", -2.55, 0.83, -5.58, 1.44, 0.24, 0.66);
  solid(fixed, "oak", wood, 2.7, 0.49, -5.54, 2, 0.98, 1.1);
  shape(fixed, "oak", trim, 2.7, 1, -5.54, 2.12, 0.13, 1.17);
  shape(fixed, "brass", dark, 2.7, 1.36, -5.54, 0.12, 0.74, 0.12);
  const bulb = material("shade", "#ffbd40");
  const lamp = new T.Mesh(new T.CylinderGeometry(0.52, 1, 1, 10), bulb);
  lamp.position.set(2.7, 1.91, -5.54);
  lamp.scale.set(0.57, 0.86, 0.57);
  lamp.receiveShadow = true;
  scene.add(lamp);
  const light = new T.PointLight(0xffad45, 0, 8);
  light.position.set(2.7, 1.8, -5);
  scene.add(light);
  door.position.set(-0.93, 0, 0.09);
  shape(hinge, "oak", "#ad5129", 0.93, 1.29, 0, 1.86, 2.58, 0.14);
  for (let j = 0; j < 6; j++)
    shape(
      hinge,
      "oak",
      "#cf6b32",
      0.16 + j * 0.31,
      1.29,
      0.08,
      0.287,
      2.48,
      0.05,
    );
  shape(hinge, "brass", "#ffe05b", 1.58, 1.15, 0.19, 0.12, 0.12, 0.12, ball);
  shape(fixed, "oak", wood, 0, 1.92, -6.33, 3.18, 1.94, 0.16);
  shape(fixed, "glass", "#76c8dc", 0, 1.92, -6.22, 2.94, 1.74, 0.08);
  shape(fixed, "oak", trim, 0, 1.92, -6.13, 0.1, 1.8, 0.09);
  shape(fixed, "oak", trim, 0, 1.92, -6.13, 3, 0.1, 0.09);
  shape(fixed, "oak", wood, 0, 0.92, -6.18, 3.45, 0.15, 0.44);
  for (const s of [-1, 1])
    shape(fixed, "oak", "#cc6041", 1.48 * s, 1.89, -6.06, 0.43, 2.12, 0.18);
  shape(front, "plaster", cream, 0, 2.98, 0, 8, 0.76, 0.21);
  for (let s of [-1, 1]) {
    solid(front, "plaster", cream, s * 2.5, 1.39, 0, 3, 2.78, 0.21);
    for (let x of [1, 3.9])
      shape(front, "oak", wood, s * x, 1.62, 0.14, 0.18, 3.24, 0.23);
    let x = s * 2.42;
    shape(front, "oak", wood, x, 1.75, 0.15, 1.7, 1.65, 0.17);
    shape(front, "glass", "#ffbb41", x, 1.75, 0.25, 1.47, 1.42, 0.06);
    shape(front, "oak", trim, x, 1.75, 0.31, 0.074, 1.5, 0.08);
    shape(front, "oak", trim, x, 1.75, 0.31, 1.5, 0.074, 0.08);
    shape(front, "oak", wood, x, 1, 0.38, 1.94, 0.25, 0.5);
    for (let j = -3; j <= 3; j++) {
      shape(
        front,
        "leaf",
        "#4c913b",
        x + j * 0.23,
        1.21,
        0.42,
        0.22,
        0.21,
        0.2,
        ball,
      );
      shape(
        front,
        "petal",
        j % 2 ? "#ff5960" : "#fff4be",
        x + j * 0.23,
        1.37,
        0.51,
        0.113,
        0.12,
        0.11,
        ball,
      );
    }
    for (let j = 0; j < 14; j++)
      shape(
        front,
        "slate",
        j % 2 ? roof : "#218687",
        2.18 * s,
        4.38,
        0.58 - j * 0.59,
        5.26,
        0.29,
        0.64,
        box,
        -s * 0.542,
      );
    shape(
      front,
      "oak",
      wood,
      2.18 * s,
      4.33,
      0.94,
      5.36,
      0.36,
      0.24,
      box,
      -s * 0.542,
    );
    shape(
      front,
      "oak",
      trim,
      2.18 * s,
      4.39,
      1.08,
      5.42,
      0.13,
      0.09,
      box,
      -s * 0.542,
    );
  }
  for (let j = 0; j < 16; j++)
    shape(
      front,
      "oak",
      j % 2 ? "#e8984c" : "#eea557",
      0,
      3.34 + j * 0.15,
      0,
      8 - j * 0.49,
      0.159,
      0.21,
    );
  shape(front, "oak", wood, 0, 3.16, 0.18, 8.66, 0.28, 0.24);
  shape(front, "oak", wood, 0, 2.66, 0.22, 2.38, 0.22, 0.36);
  for (let j = 0; j < 2; j++)
    shape(
      front,
      j ? "glass" : "oak",
      j ? "#ffbc49" : wood,
      0,
      4.18,
      0.18 + j * 0.09,
      j ? 0.47 : 0.6,
      j ? 0.47 : 0.6,
      0.1,
      ball,
    );
  shape(front, "brick", "#ac5536", 2.78, 4.73, -3, 0.91, 2.42, 0.92);
  shape(front, "brick", wood, 2.78, 5.96, -3, 1.1, 0.25, 1.14);
  let seed = 923;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < 19; j++)
    shape(
      fixed,
      "stone",
      "#efd094",
      Math.sin(j * 0.55) * 0.37,
      -0.05,
      j * 0.73,
      1.42,
      0.11,
      0.77,
      ball,
    );
  for (let j = 0; j < 100; j++) {
    let x = rand() * 52 - 26,
      z = rand() * 32 - 24,
      h = 2.6 + rand() * 3.6;
    if ((Math.abs(x) < 6 && z > -9) || (z > 2 && Math.abs(x) < 10)) continue;
    solid(fixed, "bark", wood, x, 1, z, 0.58, 2, 0.58);
    for (let k = 0; k < 3; k++)
      shape(
        fixed,
        "pine",
        ["#14645a", "#22805b", "#45994e"][k],
        x,
        h * (0.4 + 0.21 * k),
        z,
        h * (0.31 - k * 0.05),
        h * 0.59,
        h * (0.31 - k * 0.05),
        cone,
      );
  }
  for (let j = 0; j < 32; j++)
    shape(
      fixed,
      "soil",
      "#609e89",
      rand() * 80 - 40,
      0,
      -33,
      8,
      2 + rand() * 4,
      9,
      ball,
    );
  for (let j = 0; j < 470; j++) {
    let x = rand() * 24 - 12,
      z = rand() * 18 - 6;
    if (Math.abs(x) < 1.94 || (z < 0.8 && Math.abs(x) < 4.4)) continue;
    if (j % 4 === 0)
      shape(
        fixed,
        "petal",
        ["white", "#ffba21", "#fa7056"][j % 3],
        x,
        0.28,
        z,
        0.12,
        0.105,
        0.12,
        ball,
      );
  }
  fixed.finish(world);
  front.finish(facade);
  hinge.finish(door);
  return { world, facade, door, bulb, light, blocks, rand };
}
