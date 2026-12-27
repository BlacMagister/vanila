import * as T from "three";

// Periodic, multi-scale value noise for seamless ground and cloud textures.
export function noise(size: number, volume = false) {
  let seed = 781;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const field = new Float32Array(size * size * (volume ? size : 1));
  for (let n = 4, amp = 0.55; n <= size; n *= 2, amp *= 0.54) {
    const lattice = Float32Array.from(
      { length: n * n * (volume ? n : 1) },
      random,
    );
    const sample = (x: number, y: number, z: number) =>
      lattice[(x % n) + n * ((y % n) + n * (volume ? z % n : 0))];
    const smooth = (x: number) => x * x * (3 - 2 * x);
    const mix = T.MathUtils.lerp;
    for (let i = 0; i < field.length; i++) {
      const x = ((i % size) * n) / size,
        y = ((Math.floor(i / size) % size) * n) / size,
        z = (Math.floor(i / (size * size)) * n) / size;
      const a = Math.floor(x),
        b = Math.floor(y),
        c = Math.floor(z),
        u = smooth(x - a),
        v = smooth(y - b);
      const slice = (k: number) =>
        mix(
          mix(sample(a, b, k), sample(a + 1, b, k), u),
          mix(sample(a, b + 1, k), sample(a + 1, b + 1, k), u),
          v,
        );
      field[i] += amp * mix(slice(c), slice(c + 1), smooth(z - c));
    }
  }
  return field;
}

export function meadow(scene: T.Scene, rand: () => number) {
  const n = 128,
    field = noise(n);
  const map = (pixel: (i: number, h: number) => number[], color = false) => {
    const bytes = new Uint8ClampedArray(n * n * 4);
    field.forEach((h, i) => bytes.set([...pixel(i, h), 255], 4 * i));
    const t = new T.DataTexture(new Uint8Array(bytes.buffer), n, n);
    if (color) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(14, 14);
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  const ground = new T.Mesh(
    new T.PlaneGeometry(100, 100),
    new T.MeshStandardMaterial({
      map: map((_, h) => [86 + h * 99, 151 + h * 66, 56 + h * 43], true),
      roughnessMap: map((_, h) => [0, 165 + h * 90, 0]),
      normalMap: map((i, h) => [
        128 + 350 * (h - field[i % 128 === 127 ? i - 127 : i + 1]),
        128 + 350 * (h - field[(i + n) % field.length]),
        255,
      ]),
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);
  // Build a tuft of folded blades once and instance it over the meadow.
  const verts: number[] = [];
  for (let j = 0; j < 8; j++) {
    const a = j * 2.4,
      x = Math.cos(a) * 0.12,
      z = Math.sin(a) * 0.12,
      h = 0.14 + rand() * 0.23;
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
  tuft.computeVertexNormals();
  const grass = new T.InstancedMesh(
    tuft,
    new T.MeshStandardMaterial({ side: T.DoubleSide }),
    2400,
  );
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
