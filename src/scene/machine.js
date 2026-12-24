import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { roles } from "../content";
import { makeBoard } from "./board";
import { ORDER, PLACES } from "./layout";
import { chipX, makeBits, makeDisk, makeFans, makeKeys, makeMemory, makeProcessor, makeScreen } from "./parts";

// For each stop: where the camera sits and looks, relative to the part, on arrival and on leaving.
// `width` and `height` are how much of the scene must fit in the free part of the window.
const SHOTS = {
  top: { from: [-6, 12, 14], to: [-2, 14, 11], look: [0, 1, 0], width: 17 },
  teaching: { from: [-9, 13, 16], to: [7, 17, 12], look: [0, 1, 0], width: 18 },
  try: { right: true, from: [-8, 9, 17], to: [6, 13, 16], look: [0, 1, 1], width: 21 },
  experience: { from: [-4, 7.5, 17], to: [4, 7, 17], look: [0, 5.6, 0], width: 12, height: 12 },
  education: { right: true, from: [-9, 11, 17], to: [9, 17, 13], look: [-0.5, 1, 0], width: 22 },
  projects: { from: [9, 12, 17], to: [-7, 18, 12], look: [0, 1.6, 0], width: 26 },
  contact: { right: true, from: [-10, 9, 24], to: [-3, 9.5, 25], look: [0, 8, 0], width: 24, height: 17 },
};

const ease = (t) => t * t * (3 - 2 * t);
const clamp = (t) => Math.min(1, Math.max(0, t));

// Gives the browser a moment to paint and to answer clicks between two pieces of work.
const pause = () => new Promise((done) => setTimeout(done, 0));

