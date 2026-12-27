import { meadow } from "./meadow";
import { atmosphere } from "./atmosphere";
import { motion } from "./motion";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { buildWorld } from "./world.ts";
import { reflectionSky } from "./materials.ts";
import { prepareFox } from "./surfaces.ts";
import { doorAction, doorBlocks, inCottage } from "./navigation.ts";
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
  scene.add(sky, sun);
  if (
    renderer.extensions.has("EXT_color_buffer_float") ||
    renderer.extensions.has("EXT_color_buffer_half_float")
  ) {
    scene.environment = reflectionSky();
    scene.environmentIntensity = 0.38;
  }
  const { facade, door, blocks, bulb, light, rand } = buildWorld(scene);
  const grass = meadow(scene, rand),
    weather = atmosphere(renderer, scene),
    draw = motion(renderer, scene, cam);
  const hero = new T.Group();
  scene.add(hero);
  hero.position.z = 5;
  const limbs: T.Object3D[] = [];
  new GLTFLoader().load(
    "./rubi.glb",
    ({ scene: model }) => {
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
    const doorLabel = doorAction(p.x, p.z, opened);
    if (doorLabel) return doorLabel;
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
      light.intensity = lit ? 9 : 0;
      bulb.emissive.setHex(lit ? 0xffad36 : 0);
      const panes = facade.getObjectByName("glass") as T.Mesh<
        T.BufferGeometry,
        T.MeshStandardMaterial
      >;
      panes.material.emissive.setHex(lit ? 0xff972f : 0);
    } else {
      night = !night;
      sky.intensity = night ? 0.36 : 1.65;
      sun.intensity = night ? 0.24 : 2;
      scene.environmentIntensity = night ? 0.065 : 0.38;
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
      !doorBlocks(x, z, opened, door.rotation.y) &&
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
        (o.rotation.x =
          Math.sin(phase) * [0.66, -0.66, -0.58, 0.58][i] * swing),
    );
    inside = inCottage(p.x, p.z, inside);
    facade.visible = door.visible = !inside;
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
}
