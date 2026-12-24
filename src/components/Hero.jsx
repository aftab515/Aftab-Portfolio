import { Component, Suspense, lazy, useEffect, useMemo, useState } from "react";
import { links } from "../content";
import { pseudocode, recordBubbleSort, shuffledItems } from "../lib/bubbleSort";
import FlatBars from "./FlatBars";

const SortScene = lazy(() => import("./SortScene"));

const FIRST_LIST = [62, 27, 88, 45, 13, 71, 36].map((value, id) => ({ id, value }));
const prefersStill = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function hasWebGL() {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function describe(step) {
  const { kind, row, list, at, pass, swaps } = step;
  if (kind === "start") return "Seven numbers, out of order. Press play or take one step.";
  if (kind === "compare")
    return row.swap
      ? `${row.a} is greater than ${row.b}, so they need to swap.`
      : `${row.a} is not greater than ${row.b}, so they stay.`;
  if (kind === "swap") return `Swapped. ${list[at + 1].value} moves one place right.`;
  if (kind === "pass") return `Pass ${pass} is finished. The end of the list is in place.`;
  return `Sorted in ${pass} passes and ${swaps} swaps.`;
}

export default function Hero() {
  const [still] = useState(prefersStill);
  const [webgl] = useState(hasWebGL);
  const [items, setItems] = useState(FIRST_LIST);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(!still);

  const steps = useMemo(() => recordBubbleSort(items), [items]);
  const step = steps[position];
  const done = position === steps.length - 1;
  const rows = steps.slice(0, position + 1).filter((s) => s.row).map((s) => s.row);
  const recent = rows.slice(-5);

  useEffect(() => {
    if (!playing || done) return undefined;
    const timer = setTimeout(() => setPosition((p) => p + 1), step.kind === "pass" ? 1300 : 950);
    return () => clearTimeout(timer);
  }, [playing, done, position, step.kind]);

  const shuffle = () => {
    setItems(shuffledItems(FIRST_LIST.length));
    setPosition(0);
    setPlaying(!still);
  };
  const toggle = () => {
    if (done) setPosition(0);
    setPlaying(done || !playing);
  };
  const move = (by) => {
    setPlaying(false);
    setPosition((p) => Math.min(Math.max(p + by, 0), steps.length - 1));
  };

  const flat = <FlatBars step={step} />;

  return (
    <header className="hero" id="top">
      <div className="hero-top wrap">
        <div className="hero-copy">
          <h1>I teach students to build, not just pass.</h1>
          <p>
            I’m Aftab Sadiq, a Computer Science teacher at The City School in Faisalabad.
            Through LearnCSwithAftab I tutor students from Grade 9 to university, in English and Urdu.
          </p>
          <div className="actions">
            <a className="button primary" href={links.preply}>Book a lesson on Preply</a>
            <a className="button" href={links.whatsapp}>Message me on WhatsApp</a>
          </div>
        </div>
        <div className="stage" role="img" aria-label={`Bar chart of the list ${step.list.map((i) => i.value).join(", ")}`}>
          {webgl ? (
            <SceneBoundary fallback={flat}>
              <Suspense fallback={flat}>
                <SortScene step={step} still={still} />
              </Suspense>
            </SceneBoundary>
          ) : (
            flat
          )}
        </div>
      </div>

      <section className="lesson wrap" aria-label="Bubble sort, step by step">
        <div className="lesson-bar">
          <p aria-live={playing ? "off" : "polite"}>{describe(step)}</p>
          <div className="controls">
            <button type="button" onClick={() => move(-1)} disabled={position === 0}>Back</button>
            <button type="button" className="play" onClick={toggle}>
              {done ? "Replay" : playing ? "Pause" : "Play"}
            </button>
            <button type="button" onClick={() => move(1)} disabled={done}>Step</button>
            <button type="button" onClick={shuffle}>New numbers</button>
          </div>
        </div>
        <div className="lesson-body">
          <div>
            <h2>Bubble sort in pseudocode</h2>
            <pre>
              {pseudocode.map((line, index) => (
                <code key={line} className={step.lines.includes(index) ? "on" : undefined}>
                  {line}
                </code>
              ))}
            </pre>
          </div>
          <div>
            <h2>Trace table</h2>
            <table>
              <thead>
                <tr><th>Pass</th><th>i</th><th>List[i]</th><th>List[i+1]</th><th>Swap?</th></tr>
              </thead>
              <tbody>
                {Array.from({ length: 5 }, (_, slot) => {
                  const row = recent[slot];
                  const key = row ? `${row.pass}-${row.i}` : `empty-${slot}`;
                  return row ? (
                    <tr key={key} className={slot === recent.length - 1 ? "on" : undefined}>
                      <td>{row.pass}</td><td>{row.i}</td><td>{row.a}</td><td>{row.b}</td>
                      <td>{row.swap ? "TRUE" : "FALSE"}</td>
                    </tr>
                  ) : (
                    <tr key={key} aria-hidden="true"><td>&nbsp;</td><td /><td /><td /><td /></tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </header>
  );
}
