import { meadow } from "./meadow";
import { atmosphere } from "./atmosphere";
import { motion } from "./motion";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const el = (id: string) => document.getElementById(id)!;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(46, 1, 0.1, 90),
  renderer = new T.WebGLRenderer({ antialias: true });
document.body.append(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
scene.background = new T.Color(0xabe3fa);
scene.fog = new T.FogExp2(0xc1ecff, 0.021);
const sky = new T.HemisphereLight(0xfff6ec, 0xffdcbe, 1.65),
  sun = new T.DirectionalLight(0xffedd3, 2);
sun.position.set(-8, 14, 7);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -13,
  right: 13,
  top: 13,
  bottom: -13,
});
sun.shadow.normalBias = 0.023;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sky, sun);
const facade = new T.Group(),
  door = new T.Group(),
  world = new T.Group();
scene.add(world, facade, door);
const box = new T.BoxGeometry(),
  ball = new T.DodecahedronGeometry(1),
  cone = new T.ConeGeometry(1, 1, 9);
let parent = world;
function shape(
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
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: c }));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.rotation.z = rz;
  parent.add(m);
  return m;
}
const wood = "#854530",
  trim = "#ffdda1",
  cream = "#ffefbf",
  roof = "#167376",
  dark = "#24404a";

const blocks: number[][] = [];
function solid(
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  blocks.push([x, z, w / 2 + 0.32, d / 2 + 0.32]);
  return shape(c, x, y, z, w, h, d);
}
for (let i = 0; i < 15; i++)
  shape(
    i % 2 ? "#cd8955" : "#dc995e",
    0,
    0.005,
    -0.22 - i * 0.43,
    8,
    0.05,
    0.418,
  );
solid(cream, 0, 1.6, -6.5, 8, 3.2, 0.2);
for (let s of [-1, 1]) {
  solid(cream, s * 3.95, 1.6, -3.25, 0.2, 3.2, 6.5);
  for (let z of [-6.36, -3.25, -0.16])
    shape(wood, s * 3.8, 1.6, z, 0.23, 3.25, 0.24);
}
shape("#ca5236", 0, 0.05, -3, 3.7, 0.04, 2.6);
shape("#ffbb65", 0, 0.08, -3, 3.4, 0.02, 2.31);
shape("#de6439", 0, 0.1, -3, 3.19, 0.03, 2.1);
solid(wood, -2.55, 0.26, -4.45, 1.95, 0.52, 3.25);
shape(cream, -2.55, 0.59, -4.45, 1.92, 0.28, 3.2);
shape("#309e99", -2.55, 0.77, -3.94, 1.97, 0.21, 2.25);
shape("white", -2.55, 0.83, -5.58, 1.44, 0.24, 0.66);
solid(wood, 2.7, 0.49, -5.54, 2, 0.98, 1.1);
shape(trim, 2.7, 1, -5.54, 2.12, 0.13, 1.17);
shape(dark, 2.7, 1.36, -5.54, 0.12, 0.74, 0.12);
const bulb = shape(
  "#ffbd40",
  2.7,
  1.91,
  -5.54,
  0.57,
  0.86,
  0.57,
  new T.CylinderGeometry(0.52, 1, 1, 10),
);
scene.add(bulb);
const light = new T.PointLight(0xffad45, 0, 8);
light.position.set(2.7, 1.8, -5);
scene.add(light);
door.position.set(-0.93, 0, 0.09);
parent = door;
shape("#ad5129", 0.93, 1.29, 0, 1.86, 2.58, 0.14);
for (let j = 0; j < 6; j++)
  shape("#cf6b32", 0.16 + j * 0.31, 1.29, 0.08, 0.287, 2.48, 0.05);
shape("#ffe05b", 1.58, 1.15, 0.19, 0.12, 0.12, 0.12, ball);
shape(wood, 0, 1.92, -6.33, 3.18, 1.94, 0.16);
shape("#76c8dc", 0, 1.92, -6.22, 2.94, 1.74, 0.08);
shape(trim, 0, 1.92, -6.13, 0.1, 1.8, 0.09);
shape(trim, 0, 1.92, -6.13, 3, 0.1, 0.09);
shape(wood, 0, 0.92, -6.18, 3.45, 0.15, 0.44);
for (const s of [-1, 1])
  shape("#cc6041", 1.48 * s, 1.89, -6.06, 0.43, 2.12, 0.18);
