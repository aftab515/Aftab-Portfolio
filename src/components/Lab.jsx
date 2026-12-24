import { useState } from "react";

const PLACES = [128, 64, 32, 16, 8, 4, 2, 1];
const GATES = {
  AND: (a, b) => a && b,
  OR: (a, b) => a || b,
  NAND: (a, b) => !(a && b),
  NOR: (a, b) => !(a || b),
  XOR: (a, b) => a !== b,
};
const ROWS = [[0, 0], [0, 1], [1, 0], [1, 1]];

function character(value) {
  if (value === 32) return "space";
  return value > 32 && value < 127 ? String.fromCharCode(value) : "not printable";
}

function Register({ value, setValue }) {
  return (
    <article className="exercise">
      <h3>Flip the bits</h3>
      <p>These switches drive the red lights on the board. Each is worth the number above it. Can you make the letter Z?</p>
      <div className="bits">
        {PLACES.map((place) => {
          const on = Boolean(value & place);
          return (
            <div key={place}>
              <span>{place}</span>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`Bit worth ${place}`}
                onClick={() => setValue(value ^ place)}
              >
                {on ? 1 : 0}
              </button>
            </div>
          );
        })}
      </div>
      <dl className="readout">
        <div><dt>Denary</dt><dd>{value}</dd></div>
        <div><dt>Hexadecimal</dt><dd>{value.toString(16).toUpperCase().padStart(2, "0")}</dd></div>
        <div className={value === 90 ? "correct" : undefined}>
          <dt>ASCII</dt><dd>{character(value)}</dd>
        </div>
      </dl>
    </article>
  );
}

function Gates() {
  const [name, setName] = useState("XOR");
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  const out = GATES[name](a, b);
  return (
    <article className="exercise">
      <h3>Test a logic gate</h3>
      <p>Choose a gate, switch the inputs and find the matching row in its truth table.</p>
      <div className="choices" role="group" aria-label="Gate">
        {Object.keys(GATES).map((gate) => (
          <button key={gate} type="button" aria-pressed={gate === name} onClick={() => setName(gate)}>
            {gate}
          </button>
        ))}
      </div>
      <div className="gate">
        <div className="wires">
          <button type="button" aria-pressed={a} onClick={() => setA(!a)}>A = {a ? 1 : 0}</button>
          <button type="button" aria-pressed={b} onClick={() => setB(!b)}>B = {b ? 1 : 0}</button>
        </div>
        <output className={out ? "lit" : undefined}>{out ? 1 : 0}<small>{name}</small></output>
        <table>
          <thead><tr><th>A</th><th>B</th><th>Out</th></tr></thead>
          <tbody>
            {ROWS.map(([x, y]) => (
              <tr key={`${x}${y}`} className={x === Number(a) && y === Number(b) ? "on" : undefined}>
                <td>{x}</td><td>{y}</td><td>{Number(GATES[name](Boolean(x), Boolean(y)))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

export default function Lab({ value, setValue }) {
  return (
    <section data-stop className="right" id="try">
      <div className="column">
        <h2>Now you control the bits</h2>
        <Register value={value} setValue={setValue} />
        <Gates />
      </div>
    </section>
  );
}
