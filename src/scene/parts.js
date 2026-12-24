import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { roles } from "../content";
import { PLACES } from "./layout";

const FONT = "'Saira Variable', sans-serif";

function picture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const paint = (...args) => {
    context.clearRect(0, 0, width, height);
    draw(context, ...args);
    texture.needsUpdate = true;
  };
  return { texture, paint };
}

function fit(context, text, weight, size, width) {
  do context.font = `${weight} ${size}px ${FONT}`;
  while (context.measureText(text).width > width && (size -= 4) > 12);
}

function solid(geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function stand(scene, id) {
  const group = new THREE.Group();
  group.position.set(PLACES[id][0], 0, PLACES[id][1]);
  scene.add(group);
  return group;
}

// White lettering printed on the board, as on a real one.
function print(group, text, x, z, height = 1.3) {
  const { texture, paint } = picture(1024, 128, (c) => {
    c.fillStyle = "#f7f1e3";
    c.font = `600 104px ${FONT}`;
    c.textBaseline = "middle";
    c.fillText(text, 4, 68);
  });
  paint();
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(height * 8, height).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  mesh.position.set(x + height * 4, 0.03, z);
  group.add(mesh);
}

export function makeKeys(scene) {
  const group = stand(scene, "top");
  const shape = new RoundedBoxGeometry(2.5, 1.7, 2.5, 5, 0.26);
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) + 0.85) / 1.7;
    const k = 1 - 0.24 * t;
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  shape.computeVertexNormals();
  const shell = new THREE.MeshPhysicalMaterial({ color: 0xe0d4b8, roughness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.5 });
  const base = solid(new RoundedBoxGeometry(1, 0.9, 3.5, 3, 0.2), new THREE.MeshStandardMaterial({ color: 0x14182a, roughness: 0.5 }), 0, 0.45, 0);
  group.add(base);
  const keys = Array.from({ length: 10 }, () => {
    const key = new THREE.Group();
    key.add(solid(shape, shell, 0, 0, 0));
    const face = picture(256, 256, (c, letter) => {
      c.fillStyle = "#14204a";
      c.font = `650 215px ${FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(letter, 128, 140);
    });
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.75).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: face.texture, transparent: true, roughness: 0.6 })
    );
    label.position.y = 0.858;
    key.add(label);
    group.add(key);
    return { key, face, letter: "", press: 0 };
  });
  print(group, "INPUT", -6.6, -4.4);
  let text = "";
  return {
    setText(next) {
      const typed = next.length > text.length;
      text = next;
      base.scale.x = next.length * 2.72 + 0.6;
      keys.forEach((k, i) => {
        k.key.visible = i < next.length;
        k.key.position.x = (i - (next.length - 1) / 2) * 2.72;
        if (k.letter !== next[i]) k.face.paint((k.letter = next[i] ?? ""));
        if (typed && i === next.length - 1) k.press = 1;
      });
    },
    width: () => Math.max(text.length, 5) * 2.72,
    tick(dt, time, still) {
      keys.forEach((k, i) => {
        k.press = Math.max(0, k.press - dt * 3.2);
        // A soft wave runs along the row, in step with the letters leaving on the bus.
        const wave = still ? 0 : Math.max(0, Math.sin(time * 2.2 - i * 0.7) - 0.86) * 2.6;
        k.key.position.y = 1.62 - Math.max(Math.sin(k.press * Math.PI) * 0.6, wave);
      });
    },
  };
}

export function makeProcessor(scene, { gold }) {
  const group = stand(scene, "teaching");
  const dark = new THREE.MeshStandardMaterial({ color: 0x12162a, roughness: 0.6 });
  group.add(solid(new RoundedBoxGeometry(18, 0.8, 18, 3, 0.3), dark, 0, 0.4, 0));
  group.add(solid(new RoundedBoxGeometry(14.6, 0.5, 14.6, 2, 0.12), new THREE.MeshStandardMaterial({ color: 0x6d1224, roughness: 0.4 }), 0, 0.95, 0));
  const pads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.06, 0.7), gold, 4 * 34);
  const o = new THREE.Object3D();
  for (let i = 0; i < 136; i++) {
    const side = Math.floor(i / 34);
    const a = ((i % 34) - 16.5) * 0.4;
    o.rotation.set(0, (side * Math.PI) / 2, 0);
    o.position.set(a, 1.22, 6.75).applyAxisAngle(new THREE.Vector3(0, 1, 0), (side * Math.PI) / 2);
    o.updateMatrix();
    pads.setMatrixAt(i, o.matrix);
  }
  group.add(pads);
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xc9cdcb, metalness: 1, roughness: 0.32 });
  group.add(solid(new RoundedBoxGeometry(12.2, 0.5, 12.2, 3, 0.2), metal, 0, 1.4, 0));
  group.add(solid(new RoundedBoxGeometry(10.8, 0.7, 10.8, 3, 0.25), metal, 0, 1.8, 0));
  const etch = picture(1024, 1024, (c, name, codes) => {
    c.fillStyle = "#172046";
    c.textBaseline = "alphabetic";
    fit(c, name, 700, 230, 880);
    c.fillText(name, 72, 280);
    const size = Math.min(88, 560 / codes.length);
    c.font = `500 ${size}px ${FONT}`;
    codes.forEach((code, i) => {
      const y = 400 + i * size * 1.08;
      c.fillText(name[i], 72, y);
      code.toString(2).padStart(8, "0").split("").forEach((bit, b) => c.fillText(bit, 230 + b * 90, y));
    });
  });
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: etch.texture, transparent: true, metalness: 0.4, roughness: 0.7 })
  );
  face.position.y = 2.16;
  group.add(face);
  print(group, "PROCESSOR", -9, 10.2);
  return { setText: etch.paint };
}

export function makeBits(scene, { steel }) {
  const group = stand(scene, "try");
  const lens = new THREE.CapsuleGeometry(0.85, 1.1, 8, 28);
  const rim = new THREE.CylinderGeometry(1.02, 1.02, 0.26, 28);
  const slot = new THREE.MeshStandardMaterial({ color: 0x0d1110, roughness: 0.6 });
  group.add(solid(new RoundedBoxGeometry(20.6, 1.3, 3.4, 3, 0.2), new THREE.MeshStandardMaterial({ color: 0x8e1a2e, roughness: 0.42 }), 0, 0.65, 2.8));
  const bits = Array.from({ length: 8 }, (_, i) => {
    const x = (i - 3.5) * 2.5;
    const material = new THREE.MeshPhysicalMaterial({ color: 0x6b0a18, emissive: 0xff1404, emissiveIntensity: 0, roughness: 0.12, clearcoat: 1 });
    group.add(solid(lens, material, x, 1.5, -1.2), solid(rim, material, x, 0.75, -1.2));
    [-0.3, 0.3].forEach((d) => group.add(solid(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 8), steel, x + d, 0.3, -1.2)));
    group.add(solid(new THREE.BoxGeometry(1.1, 0.06, 2.4), slot, x, 1.31, 2.8));
    const lever = solid(new RoundedBoxGeometry(0.95, 0.7, 1, 2, 0.1), new THREE.MeshStandardMaterial({ color: 0xf6f2e8, roughness: 0.4 }), x, 1.55, 3.4);
    group.add(lever);
    return { material, lever };
  });
  print(group, "8 BIT REGISTER", -10, 6, 1.2);
  let value = 65;
  return {
    setValue(next) { value = next; },
    tick(dt, _, still) {
      const k = still ? 1 : 1 - Math.exp(-dt * 14);
      bits.forEach(({ material, lever }, i) => {
        const on = (value >> (7 - i)) & 1;
        material.emissiveIntensity += ((on ? 1.9 : 0) - material.emissiveIntensity) * k;
        lever.position.z += ((on ? 2.2 : 3.4) - lever.position.z) * k;
      });
    },
  };
}

export const chipX = (i) => (i - (roles.length - 1) / 2) * 3.75;

export function makeMemory(scene, { gold, plastic }) {
  const group = stand(scene, "experience");
  const long = roles.length * 3.75 + 2;
  group.add(solid(new RoundedBoxGeometry(long + 3, 1.5, 1.9, 2, 0.15), plastic, 0, 0.75, 0));
  group.add(solid(new THREE.BoxGeometry(long, 9, 0.3), new THREE.MeshPhysicalMaterial({ color: 0x7a1428, roughness: 0.35, clearcoat: 0.7 }), 0, 5.6, 0));
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.9, 0.36), gold, 80);
  const o = new THREE.Object3D();
  for (let i = 0; i < 80; i++) {
    o.position.set((i - 39.5) * (long / 82), 1.85, 0);
    o.updateMatrix();
    pins.setMatrixAt(i, o.matrix);
  }
  group.add(pins);
  const chips = roles.map((role, i) => {
    const chip = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.5 });
    chip.add(solid(new RoundedBoxGeometry(3.1, 5.2, 0.55, 2, 0.08), material, 0, 0, 0));
    const face = picture(384, 640, (c) => {
      c.fillStyle = "#e9efe9";
      const words = role.short.split(" ");
      words.forEach((word, n) => {
        fit(c, word, 600, 92, 330);
        c.fillText(word, 26, 110 + n * 88);
      });
      c.font = `500 74px ${FONT}`;
      c.fillText(`${role.from[0]}`, 26, 530);
      c.fillText(role.to ? `${role.to[0]}` : "Now", 26, 608);
    });
    face.paint();
    const label = new THREE.MeshBasicMaterial({ map: face.texture, transparent: true, color: 0x8c948f });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 4.85), label);
    front.position.z = 0.285;
    chip.add(front);
    const lamp = new THREE.MeshStandardMaterial({ color: 0x3a2a10, emissive: 0xffb545, emissiveIntensity: 0 });
    const light = solid(new RoundedBoxGeometry(2.2, 0.28, 0.2, 2, 0.08), lamp, chipX(i), 9.35, 0.22);
    group.add(light);
    chip.position.set(chipX(i), 5.9, 0.4);
    group.add(chip);
    return { chip, label, lamp, level: 0 };
  });
  print(group, "MEMORY", -long / 2, 3.2, 1.2);
  let active = 0;
  const [dim, bright] = [new THREE.Color(0x6f7873), new THREE.Color(0xffffff)];
  return {
    setActive(i) { active = i; },
    tick(dt, _, still) {
      const k = still ? 1 : 1 - Math.exp(-dt * 9);
      chips.forEach((c, i) => {
        c.level += ((i === active ? 1 : 0) - c.level) * k;
        c.chip.position.z = 0.4 + c.level * 1.1;
        c.lamp.emissiveIntensity = c.level * 4;
        c.label.color.lerpColors(dim, bright, c.level);
      });
    },
  };
}

export function makeDisk(scene) {
  const group = stand(scene, "education");
  const frame = new THREE.MeshStandardMaterial({ color: 0x8d9491, metalness: 1, roughness: 0.42 });
  const mirror = new THREE.MeshPhysicalMaterial({ color: 0xf4f6f4, metalness: 1, roughness: 0.16 });
  group.add(solid(new RoundedBoxGeometry(21, 1.4, 15.5, 4, 0.5), frame, 0, 0.7, 0));
  const spin = new THREE.Group();
  spin.position.set(-2.8, 0, 0);
  const plate = new THREE.CylinderGeometry(6.8, 6.8, 0.14, 128);
  group.add(solid(plate, mirror, -2.8, 1.75, 0));
  // The sheen stays still while the disk turns, as it does on a real one.
  const sheen = picture(1024, 1024, (c) => {
    const light = c.createConicGradient(0.5, 512, 512);
    const shades = ["#565f7c", "#ffffff", "#66708f", "#ffe0a6", "#4a5270", "#d5e0ff", "#626c8a", "#ffffff", "#565f7c"];
    shades.forEach((shade, i) => light.addColorStop(i / (shades.length - 1), shade));
    c.fillStyle = light;
    c.fillRect(0, 0, 1024, 1024);
    c.strokeStyle = "#0b1a1430";
    for (let r = 160; r < 512; r += 14) { c.beginPath(); c.arc(512, 512, r, 0, 7); c.stroke(); }
  });
  sheen.paint();
  const top = new THREE.MeshStandardMaterial({ map: sheen.texture, metalness: 0.55, roughness: 0.3 });
  group.add(solid(plate, [mirror, top, mirror], -2.8, 2.3, 0));
  spin.add(solid(new THREE.CylinderGeometry(1.9, 1.9, 0.5, 48), frame, 0, 2.5, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    spin.add(solid(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 6), new THREE.MeshStandardMaterial({ color: 0x20262a, metalness: 0.8, roughness: 0.4 }), Math.cos(a) * 1.3, 2.8, Math.sin(a) * 1.3));
  }
  group.add(spin);
  const arm = new THREE.Group();
  arm.position.set(7.4, 2.75, 4.6);
  const outline = new THREE.Shape([[1.3, 1.1], [1.3, -1.1], [-0.6, -1], [-8.6, -0.22], [-8.6, 0.22], [-0.6, 1]].map((v) => new THREE.Vector2(...v)));
  const blade = new THREE.ExtrudeGeometry(outline, { depth: 0.18, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).rotateX(-Math.PI / 2);
  arm.add(solid(blade, frame, 0, 0, 0), solid(new THREE.CylinderGeometry(1.1, 1.1, 1.3, 40), mirror, 0, 0, 0));
  arm.add(solid(new THREE.BoxGeometry(0.6, 0.24, 0.6), new THREE.MeshStandardMaterial({ color: 0x15181a }), -8.6, -0.05, 0));
  group.add(arm);
  print(group, "STORAGE", -10.5, 9.4);
  return {
    tick(dt, time, still) {
      if (!still) spin.rotation.y -= dt * 5;
      arm.rotation.y = -0.26 + (still ? 0 : Math.sin(time * 0.9) * 0.13 + Math.sin(time * 2.7) * 0.05);
    },
  };
}

export function makeFans(scene, { steel }) {
  const group = stand(scene, "projects");
  const shell = new THREE.MeshStandardMaterial({ color: 0x171b2e, roughness: 0.42 });
  const fin = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 1.9, 13), steel, 58);
  const o = new THREE.Object3D();
  for (let i = 0; i < 58; i++) {
    o.position.set((i - 28.5) * 0.42, 1.1, 0);
    o.updateMatrix();
    fin.setMatrixAt(i, o.matrix);
  }
  fin.castShadow = true;
  group.add(fin);
  const cover = new THREE.Shape();
  const [w, d, r] = [12.8, 7, 1.4];
  cover.moveTo(-w + r, -d);
  cover.lineTo(w - r, -d); cover.lineTo(w, -d + r); cover.lineTo(w, d - r); cover.lineTo(w - r, d);
  cover.lineTo(-w + r, d); cover.lineTo(-w, d - r); cover.lineTo(-w, -d + r);
  [-6, 6].forEach((x) => cover.holes.push(new THREE.Path().absarc(x, 0, 5.4, 0, Math.PI * 2, true)));
  group.add(solid(new THREE.ExtrudeGeometry(cover, { depth: 1.1, bevelSize: 0.12, bevelThickness: 0.12, curveSegments: 48 }).rotateX(-Math.PI / 2), shell, 0, 2.2, 0));
  const blade = new THREE.BoxGeometry(3.7, 0.12, 1.7, 8, 1, 2);
  const p = blade.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getX(i) + 1.85) / 3.7;
    const z = p.getZ(i) * (0.62 + t * 0.6) + t * t * 1.5;
    p.setXYZ(i, p.getX(i) + 3.3, p.getY(i) - z * 0.3, z);
  }
  blade.computeVertexNormals();
  const bladeColor = new THREE.MeshStandardMaterial({ color: 0xe3b04b, roughness: 0.38, side: THREE.DoubleSide });
  const fans = [-6, 6].map((x) => {
    const fan = new THREE.Group();
    fan.position.set(x, 2.9, 0);
    for (let i = 0; i < 9; i++) {
      const b = solid(blade, bladeColor, 0, 0, 0);
      b.rotation.y = (i * Math.PI * 2) / 9;
      fan.add(b);
    }
    fan.add(solid(new THREE.CylinderGeometry(1.7, 1.8, 0.7, 40), shell, 0, 0.1, 0));
    group.add(fan);
    return fan;
  });
  print(group, "GRAPHICS", -12.5, 9.2);
  return { tick: (dt, _, still) => !still && fans.forEach((f, i) => (f.rotation.y -= dt * (i ? 3.4 : 3))) };
}

export function makeScreen(scene, { steel }) {
  const group = stand(scene, "contact");
  const shell = new THREE.MeshStandardMaterial({ color: 0x14182a, roughness: 0.4 });
  const head = new THREE.Group();
  head.position.set(0, 9.4, -1);
  head.rotation.x = -0.06;
  head.add(solid(new RoundedBoxGeometry(22, 13, 0.8, 3, 0.3), shell, 0, 0, 0));
  const view = picture(1280, 752, (c, name, message) => {
    c.fillStyle = "#070f2a";
    c.fillRect(0, 0, 1280, 752);
    c.fillStyle = "#ffd27a";
    const hello = name ? `Hello, ${name}` : "Hello";
    fit(c, hello, 600, 230, 1130);
    c.fillText(hello, 70, 250);
    c.fillStyle = "#f3ecdc";
    c.font = `400 62px ${FONT}`;
    const lines = [""];
    (message || "Your letters crossed the whole board to get here. Now tell me what you want to learn.")
      .split(/\s+/)
      .forEach((word) => {
        const next = `${lines[lines.length - 1]} ${word}`.trim();
        if (c.measureText(next).width > 1130) lines.push(word);
        else lines[lines.length - 1] = next;
      });
    lines.slice(-5).forEach((line, i) => c.fillText(line, 70, 370 + i * 78));
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(21, 12.33), new THREE.MeshBasicMaterial({ map: view.texture, color: new THREE.Color(1.7, 1.7, 1.7) }));
  glass.position.z = 0.42;
  head.add(glass);
  group.add(head);
  group.add(solid(new RoundedBoxGeometry(2.4, 6, 0.7, 2, 0.2), steel, 0, 3, -1.7));
  group.add(solid(new RoundedBoxGeometry(10, 0.4, 6, 3, 0.18), steel, 0, 0.22, -1.2));
  print(group, "OUTPUT", -10, 5.2);
  return { setText: view.paint };
}
