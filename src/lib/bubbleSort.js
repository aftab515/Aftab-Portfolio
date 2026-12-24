// Cambridge-style pseudocode. `line` in each step points into this array.
export const pseudocode = [
  "REPEAT",
  "  Swapped ← FALSE",
  "  FOR i ← 1 TO Last - 1",
  "    IF List[i] > List[i + 1] THEN",
  "      Temp ← List[i]",
  "      List[i] ← List[i + 1]",
  "      List[i + 1] ← Temp",
  "      Swapped ← TRUE",
  "    ENDIF",
  "  NEXT i",
  "  Last ← Last - 1",
  "UNTIL NOT Swapped",
];

/**
 * Record every comparison and swap of a bubble sort.
 * Items are { id, value } so that a view can follow each bar as it moves.
 */
export function recordBubbleSort(items) {
  const list = [...items];
  const steps = [];
  let last = list.length;
  let pass = 0;
  let swapped;
  let swaps = 0;

  const push = (step) =>
    steps.push({ list: [...list], last, pass, swaps, ...step });

  push({ kind: "start", lines: [0], at: null });
  do {
    swapped = false;
    pass += 1;
    for (let i = 0; i < last - 1; i++) {
      const row = { pass, i: i + 1, a: list[i].value, b: list[i + 1].value };
      const willSwap = row.a > row.b;
      push({ kind: "compare", lines: [3], at: i, row: { ...row, swap: willSwap } });
      if (willSwap) {
        [list[i], list[i + 1]] = [list[i + 1], list[i]];
        swapped = true;
        swaps += 1;
        push({ kind: "swap", lines: [4, 5, 6, 7], at: i });
      }
    }
    last -= 1;
    push({ kind: "pass", lines: [10, 11], at: null });
  } while (swapped);
  push({ kind: "done", lines: [], at: null, last: 0 });
  return steps;
}

export function shuffledItems(count = 7) {
  const values = new Set();
  while (values.size < count) values.add(10 + Math.floor(Math.random() * 90));
  return [...values].map((value, id) => ({ id, value }));
}