export async function startMachine(canvas, { still, cancelled }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const night = new THREE.Color(0x050c22);
  scene.background = night;
  scene.fog = new THREE.Fog(night, 26, 92);
  const maker = new THREE.PMREMGenerator(renderer);
  scene.environment = maker.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.3;

  const key = new THREE.DirectionalLight(0xffe3bd, 2.3);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.05;
  const rim = new THREE.DirectionalLight(0xa9c0ff, 0.5);
  scene.add(key, key.target, rim, rim.target);

  await pause();
  const board = makeBoard(scene);
  await pause();
  const keys = makeKeys(scene);
  const processor = makeProcessor(scene, board);
  const bits = makeBits(scene, board);
  await pause();
  const memory = makeMemory(scene, board);
  const screen = makeScreen(scene, board);
  const moving = [keys, bits, memory, makeDisk(scene), makeFans(scene, board)];

  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 160);
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.5, 0.55, 0.92);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let ratio = Math.min(window.devicePixelRatio, 1.25);
  let width = 0;
  let height = 0;
  let tall = false;
  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    tall = width < 900;
    camera.aspect = width / height;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(ratio);
    composer.setSize(width, height);
    // The glow is soft, so half the resolution looks the same and costs a quarter.
    bloom.setSize((width * ratio) / 2, (height * ratio) / 2);
    draw();
  };

  // Turns a stop and its progress into a camera position. The chosen chip leads in the memory stop.
  const shot = (index, t, role, out) => {
    const id = ORDER[index];
    const s = SHOTS[id];
    const [px, pz] = PLACES[id];
    const span = id === "top" ? Math.max(s.width, keys.width() + 3) : s.width;
    const free = tall ? 0.94 : 0.56;
    const across = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect * free;
    const down = 2 * Math.tan((camera.fov * Math.PI) / 360) * (tall ? 0.42 : 0.86);
    const distance = Math.max(span / across, (s.height ?? 0) / down);
    const slide = id === "experience" ? chipX(role) : 0;
    out.look.set(px + s.look[0] + slide, s.look[1], pz + s.look[2]);
    out.eye.set(
      s.from[0] + (s.to[0] - s.from[0]) * t - s.look[0],
      s.from[1] + (s.to[1] - s.from[1]) * t - s.look[1],
      s.from[2] + (s.to[2] - s.from[2]) * t - s.look[2]
    ).normalize().multiplyScalar(distance).add(out.look);
    out.side = s.right ? -1 : 1;
    return out;
  };

  const a = { eye: new THREE.Vector3(), look: new THREE.Vector3() };
  const b = { eye: new THREE.Vector3(), look: new THREE.Vector3() };
  // One number describes the whole journey, so smoothing it can never make the camera jump:
  // 2i to 2i + 1 is time spent at stop i, and 2i + 1 to 2i + 2 is the trip to the next stop.
  const goal = { journey: 0, role: 0 };
  const now = { ...goal };
  const look = new THREE.Vector3();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  const aim = () => {
    const i = Math.min(ORDER.length - 1, Math.floor(now.journey / 2));
    const part = now.journey - i * 2;
    const mix = ease(clamp(part - 1));
    shot(i, ease(clamp(part)), now.role, a);
    let side = a.side;
    if (mix > 0 && i < ORDER.length - 1) {
      shot(i + 1, 0, now.role, b);
      a.eye.lerp(b.eye, mix);
      a.look.lerp(b.look, mix);
      a.eye.y += Math.sin(mix * Math.PI) ** 2 * 4;
      side += (b.side - side) * mix;
    }
    look.copy(a.look);
    camera.position.copy(a.eye);
    camera.position.x += pointer.sx * 1.6;
    camera.position.y += pointer.sy * 0.9;
    camera.lookAt(look);
    // Slide the picture away from the text: sideways on wide screens, upwards on phones.
    camera.setViewOffset(width, height, tall ? 0 : -side * width * 0.21, tall ? height * 0.24 : 0, width, height);
    key.target.position.set(look.x, 0, look.z);
    key.position.set(look.x - 16, 30, look.z - 12);
    rim.target.position.copy(key.target.position);
    rim.position.set(look.x + 20, 12, look.z - 22);
    scene.fog.near = camera.position.distanceTo(look) + 6;
    scene.fog.far = scene.fog.near + 62;
  };

  let time = 0;
  let count = 0;
  const step = (dt) => {
    time += dt;
    board.setTime(still ? 2.2 : time);
    moving.forEach((part) => part.tick(dt, time, still));
    const k = still ? 1 : 1 - Math.exp(-dt * 4.5);
    now.journey += (goal.journey - now.journey) * k;
    now.role += (goal.role - now.role) * k;
    pointer.sx += (pointer.x - pointer.sx) * k * 0.6;
    pointer.sy += (pointer.y - pointer.sy) * k * 0.6;
    aim();
    // Shadows move slowly, so they are redrawn on every second frame.
    renderer.shadowMap.needsUpdate = still || count++ % 2 === 0;
    composer.render();
  };

  let queued = 0;
  function draw() {
    if (!still || queued) return;
    queued = requestAnimationFrame(() => { queued = 0; step(0.016); });
  }

  let frame = 0;
  let last = 0;
  let spent = 0;
  let frames = 0;
  const loop = (stamp) => {
    frame = requestAnimationFrame(loop);
    const gap = (stamp - last) / 1000;
    last = stamp;
    step(Math.min(gap, 0.05));
    // If the computer still can't keep up for two seconds, drop the glow.
    if (gap > 0.5 || !bloom.enabled) return;
    spent += gap;
    frames += 1;
    if (spent > 2) {
      if (frames / spent < 34) bloom.enabled = false;
      spent = frames = 0;
    }
  };
  const play = () => {
    cancelAnimationFrame(frame);
    if (!still && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); }
  };
  const move = (e) => {
    if (still || e.pointerType === "touch") return;
    pointer.x = e.clientX / width - 0.5;
    pointer.y = 0.5 - e.clientY / height;
  };

  // Visit every stop once before the picture is shown. This prepares all materials, so nothing
  // stutters on first sight, and it times the graphics chip, so the resolution is settled here
  // and never changes during a scroll.
  scene.traverse((o) => [o.material].flat().forEach((m) => m?.map && renderer.initTexture(m.map)));
  resize();
  const gl = renderer.getContext();
  const pixel = new Uint8Array(4);
  const visit = (journey) => {
    now.journey = journey;
    now.role = journey === 7 ? roles.length - 1 : 0;
    aim();
    renderer.shadowMap.needsUpdate = true;
    composer.render();
    // Reading a pixel back makes the browser wait until the drawing is really finished.
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  };
  for (let j = 0; j < ORDER.length * 2; j++) {
    await pause();
    if (cancelled()) { renderer.dispose(); return null; }
    visit(j);
  }
  if (!still) {
    for (let round = 0; round < 3 && ratio > 0.8; round++) {
      await pause();
      const began = performance.now();
      [0, 4, 6, 7].forEach(visit);
      const each = (performance.now() - began) / 4;
      if (each < 11) break;
      ratio = Math.max(0.8, ratio * Math.max(0.7, Math.sqrt(11 / each)));
      resize();
    }
  }
  Object.assign(now, goal);

  // The observer reports once straight away, so skip that and any report with no real change.
  const watcher = new ResizeObserver(() => {
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) resize();
  });
  watcher.observe(canvas);
  document.addEventListener("visibilitychange", play);
  window.addEventListener("pointermove", move, { passive: true });
  play();

  return {
    setScroll(journey, role) {
      Object.assign(goal, { journey, role });
      memory.setActive(Math.round(role));
      draw();
    },
    setName(shown, codes, greeting) {
      keys.setText(shown);
      processor.setText(shown, codes);
      board.setCodes(codes);
      this.greeting = greeting;
      screen.setText(greeting, this.message);
      draw();
    },
    setMessage(message) {
      this.message = message;
      screen.setText(this.greeting, message);
      draw();
    },
    setBits(value) { bits.setValue(value); draw(); },
    stop() {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(queued);
      watcher.disconnect();
      document.removeEventListener("visibilitychange", play);
      window.removeEventListener("pointermove", move);
      scene.traverse((o) => {
        o.geometry?.dispose();
        [o.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose(); });
      });
      composer.dispose();
      maker.dispose();
      renderer.dispose();
    },
  };
}
