import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { buildWorld } from "../world.ts";
import { meadow } from "../meadow.ts";
import { collisionGrid } from "../navigation.ts";
import { inBounds, zone } from "../valley.ts";
import { validPose, nearby, canClose } from "../protocol.ts";

const scene = new T.Scene();
const { blocks, rand, scenery } = buildWorld(scene);
const free = collisionGrid(blocks);
const grass = meadow(scene, rand);

test("Paths from the cottage reach all three landmarks", () => {
  for (let i = 0; i <= 230; i++) {
    const d = i / 10;
    assert.ok(free(d, 9) && free(-d, 9) && free(0, d), "blocked at " + d);
  }
  for (let z = 0.3; z < 9; z += 0.1) assert.ok(free(23, z));
  assert.equal(zone(-23, 5), "Kebun Sakura");
  assert.equal(zone(23, 0), "Telaga Biru");
  assert.equal(zone(0, 22), "Taman Hati");
});
test("Lake, furniture, tree trunks and boundaries stay solid", () => {
  assert.ok(!free(20, 2) && !free(23, -1) && !free(-24.7, 4));
  assert.ok(!free(-28, 1) && !free(-2.5, -4) && !free(3.9, -2));
  assert.ok(inBounds(33.9, 30.9) && inBounds(-33.9, -6));
  for (const [x, z] of [
    [-34, 2],
    [34, 2],
    [0, 31],
    [0, -6.1],
  ])
    assert.ok(!free(x, z));
});
test("Frustum updates never exceed instance capacity and keep nearby plants", () => {
  for (const [x, z] of [
    [0, 5],
    [23, 3],
    [-23, 4],
    [0, 26],
    [33, 30],
  ]) {
    for (const aspect of [0.46, 1.8, 4]) {
      const cam = new T.PerspectiveCamera(46, aspect, 0.1, 90);
      cam.position.set(x, 3.15, z + 10);
      cam.lookAt(x, 1.96, z - 0.8);
      cam.updateMatrixWorld();
      const view = new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(
          cam.projectionMatrix,
          cam.matrixWorldInverse,
        ),
      );
      grass(view, x, z, false);
      scenery(view, null, x, z);
      let instances = 0;
      scene.traverse((o) => {
        if (!o.isInstancedMesh) return;
        assert.ok(o.count >= 0 && o.count <= o.instanceMatrix.count);
        instances += o.count;
      });
      assert.ok(instances > 0);
    }
  }
});
test("Both clients and server enforce the same interaction zones", () => {
  const home = { opened: true, lit: false, night: false };
  assert.equal(nearby({ x: 2, z: -4 }, home), "lit");
  assert.equal(nearby({ x: -1.1, z: -3 }, home), "night");
  assert.equal(nearby({ x: 0, z: 0.2 }, home), null);
  assert.ok(!canClose({ x: 0, z: 0.1 }));
  assert.equal(nearby({ x: 0, z: 1 }, home), "opened");
  for (const pose of [
    { x: 0, z: 35, yaw: 0 },
    { x: 0, z: 5, yaw: NaN },
    { x: 20, z: 2, yaw: 0 },
    { x: 5, z: 1, yaw: 10 },
  ])
    assert.ok(!validPose(pose));
  assert.ok(validPose({ x: 23, z: 2, yaw: -Math.PI }));
});