parent = facade;
shape(cream, 0, 2.98, 0, 8, 0.76, 0.21);
for (let s of [-1, 1]) {
  solid(cream, s * 2.5, 1.39, 0, 3, 2.78, 0.21);
  for (let x of [1, 3.9]) shape(wood, s * x, 1.62, 0.14, 0.18, 3.24, 0.23);
  let x = s * 2.42;
  shape(wood, x, 1.75, 0.15, 1.7, 1.65, 0.17);
  shape("#ffbb41", x, 1.75, 0.25, 1.47, 1.42, 0.06);
  shape(trim, x, 1.75, 0.31, 0.074, 1.5, 0.08);
  shape(trim, x, 1.75, 0.31, 1.5, 0.074, 0.08);
  shape(wood, x, 1, 0.38, 1.94, 0.25, 0.5);
  for (let j = -3; j <= 3; j++) {
    shape("#4c913b", x + j * 0.23, 1.21, 0.42, 0.22, 0.21, 0.2, ball);
    shape(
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
  shape(wood, 2.18 * s, 4.33, 0.94, 5.36, 0.36, 0.24, box, -s * 0.542);
  shape(trim, 2.18 * s, 4.39, 1.08, 5.42, 0.13, 0.09, box, -s * 0.542);
}
for (let j = 0; j < 16; j++)
  shape(
    j % 2 ? "#e8984c" : "#eea557",
    0,
    3.34 + j * 0.15,
    0,
    8 - j * 0.49,
    0.159,
    0.21,
  );
shape(wood, 0, 3.16, 0.18, 8.66, 0.28, 0.24);
shape(wood, 0, 2.66, 0.22, 2.38, 0.22, 0.36);
for (let j = 0; j < 2; j++)
  shape(
    j ? "#ffbc49" : wood,
    0,
    4.18,
    0.18 + j * 0.09,
    j ? 0.47 : 0.6,
    j ? 0.47 : 0.6,
    0.1,
    ball,
  );
shape("#ac5536", 2.78, 4.73, -3, 0.91, 2.42, 0.92);
shape(wood, 2.78, 5.96, -3, 1.1, 0.25, 1.14);
parent = world;
let seed = 923;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let j = 0; j < 19; j++)
  shape(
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
  solid(wood, x, 1, z, 0.58, 2, 0.58);
  for (let k = 0; k < 3; k++)
    shape(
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
  shape("#609e89", rand() * 80 - 40, 0, -33, 8, 2 + rand() * 4, 9, ball);
for (let j = 0; j < 470; j++) {
  let x = rand() * 24 - 12,
    z = rand() * 18 - 6;
  if (Math.abs(x) < 1.94 || (z < 0.8 && Math.abs(x) < 4.4)) continue;
  if (j % 4 === 0)
    shape(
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
const grass = meadow(scene, rand),
  weather = atmosphere(renderer, scene),
  draw = motion(renderer, scene, cam);
// Batch static surfaces by visibility group
for (const group of [world, facade, door]) {
  const list = group.children.map((obj) => {
    const m = obj as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
    m.updateMatrix();
    const g = (
      m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    ).applyMatrix4(m.matrix);
    const a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) m.material.color.toArray(a, i);
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    return g;
  });
  group.clear();
  const mesh = new T.Mesh(
    mergeGeometries(list),
    new T.MeshStandardMaterial({ vertexColors: true }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
}
const hero = new T.Group();
scene.add(hero);
hero.position.z = 5;
const limbs: T.Object3D[] = [];
new GLTFLoader().load(
  "./rubi.glb",
  ({ scene: model }) => {
    model.traverse((o) => (o.castShadow = true));
    hero.add(model);
    for (const n of ["leg1", "leg-1", "arm1", "arm-1"])
      limbs.push(model.getObjectByName(n)!);
  },
  undefined,
  () => (el("place").textContent = "Gagal memuat Rubi"),
);
const pad = el("pad"),
  knob = pad.querySelector("i")!,
  use = el("use") as HTMLButtonElement;
let pointer = -1,
  dx = 0,
  dz = 0,
  low = false,
  opened = false,
  night = false,
  lit = false;
const keys = new Set<string>();
function drag(e: PointerEvent) {
  if (e.pointerId !== pointer) return;
  const b = pad.getBoundingClientRect(),
    x = e.clientX - b.left - b.width / 2,
    z = e.clientY - b.top - b.height / 2;
  const r = Math.max(b.width * 0.29, Math.hypot(x, z));
  dx = x / r;
  dz = z / r;
  knob.style.transform = "translate(" + dx * 69 + "%," + dz * 69 + "%)";
}
pad.onpointerdown = (e) => {
  if (pointer < 0) {
    pointer = e.pointerId;
    pad.setPointerCapture(pointer);
    drag(e);
  }
};
pad.onpointermove = drag;
function reset() {
  pointer = -1;
  dx = dz = 0;
  knob.style.transform = "";
  keys.clear();
}
pad.onlostpointercapture = reset;
window.onblur = reset;
window.onkeydown = (e) => {
  keys.add(e.code);
  if (e.code === "KeyE" && !e.repeat) use.click();
};
window.onkeyup = (e) => keys.delete(e.code);
function resize() {
  reset();
  cam.aspect = innerWidth / innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 1.6));
  renderer.setSize(innerWidth, innerHeight);
  cam.updateProjectionMatrix();
}
window.onresize = resize;
resize();
el("quality").onclick = () => {
  low = !low;
  grass.count = low ? 650 : 2400;
  renderer.shadowMap.enabled = !low;
  el("quality").textContent = low ? "Grafis · Ringan" : "Grafis · Sedang";
  scene.traverse((o) => {
    if (o instanceof T.Mesh) o.material.needsUpdate = true;
  });
  resize();
};
const p = hero.position;
function action() {
  if (Math.abs(p.x) < 1.48 && Math.abs(p.z) < 1.94)
    return opened ? (Math.abs(p.z) < 0.49 ? "" : "Tutup pintu") : "Buka pintu";
  if (inside && p.z < -2 && p.x < -1) return night ? "Bangun pagi" : "Tidur";
  if (inside && p.z < -3.58 && p.x > 1.19)
    return lit ? "Matikan lampu" : "Nyalakan lampu";
  return "";
}
use.onclick = () => {
  const a = action();
  if (!a) return;
  if (a.includes("pintu")) opened = !opened;
  else if (a.includes("lampu")) {
    lit = !lit;
    light.intensity = lit ? 16 : 0;
    bulb.material.emissive.setHex(lit ? 0xffad36 : 0);
  } else {
    night = !night;
    sky.intensity = night ? 0.36 : 1.65;
    sun.intensity = night ? 0.24 : 2;
    scene.background = new T.Color(night ? 0x172548 : 0xabe3fa);
    scene.fog!.color.setHex(night ? 0x27345c : 0xc1ecff);
    el("sun").textContent = night ? "☾" : "☀";
  }
};
function free(x: number, z: number) {
  return (
    Math.abs(x) < 8.7 &&
    z < 10 &&
    z > -6.1 &&
    !(Math.abs(z) < 0.45 && Math.abs(x) < 1.1 && door.rotation.y < 1.5) &&
    !(opened && Math.abs(x + 0.93) < 0.34 && z < 0.3 && z > -2.05) &&
    !blocks.some(
      ([cx, cz, w, d]) => Math.abs(x - cx) < w && Math.abs(z - cz) < d,
    )
  );
}
let phase = 0,
  swing = 0,
  last = performance.now(),
  inside = false;
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  door.rotation.y = T.MathUtils.damp(
    door.rotation.y,
    opened ? Math.PI / 2 : 0,
    10,
    dt,
  );
  const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  let x = dx + key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft"),
    z = dz + key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp");
  const scale = (dt * 3.45) / Math.max(1, Math.hypot(x, z));
  x *= scale;
  z *= scale;
  if (!free(p.x + x, p.z)) x = 0;
  if (!free(p.x + x, p.z + z)) z = 0;
  p.x += x;
  p.z += z;
  const step = Math.hypot(x, z);
  if (step) {
    const delta = Math.atan2(x, z) - hero.rotation.y;
    hero.rotation.y +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-19 * dt));
    phase += step * 4.4;
  }
  swing = T.MathUtils.damp(swing, step ? 1 : 0, 18, dt);
  hero.position.y = 0.045 + Math.abs(Math.sin(phase)) * 0.069 * swing;
  limbs.forEach(
    (o, i) =>
      (o.rotation.x = Math.sin(phase) * [0.66, -0.66, -0.58, 0.58][i] * swing),
  );
  inside = p.z < (inside ? 0.68 : 0.29) && Math.abs(p.x) < 4.32;
  facade.visible = door.visible =
    !inside && !(p.z < 0.28 && Math.abs(p.x) < 4.95);
  const label = action();
  if (use.textContent !== label) {
    use.textContent = label;
    use.disabled = !label;
  }
  const portrait = cam.aspect < 1;
  const dist = inside ? (portrait ? 9 : 6.6) : portrait ? 11.6 : 9.7;
  cam.position.set(p.x, inside ? (portrait ? 10 : 7.9) : 3.15, p.z + dist);
  cam.lookAt(p.x, inside ? 0.35 : 1.96, p.z - 0.8);
  weather(cam, now / 1000, night, low, inside);
  draw(step > 0, inside, low);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
