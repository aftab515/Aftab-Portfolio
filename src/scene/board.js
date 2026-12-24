import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BOARD, BUS, PLACES } from "./layout";

// A repeatable random sequence, so the board is the same on every visit.
export function sequence(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Moves a line of corner points sideways, keeping its corners sharp.
function shift(points, by) {
  return points.map(([x, z], i) => {
    const a = points[Math.max(i - 1, 0)];
    const b = points[Math.min(i + 1, points.length - 1)];
    const unit = (p, q) => {
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
    };
    const before = i ? unit(a, [x, z]) : unit([x, z], b);
    const after = i < points.length - 1 ? unit([x, z], b) : before;
    const n1 = [-before[1], before[0]];
    const n2 = [-after[1], after[0]];
    const k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    return [x + ((n1[0] + n2[0]) / k) * by, z + ((n1[1] + n2[1]) / k) * by];
  });
}

// Builds flat ribbons. Each vertex knows its distance along the line and which line it is on.
function ribbons(lines, width, y) {
  const position = [];
  const along = [];
  const index = [];
  lines.forEach((points, line) => {
    const left = shift(points, width / 2);
    const right = shift(points, -width / 2);
    let distance = 0;
    points.forEach((p, i) => {
      if (i) distance += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]);
      const n = position.length / 3;
      position.push(left[i][0], y, left[i][1], right[i][0], y, right[i][1]);
      along.push(distance, line, 0, distance, line, 1);
      if (i) index.push(n - 2, n, n - 1, n - 1, n, n + 1);
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("along", new THREE.Float32BufferAttribute(along, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const PULSE = {
  vertexShader: `
    attribute vec3 along; varying vec3 v; varying float depth;
    void main() { v = along; vec4 p = modelViewMatrix * vec4(position, 1.0); depth = -p.z; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `
    uniform float time; uniform float codes[12]; uniform float count; varying vec3 v; varying float depth;
    void main() {
      float slot = (time * 9.0 - v.x) / 5.0;
      float n = floor(slot);
      float k = mod(n, count + 1.0);
      float code = 0.0;
      for (int i = 0; i < 12; i++) if (float(i) == k && k < count) code = codes[i];
      float bit = mod(floor(code / exp2(v.y)), 2.0);
      float f = fract(slot);
      float tail = smoothstep(0.0, 0.06, f) * pow(1.0 - f, 2.2);
      float edge = smoothstep(0.0, 0.3, v.z) * smoothstep(1.0, 0.7, v.z);
      float glow = bit * tail * edge * exp(-depth * 0.012);
      gl_FragColor = vec4(mix(vec3(1.0, 0.62, 0.2), vec3(1.0, 0.95, 0.8), tail) * glow * 2.6, glow);
    }`,
};

export function makeBoard(scene) {
  const random = sequence(515);
  const CELL = 0.5;
  const columns = Math.ceil((BOARD.x1 - BOARD.x0) / CELL);
  const rows = Math.ceil((BOARD.z1 - BOARD.z0) / CELL);
  const used = new Uint8Array(columns * rows);
  const cell = (x, z) => {
    const c = Math.floor((x - BOARD.x0) / CELL);
    const r = Math.floor((z - BOARD.z0) / CELL);
    return c < 0 || r < 0 || c >= columns || r >= rows ? -1 : r * columns + c;
  };
  const area = (x, z, w, d) => {
    const cells = [];
    for (let i = x - w / 2; i <= x + w / 2; i += CELL)
      for (let j = z - d / 2; j <= z + d / 2; j += CELL) cells.push(cell(i, j));
    return cells;
  };
  const free = (cells) => cells.every((c) => c >= 0 && !used[c]);
  const take = (cells) => cells.forEach((c) => c >= 0 && (used[c] = 1));
  const walk = (points, w) => {
    const cells = [];
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / CELL);
      for (let s = 0; s <= steps; s++)
        cells.push(...area(a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps, w, w));
    }
    return cells;
  };

  const mask = new THREE.MeshPhysicalMaterial({ color: 0x04402a, roughness: 0.6, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(BOARD.x1 - BOARD.x0, 1, BOARD.z1 - BOARD.z0),
    mask
  );
  base.position.set((BOARD.x0 + BOARD.x1) / 2, -0.5, (BOARD.z0 + BOARD.z1) / 2);
  base.receiveShadow = true;
  scene.add(base);

  // Keep the main parts and the bus clear.
  const sizes = { top: [30, 7], teaching: [21, 21], try: [24, 12], experience: [40, 7], education: [24, 18], projects: [28, 16], contact: [28, 9] };
  Object.entries(PLACES).forEach(([id, [x, z]]) => take(area(x, z, ...sizes[id])));
  take(walk(BUS, 5));

  const gold = new THREE.MeshStandardMaterial({ color: 0xe0a94a, metalness: 1, roughness: 0.27 });
  const lines = Array.from({ length: 8 }, (_, i) => shift(BUS, (i - 3.5) * 0.52));
  const bus = new THREE.Mesh(ribbons(lines, 0.24, 0.02), gold);
  bus.receiveShadow = true;
  scene.add(bus);

  const pulse = new THREE.ShaderMaterial({
    ...PULSE,
    uniforms: { time: { value: 0 }, codes: { value: new Array(12).fill(0) }, count: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  scene.add(new THREE.Mesh(ribbons(lines, 0.42, 0.045), pulse));

  // Black chips with metal legs.
  const chips = [];
  for (let i = 0; i < 420 && chips.length < 46; i++) {
    const w = 2.5 + Math.floor(random() * 4) * 1.2;
    const d = random() < 0.5 ? w : 2.4 + random() * 2;
    const x = BOARD.x0 + 4 + random() * (BOARD.x1 - BOARD.x0 - 8);
    const z = BOARD.z0 + 4 + random() * (BOARD.z1 - BOARD.z0 - 8);
    const cells = area(x, z, w + 2, d + 2);
    if (!free(cells)) continue;
    take(cells);
    chips.push([x, z, w, d]);
  }

  const traces = [];
  const vias = [];
  const directions = Array.from({ length: 8 }, (_, i) => [Math.round(Math.cos((i * Math.PI) / 4)), Math.round(Math.sin((i * Math.PI) / 4))]);
  for (let i = 0; i < 9000; i++) {
    let turn = Math.floor(random() * 8);
    const p = [[BOARD.x0 + random() * (BOARD.x1 - BOARD.x0), BOARD.z0 + random() * (BOARD.z1 - BOARD.z0)]];
    for (let s = 0; s < 3; s++) {
      const length = 1.5 + random() * (i < 3000 ? 9 : 4);
      const last = p[p.length - 1];
      p.push([last[0] + directions[turn][0] * length, last[1] + directions[turn][1] * length]);
      turn = (turn + (random() < 0.5 ? 1 : 7)) % 8;
    }
    const n = 1 + Math.floor(random() * 6);
    const cells = walk(p, n * 0.34 + 0.2);
    if (!free(cells)) continue;
    take(cells);
    for (let k = 0; k < n; k++) {
      const line = shift(p, (k - (n - 1) / 2) * 0.34);
      traces.push(line);
      vias.push(line[0], line[line.length - 1]);
    }
  }
  const copper = new THREE.Mesh(
    ribbons(traces, 0.13, 0.012),
    new THREE.MeshPhysicalMaterial({ color: 0x1f8a5a, roughness: 0.4, metalness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.35 })
  );
  copper.receiveShadow = true;
  scene.add(copper);

  const stamp = new THREE.Object3D();
  const place = (geometry, material, list, shadow = true) => {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach(({ at, scale = [1, 1, 1], turn = 0, color }, i) => {
      stamp.position.set(...at);
      stamp.scale.set(...scale);
      stamp.rotation.set(0, turn, 0);
      stamp.updateMatrix();
      mesh.setMatrixAt(i, stamp.matrix);
      if (color) mesh.setColorAt(i, new THREE.Color(color));
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };

  const ring = new THREE.RingGeometry(0.07, 0.17, 14).rotateX(-Math.PI / 2);
  place(ring, gold, vias.map(([x, z]) => ({ at: [x, 0.022, z] })), false);

  const plastic = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.55 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xcfd4d6, metalness: 1, roughness: 0.3 });
  place(new RoundedBoxGeometry(1, 1, 1, 2, 0.04), plastic, chips.map(([x, z, w, d]) => ({ at: [x, 0.42, z], scale: [w, 0.62, d] })));
  place(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 16), steel, chips.map(([x, z, w, d]) => ({ at: [x - w / 2 + 0.4, 0.735, z - d / 2 + 0.4] })), false);
  const legs = [];
  chips.forEach(([x, z, w, d]) => {
    for (let a = -w / 2 + 0.35; a <= w / 2 - 0.3; a += 0.4)
      [-1, 1].forEach((side) => legs.push({ at: [x + a, 0.12, z + side * (d / 2 + 0.22)], scale: [0.16, 0.12, 0.55] }));
  });
  place(new THREE.BoxGeometry(1, 1, 1), steel, legs, false);

  // Small surface parts and tall capacitors fill the gaps.
  const bodies = [];
  const ends = [];
  const cans = [];
  for (let i = 0; i < 9000 && bodies.length < 620; i++) {
    const x = BOARD.x0 + random() * (BOARD.x1 - BOARD.x0);
    const z = BOARD.z0 + random() * (BOARD.z1 - BOARD.z0);
    if (random() < 0.08 && cans.length < 70) {
      const cells = area(x, z, 2.4, 2.4);
      if (!free(cells)) continue;
      take(cells);
      cans.push([x, z, 1.4 + random() * 1.6]);
      continue;
    }
    // Parts sit in tidy rows, all turned the same way.
    const upright = random() < 0.5;
    const count = 1 + Math.floor(random() * 5);
    const row = Array.from({ length: count }, (_, k) => (upright ? [x + k * 0.8, z] : [x, z + k * 0.8]));
    const cells = row.flatMap(([a, b]) => area(a, b, upright ? 0.5 : 1, upright ? 1 : 0.5));
    if (!free(cells)) continue;
    take(cells);
    const turn = upright ? Math.PI / 2 : 0;
    const color = random() < 0.5 ? "#a07c52" : "#15171a";
    row.forEach(([a, b]) => {
      bodies.push({ at: [a, 0.15, b], scale: [0.4, 0.26, 0.36], turn, color });
      [-1, 1].forEach((side) =>
        ends.push({ at: [a + (upright ? 0 : side * 0.27), 0.15, b + (upright ? side * 0.27 : 0)], scale: [0.16, 0.28, 0.38], turn })
      );
    });
  }
  const cube = new THREE.BoxGeometry(1, 1, 1);
  place(cube, new THREE.MeshStandardMaterial({ roughness: 0.6 }), bodies);
  place(cube, steel, ends, false);
  const can = new THREE.CylinderGeometry(0.85, 0.85, 1, 28);
  place(can, new THREE.MeshStandardMaterial({ color: 0x23272b, roughness: 0.45 }), cans.map(([x, z, h]) => ({ at: [x, h / 2, z], scale: [1, h, 1] })));
  place(new THREE.CylinderGeometry(0.78, 0.82, 0.08, 28), steel, cans.map(([x, z, h]) => ({ at: [x, h + 0.03, z] })), false);

  return {
    gold, steel, plastic, mask,
    setCodes(codes) {
      codes.forEach((c, i) => (pulse.uniforms.codes.value[i] = c));
      pulse.uniforms.count.value = codes.length;
    },
    setTime(t) { pulse.uniforms.time.value = t; },
  };
}
