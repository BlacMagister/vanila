import { meadow } from "./meadow";
import { atmosphere } from "./atmosphere";
import { motion } from "./motion";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { buildWorld } from "./world.ts";
import { reflectionSky } from "./materials.ts";
import { prepareFox } from "./surfaces.ts";
import { multiplayer } from "./duo.ts";
import { canClose, nearby, type Home } from "./protocol.ts";
import { zone, onPier } from "./valley.ts";
import { collisionGrid, doorBlocks, inCottage } from "./navigation.ts";
const el = (id: string) => document.getElementById(id)!;
function createRenderer() {
  const canvas = document.createElement("canvas");
  try {
    const context = canvas.getContext("webgl2", { antialias: true });
    if (context)
      return new T.WebGLRenderer({ canvas, context, antialias: true });
  } catch (error) {
    console.error(error);
  }
  document.querySelector("main")!.hidden = true;
  el("unsupported").hidden = false;
  el("retry").onclick = () => location.reload();
  return null;
}

const renderer = createRenderer();
if (renderer) start(renderer);

function start(renderer: T.WebGLRenderer) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(46, 1, 0.1, 90);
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
  scene.add(sky, sun, sun.target);
  if (
    renderer.extensions.has("EXT_color_buffer_float") ||
    renderer.extensions.has("EXT_color_buffer_half_float")
  ) {
    scene.environment = reflectionSky();
    scene.environmentIntensity = 0.38;
  }
  const { facade, door, blocks, bulb, light, rand, scenery, furniture } =
    buildWorld(scene);
  const unblocked = collisionGrid(blocks);
  let dirty = true,
    refresh = true,
    lastX = Infinity,
    lastZ = Infinity,
    lastZone = "";
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    dirty = refresh = true;
  });
  const frustum = new T.Frustum(),
    clip = new T.Matrix4();
  const grass = meadow(scene, rand),
    { weather, particles } = atmosphere(renderer, scene),
    draw = motion(renderer, scene, cam);
  const hero = new T.Group();
  scene.add(hero);
  hero.position.z = 5;
  const limbs: T.Object3D[] = [];
  new GLTFLoader().load(
    "./rubi.glb",
    ({ scene: model }) => {
      dirty = true;
      prepareFox(model);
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
  for (const id of ["location", "duo"]) el(id).addEventListener("click", reset);
  window.onkeydown = (e) => {
    if (document.querySelector("dialog[open]")) return;
    keys.add(e.code);
    if (e.code === "KeyE" && !e.repeat) use.click();
  };
  window.onkeyup = (e) => keys.delete(e.code);
  function resize() {
    dirty = refresh = true;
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

    renderer.shadowMap.enabled = !low;
    el("quality").textContent = low ? "Grafis · Ringan" : "Grafis · Sedang";
    scene.traverse((o) => {
      if (o instanceof T.Mesh) o.material.needsUpdate = true;
    });
    resize();
  };
  const p = hero.position;
  let home: Home = { opened, lit, night };
  const duo = multiplayer(scene, hero, applyHome, () => {
    dirty = true;
  });
  function applyHome(next: Home) {
    dirty = true;
    home = next;
    ({ opened, lit, night } = home);
    // A peer can close the door in the time between two position packets.
    if (!opened && !canClose(p)) p.z = p.z < 0 ? -0.52 : 0.52;
    light.intensity = lit ? 9 : 0;
    bulb.emissive.setHex(lit ? 0xffad36 : 0);
    const panes = facade.getObjectByName("glass") as T.Mesh<
      T.BufferGeometry,
      T.MeshStandardMaterial
    >;
    panes.material.emissive.setHex(lit ? 0xff972f : 0);
    sky.intensity = night ? 0.36 : 1.65;
    sun.intensity = night ? 0.24 : 2;
    scene.environmentIntensity = night ? 0.065 : 0.38;
    scene.fog!.color.setHex(night ? 0x27345c : 0xc1ecff);
    el("sun").textContent = night ? "☾" : "☀";
  }
  function action() {
    const act = nearby(p, home, inside);
    const partner = duo.partner();
    if (act === "opened" && opened && partner && !canClose(partner))
      return null;
    return act;
  }
  use.onclick = () => {
    const key = action();
    if (key && !duo.act(key, !home[key]))
      applyHome({ ...home, [key]: !home[key] });
  };
  function free(x: number, z: number) {
    return !doorBlocks(x, z, opened, door.rotation.y) && unblocked(x, z);
  }
  let phase = 0,
    swing = 0,
    last = performance.now(),
    inside = false;
  const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  const strides = [0.66, -0.66, -0.58, 0.58];
  const labels = {
    opened: ["Buka pintu", "Tutup pintu"],
    night: ["Tidur", "Bangun pagi"],
    lit: ["Nyalakan lampu", "Matikan lampu"],
  };
  function frame(now: number) {
    const dt = T.MathUtils.clamp((now - last) / 1000, 0, 0.05);
    last = now;
    const oldAngle = door.rotation.y;
    door.rotation.y = T.MathUtils.damp(
      door.rotation.y,
      opened ? Math.PI / 2 : 0,
      10,
      dt,
    );
    const limit = opened ? Math.PI / 2 : 0;
    if (Math.abs(door.rotation.y - limit) < 0.0001) door.rotation.y = limit;
    if (oldAngle !== door.rotation.y) dirty = true;
    let x = dx + key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft"),
      z = dz + key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp");
    const scale = (dt * 3.45) / Math.max(1, Math.hypot(x, z));
    x *= scale;
    z *= scale;
    if (x && !free(p.x + x, p.z)) x = 0;
    if (z && !free(p.x + x, p.z + z)) z = 0;
    p.x += x;
    p.z += z;
    const step = Math.hypot(x, z);
    if (step) {
      const delta = Math.atan2(x, z) - hero.rotation.y;
      hero.rotation.y +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-19 * dt));
      phase += step * 4.4;
    }
    if (step || swing) dirty = true;
    swing = T.MathUtils.damp(swing, step ? 1 : 0, 18, dt);
    if (swing < 0.0001) swing = 0;
    hero.position.y =
      (onPier(p.x, p.z) ? 0.087 : 0.045) +
      Math.abs(Math.sin(phase)) * 0.069 * swing;
    limbs.forEach(
      (o, i) => (o.rotation.x = Math.sin(phase) * strides[i] * swing),
    );
    duo.tick(now, dt);
    const wasInside = inside;
    inside = inCottage(p.x, p.z, inside);
    if (inside !== wasInside) refresh = dirty = true;
    const place = zone(p.x, p.z);
    if (place !== lastZone) el("place").textContent = lastZone = place;
    facade.visible = door.visible = !inside;
    furniture.visible = inside || opened || door.rotation.y > 0;
    const a = action();
    const label = a ? labels[a][Number(home[a])] : "";
    if (use.textContent !== label) {
      use.textContent = label;
      use.disabled = !label;
    }
    // Sleeping indoors has no animated sky or dust. Keep polling for inputs
    // and remote updates but avoid the redundant camera and GPU work.
    if (inside && !dirty) {
      requestAnimationFrame(frame);
      return;
    }
    const portrait = cam.aspect < 1;
    const dist = inside ? (portrait ? 9 : 6.6) : portrait ? 11.6 : 9.7;
    cam.position.set(p.x, inside ? (portrait ? 10 : 7.9) : 3.15, p.z + dist);
    cam.lookAt(p.x, inside ? 0.35 : 1.96, p.z - 0.8);
    if (refresh || Math.abs(lastX - p.x) > 0.4 || Math.abs(lastZ - p.z) > 0.4) {
      lastX = p.x;
      lastZ = p.z;
      const sx = Math.round(p.x / 4) * 4,
        sz = Math.round(p.z / 4) * 4;
      sun.position.set(sx - 8, 14, sz + 7);
      sun.target.position.set(sx, 0, sz);
      sun.target.updateMatrixWorld();
      sun.updateMatrixWorld();
      sun.shadow.updateMatrices(sun);
      cam.updateMatrixWorld();
      frustum.setFromProjectionMatrix(
        clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      );
      grass(frustum, p.x, p.z, low);
      scenery(frustum, low ? null : sun.shadow.getFrustum(), p.x, p.z);
      refresh = false;
      dirty = true;
    }
    const background = weather(cam, now / 1000, night, low, inside, p.x, p.z);
    const depth = draw(step > 0, inside, low, dirty, background);
    if (!inside && !low) particles(cam, depth);
    dirty = false;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
