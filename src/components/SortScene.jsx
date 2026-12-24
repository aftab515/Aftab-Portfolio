import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const GAP = 1.18;
const COLOURS = {
  idle: new THREE.Color("#ffffff"),
  compare: new THREE.Color("#ffd91a"),
  swap: new THREE.Color("#ff4b3e"),
  sorted: new THREE.Color("#a9b8ff"),
};
const heightOf = (value) => 0.7 + (value / 100) * 3.6;

function numberTexture(value) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#131c5c";
  ctx.font = "700 84px 'Familjen Grotesk Variable', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(value, 64, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function Bar({ item, index, count, state, lift }) {
  const group = useRef();
  const material = useRef();
  const height = heightOf(item.value);
  const x = (index - (count - 1) / 2) * GAP;
  const geometry = useMemo(
    () => new RoundedBoxGeometry(0.92, height, 0.92, 4, 0.09),
    [height]
  );
  const texture = useMemo(() => numberTexture(item.value), [item.value]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => texture.dispose(), [texture]);

  useFrame((_, delta) => {
    const g = group.current;
    const k = 1 - Math.exp(-9 * Math.min(delta, 0.05));
    const travel = x - g.position.x;
    g.position.x += travel * k;
    // Bars pass in front of and behind each other while they change places.
    const arc = Math.min(Math.abs(travel), 1) * lift * 1.2;
    g.position.z += (arc - g.position.z) * k * 1.6;
    material.current.color.lerp(COLOURS[state], k);
  });

  return (
    <group ref={group} position-x={x}>
      <mesh geometry={geometry} position-y={height / 2} castShadow receiveShadow>
        <meshStandardMaterial ref={material} roughness={0.55} />
      </mesh>
      <mesh position={[0, height - 0.46, 0.468]}>
        <planeGeometry args={[0.78, 0.78]} />
        <meshBasicMaterial map={texture} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

function Rig({ still }) {
  const { camera, size } = useThree();
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (still) return undefined;
    const move = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [still]);

  useFrame(() => {
    // Keep all the bars in frame whatever the shape of the canvas.
    const aspect = size.width / size.height;
    const distance = Math.max(8.4, 13.4 / aspect);
    const { x, y } = pointer.current;
    camera.position.x += (-2.6 + x * 1.5 - camera.position.x) * 0.06;
    camera.position.y += (3.9 - y * 0.8 - camera.position.y) * 0.06;
    camera.position.z += (distance - camera.position.z) * 0.12;
    camera.lookAt(0, 1.75, 0);
  });
  return null;
}

export default function SortScene({ step, still }) {
  const wrap = useRef();
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting)
    );
    observer.observe(wrap.current);
    return () => observer.disconnect();
  }, []);

  const count = step.list.length;
  const items = [...step.list].sort((a, b) => a.id - b.id);

  return (
    <div ref={wrap} className="scene">
      <Canvas
        shadows
        dpr={[1, 2]}
        frameloop={visible ? "always" : "never"}
        camera={{ position: [-2.6, 3.9, 10.5], fov: 36 }}
        gl={{ antialias: true, alpha: true }}
      >
        <hemisphereLight args={["#ffffff", "#8fa0ff", 2.6]} />
        <directionalLight
          position={[5, 9, 7]}
          intensity={2.6}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={7}
          shadow-camera-bottom={-4}
          shadow-bias={-0.0006}
        />
        <Rig still={still} />
        {items.map((item) => {
          const index = step.list.findIndex((other) => other.id === item.id);
          const active = step.at !== null && (index === step.at || index === step.at + 1);
          const state = active ? step.kind : index >= step.last ? "sorted" : "idle";
          return (
            <Bar
              key={`${item.id}-${item.value}`}
              item={item}
              index={index}
              count={count}
              state={state}
              lift={index === step.at ? -1 : 1}
            />
          );
        })}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <shadowMaterial opacity={0.34} color="#060c3a" />
        </mesh>
      </Canvas>
    </div>
  );
}
