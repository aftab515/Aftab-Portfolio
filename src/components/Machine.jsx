import { useEffect, useRef, useState } from "react";

const clamp = (t) => Math.min(1, Math.max(0, t));

// Reads the page position as: which stop, how far through it, and which job is in the middle.
function readScroll(sections, jobs) {
  const height = window.innerHeight;
  const middle = height / 2;
  const boxes = sections.map((s) => s.getBoundingClientRect());
  let i = boxes.findIndex((b) => b.bottom > middle);
  if (i < 0) i = boxes.length - 1;
  const box = boxes[i];
  const travel = height * 0.42;
  let place = i;
  // Half of each trip happens before the border between two sections and half after it.
  if (i < boxes.length - 1 && box.bottom - middle < travel) place = i + (0.5 * (travel - (box.bottom - middle))) / travel;
  if (i > 0 && middle - box.top < travel) place = i - 0.5 + (0.5 * (middle - box.top)) / travel;
  const room = box.height - 2 * travel;
  const inside = room > 0 ? clamp((middle - box.top - travel) / room) : 0.5;

  const centres = jobs.map((j) => { const b = j.getBoundingClientRect(); return b.top + b.height / 2; });
  // On phones the 3D view covers the top half, so the job being read sits lower.
  const line = window.innerWidth < 900 ? height * 0.72 : middle;
  let role = centres.length - 1;
  if (line <= centres[0]) role = 0;
  else for (let j = 1; j < centres.length; j++)
    if (centres[j] > line) { role = j - 1 + (line - centres[j - 1]) / (centres[j] - centres[j - 1]); break; }
  return { place, inside, role };
}

export default function Machine({ name, greeting, codes, bits, message, onStop }) {
  const canvas = useRef();
  const [machine, setMachine] = useState(null);

  useEffect(() => {
    let live;
    let gone = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    Promise.all([
      import("../scene/machine"),
      document.fonts.load("600 40px 'Saira Variable'"),
    ])
      .then(([{ startMachine }]) => {
        if (gone) return;
        live = startMachine(canvas.current, { still });
        setMachine(live);
      })
      // Without WebGL the page keeps its plain green ground and all of its text.
      .catch(() => canvas.current && (canvas.current.hidden = true));
    return () => { gone = true; live?.stop(); };
  }, []);

  useEffect(() => {
    const sections = [...document.querySelectorAll("[data-stop]")];
    const jobs = [...document.querySelectorAll("[data-role]")];
    let current = -1;
    const read = () => {
      const { place, inside, role } = readScroll(sections, jobs);
      machine?.setScroll(place, inside, role);
      const active = Math.round(role);
      if (active !== current) {
        current = active;
        jobs.forEach((j, i) => j.classList.toggle("on", i === active));
      }
      onStop(sections[Math.round(place)]?.id);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [machine, onStop]);

  useEffect(() => machine?.setName(name, codes, greeting), [machine, name, codes, greeting]);
  useEffect(() => machine?.setMessage(message), [machine, message]);
  useEffect(() => machine?.setBits(bits), [machine, bits]);

  return <canvas ref={canvas} className={machine ? "machine ready" : "machine"} aria-hidden="true" />;
}
