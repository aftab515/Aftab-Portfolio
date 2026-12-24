import { useEffect, useRef, useState } from "react";

const clamp = (t) => Math.min(1, Math.max(0, t));

// The dark backing sits behind the text. On a trip, the old side clears as the new one darkens.
function shadeSides(shade, sections, journey) {
  const i = Math.min(sections.length - 1, Math.floor(journey / 2));
  const trip = clamp(journey - i * 2 - 1);
  const isRight = (s) => s?.classList.contains("right");
  const here = isRight(sections[i]);
  const next = isRight(sections[i + 1] ?? sections[i]);
  const coming = clamp((trip - 0.32) / 0.2);
  const going = 1 - clamp((trip - 0.12) / 0.28);
  const right = Math.max(here ? going : 0, next ? coming : 0, here && next ? 1 : 0);
  const left = Math.max(here ? 0 : going, next ? 0 : coming, !here && !next ? 1 : 0);
  const look = `--left:${left.toFixed(3)};--right:${right.toFixed(3)}`;
  if (shade.dataset.look !== look) shade.style.cssText = shade.dataset.look = look;
  // On wide screens the text you are leaving fades with its backing. Phones keep a solid one.
  sections.forEach((s, n) => {
    const fade = n === i && trip > 0 && window.innerWidth >= 900 ? going.toFixed(3) : "";
    if (s.firstElementChild.style.opacity !== fade) s.firstElementChild.style.opacity = fade;
  });
}

// Reads the page position as: the stop, the distance along the journey, and the job in the middle.
function readScroll(sections, jobs) {
  const height = window.innerHeight;
  const middle = height / 2;
  const boxes = sections.map((s) => s.getBoundingClientRect());
  let i = boxes.findIndex((b) => b.bottom > middle);
  if (i < 0) i = boxes.length - 1;
  const box = boxes[i];
  // Each trip between two stops takes one and a half screens of scrolling.
  const travel = height * 0.75;
  const last = boxes.length - 1;
  const start = i > 0 ? box.top + travel : box.top + middle;
  const end = i < last ? box.bottom - travel : box.bottom - middle;
  let journey = i * 2 + clamp((middle - start) / Math.max(end - start, 1));
  if (i < last && middle > end) journey = i * 2 + 1 + (0.5 * (middle - end)) / travel;
  if (i > 0 && middle < start) journey = i * 2 - (0.5 * (start - middle)) / travel;

  const centres = jobs.map((j) => { const b = j.getBoundingClientRect(); return b.top + b.height / 2; });
  // On phones the 3D view covers the top half, so the job being read sits lower.
  const line = window.innerWidth < 900 ? height * 0.72 : middle;
  let role = centres.length - 1;
  if (line <= centres[0]) role = 0;
  else for (let j = 1; j < centres.length; j++)
    if (centres[j] > line) { role = j - 1 + (line - centres[j - 1]) / (centres[j] - centres[j - 1]); break; }
  return { stop: i, journey, role };
}

export default function Machine({ name, greeting, codes, bits, message, onStop }) {
  const canvas = useRef();
  const shade = useRef();
  const [machine, setMachine] = useState(null);

  useEffect(() => {
    let live;
    let gone = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Let the text appear first, then load and build the 3D view behind it.
    const painted = new Promise((done) => requestAnimationFrame(() => setTimeout(done, 60)));
    painted
      .then(() => Promise.all([
        import("../scene/machine"),
        document.fonts.load("600 40px 'Saira Variable'"),
      ]))
      .then(async ([{ startMachine }]) => {
        if (gone) return;
        live = await startMachine(canvas.current, { still, cancelled: () => gone });
        if (gone) live?.stop();
        else setMachine(live);
      })
      // Without WebGL the page keeps its plain blue ground and all of its text.
      .catch(() => canvas.current && (canvas.current.hidden = true));
    return () => { gone = true; live?.stop(); };
  }, []);

  useEffect(() => {
    const sections = [...document.querySelectorAll("[data-stop]")];
    const jobs = [...document.querySelectorAll("[data-role]")];
    let current = -1;
    const read = () => {
      const { stop, journey, role } = readScroll(sections, jobs);
      machine?.setScroll(journey, role);
      shadeSides(shade.current, sections, journey);
      const active = Math.round(role);
      if (active !== current) {
        current = active;
        jobs.forEach((j, i) => j.classList.toggle("on", i === active));
      }
      onStop(sections[stop].id);
    };
    // Read the page at most once per frame, however many scroll events arrive.
    let queued = 0;
    const queue = () => { queued ||= requestAnimationFrame(() => { queued = 0; read(); }); };
    read();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [machine, onStop]);

  useEffect(() => machine?.setName(name, codes, greeting), [machine, name, codes, greeting]);
  useEffect(() => machine?.setMessage(message), [machine, message]);
  useEffect(() => machine?.setBits(bits), [machine, bits]);

  return (
    <>
      <canvas ref={canvas} className={machine ? "machine ready" : "machine"} aria-hidden="true" />
      <div ref={shade} className="shade" aria-hidden="true" />
    </>
  );
}
