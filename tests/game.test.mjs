import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { doorBlocks, doorAction, inCottage } from "../navigation.ts";
import { material, profiles } from "../materials.ts";
import { buildWorld } from "../world.ts";
import { prepareFox } from "../surfaces.ts";
import { meadow } from "../meadow.ts";

test("Rubi can leave the hinge after opening from inside", () => {
  assert.equal(doorAction(-0.93, -1.2, false), "Buka pintu");
  for (const angle of [0, 0.4, 1.3, Math.PI / 2]) {
    for (const dx of [-0.1, 0, 0.1]) {
      assert.equal(doorBlocks(-0.93 + dx, -1.2, true, angle), false);
    }
  }
});

test("The doorway cannot close on Rubi or be crossed while shut", () => {
  assert.equal(doorAction(0, 0.44, true), "");
  assert.equal(doorAction(0, -0.5, true), "Tutup pintu");
  assert.equal(doorBlocks(0, 0, false, Math.PI / 2), true);
  assert.equal(doorBlocks(0, 0, true, 0.7), true);
  assert.equal(doorBlocks(0, 0, true, Math.PI / 2), false);
});

test("Walking beside either wall keeps the exterior visible", () => {
  for (const x of [-4.65, 4.65]) {
    for (const z of [-5, -0.5, 0.2]) {
      assert.equal(inCottage(x, z, false), false);
      assert.equal(inCottage(x, z, true), false);
    }
  }
  assert.equal(inCottage(0, 0.45, false), false);
  assert.equal(inCottage(0, 0.2, false), true);
  assert.equal(inCottage(0, 0.45, true), true);
  assert.equal(inCottage(0, 0.7, true), false);
});

const scene = new T.Scene();
const { world, door, facade, rand } = buildWorld(scene);
meadow(scene, rand);
test("Back window stays on the far wall independently of door and roof", () => {
  const window = world.getObjectByName("glass");
  const bounds = new T.Box3().setFromObject(window);
  assert.ok(bounds.max.z < -6.1 && bounds.min.z > -6.4);
  door.rotation.y = Math.PI / 2;
  door.visible = facade.visible = false;
  scene.updateMatrixWorld();
  assert.ok(new T.Box3().setFromObject(window).equals(bounds));
  assert.equal(window.parent.visible, true);
  assert.equal(door.getObjectByName("glass"), undefined);
  assert.ok(new T.Box3().setFromObject(door).min.x > -1.2);
});

test("The Blender model retains animated joints and surface assignments", async () => {
  const file = await readFile(new URL("../public/rubi.glb", import.meta.url));
  const { scene: fox } = await new GLTFLoader().parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    "",
  );
  const bounds = new T.Box3().setFromObject(fox);
  prepareFox(fox);
  const after = new T.Box3().setFromObject(fox);
  assert.ok(
    after.min.distanceTo(bounds.min) < 1e-5 &&
      after.max.distanceTo(bounds.max) < 1e-5,
  );
  for (const name of ["arm1", "arm-1", "leg1", "leg-1"]) {
    const joint = fox.getObjectByName(name);
    assert.ok(joint.children.length > 0);
    const before = new T.Box3().setFromObject(joint);
    joint.rotation.x = 0.5;
    assert.ok(!new T.Box3().setFromObject(joint).equals(before));
  }
  for (const kind of ["fur", "leather", "lacquer", "linen"])
    assert.ok(fox.getObjectByName(kind));
});

test("Every scenery mesh has UVs and a textured standard material", () => {
  const used = new Set();
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const { material: m, geometry: g } = o;
    assert.ok(
      m.isMeshStandardMaterial &&
        m.map &&
        m.normalMap &&
        m.roughnessMap &&
        m.aoMap,
    );
    assert.equal(g.attributes.uv.count, g.attributes.position.count);
    assert.ok(g.attributes.uv.array.every(Number.isFinite));
    if (m.vertexColors)
      assert.equal(g.attributes.color.count, g.attributes.position.count);
    used.add(m.name);
  });
  for (const name of [
    "oak",
    "slate",
    "plaster",
    "brick",
    "brass",
    "glass",
    "quilt",
    "wool",
    "shade",
    "bark",
    "pine",
    "stone",
    "soil",
    "leaf",
    "petal",
  ])
    assert.ok(used.has(name), name);
});

test("Surface maps share memory, use the right color spaces and vary across texels", () => {
  for (const name of Object.keys(profiles)) {
    const m = material(name);
    assert.equal(m.map, material(name).map);
    assert.equal(m.map.colorSpace, T.SRGBColorSpace);
    assert.equal(m.normalMap.colorSpace, T.NoColorSpace);
    assert.equal(m.roughnessMap.colorSpace, T.NoColorSpace);
    assert.equal(m.aoMap, m.roughnessMap);
    for (const [map, offset] of [
      [m.map, 0],
      [m.normalMap, 0],
      [m.roughnessMap, 1],
      [m.aoMap, 0],
    ]) {
      const bytes = map.image.data;
      assert.ok(
        bytes.some((v, i) => i % 4 === offset && v !== bytes[offset]),
        name,
      );
      assert.ok(map.generateMipmaps);
    }
    if (name === "brass") {
      assert.equal(m.metalnessMap, m.roughnessMap);
      assert.ok(m.metalnessMap.image.data[2] > 220);
    } else assert.equal(m.metalness, 0);
  }
});
