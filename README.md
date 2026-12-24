# Aftab Sadiq, portfolio

The portfolio of Aftab Sadiq, Computer Science teacher and tutor. The first screen is a
working lesson: a 3D bubble sort in step with Cambridge-style pseudocode and a trace table.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes the site to `dist`.

## Change it

- `src/content.js` holds the text, dates, certificates, projects and links.
- `src/lib/bubbleSort.js` holds the pseudocode and records each step of the sort.
- `src/components/SortScene.jsx` draws the bars with three.js. `FlatBars.jsx` replaces it when WebGL is not available.
- `src/index.css` holds the colours and layout.

The contact form sends through EmailJS. Its public IDs are in `src/components/Contact.jsx`.
