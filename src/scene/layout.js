// Where each part sits on the circuit board. x runs along the journey.
export const PLACES = {
  top: [0, 0],
  teaching: [36, -5],
  try: [66, 5],
  experience: [104, -4],
  education: [144, 4],
  projects: [176, -5],
  contact: [208, 1],
};

// The eight-line data bus that joins every part, as [x, z] corner points.
export const BUS = [
  [-1, 3], [-1, 8], [3, 12], [14, 12], [31, -5], [44, -5], [50, 1], [54, 10], [80, 10],
  [90, 3], [122, 3], [126, 4], [152, 4], [161, -5], [186, -5], [192, 1], [212, 1],
];

export const ORDER = Object.keys(PLACES);
export const BOARD = { x0: -34, x1: 240, z0: -34, z1: 26 };
