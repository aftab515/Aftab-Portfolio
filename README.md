# Aftab Sadiq, portfolio

The portfolio of Aftab Sadiq, Computer Science teacher and tutor.
See it live at [aftabsadiq-portfolio.vercel.app](https://aftabsadiq-portfolio.vercel.app/).

![The opening screen: ivory 3D keys spelling HELLO on a midnight blue circuit board](docs/preview.jpg)

The site is a trip through the inside of a computer. Visitors type their name on 3D keys, and
its letters travel along an eight-line bus as real ASCII bits. Scrolling follows them across
the board:

| Stop | What it shows |
| --- | --- |
| Keyboard | Introduction and the visitor's name |
| Processor | About, lessons and subjects |
| 8 bit register | Binary and logic gate exercises that drive the red lights |
| Memory | Experience, with one chip for each job |
| Disk | Education, training and certificates |
| Graphics card | Projects and skills |
| Screen | Contact form, with the message appearing on the monitor as it is typed |

## Free notes

[/notes](https://aftabsadiq-portfolio.vercel.app/notes) is the Learn CS with Aftab page: 96 one-page
O Level Computer Science notes to read or download, by topic, by chapter or all at once. The PDFs
sit in `public/notes`, and the page builds its list from `src/notes.js`. The search also looks
through the words inside each note, which are kept in `src/notes-words.json`.

Captions can link straight to a note by its number (`/notes#33`) or to a chapter (`/notes#chapter-3`),
so keep the numbers and the address as they are.

## Run it

You need Node.js 22.

```bash
npm install
npm run dev
```

`npm run build` writes the site to `dist`. Vercel builds and publishes every push to `master`.

## Change it

- `src/content.js` holds most of the text, with the dates, certificates, projects, skills and links.
- `src/App.jsx` and `src/components` hold the page sections and their headings.
- `src/index.css` holds the page colours and layout.
- `src/components/Machine.jsx` turns the scroll position into a point on the journey.
- `src/scene/layout.js` sets where each part sits on the board and the route of the bus.
- `src/scene/board.js` draws the circuit board, and `src/scene/parts.js` draws the seven parts.
- `src/scene/machine.js` holds the camera, the lights and the drawing loop.

The 3D view is built with three.js. It lowers its resolution on slower computers and stays still
for visitors who ask for reduced motion. Without WebGL, all of the text still works.

The contact form opens WhatsApp with the message filled in. To receive messages by email instead, get a free access key from [Web3Forms](https://web3forms.com) and put it in `contactKey` in `src/content.js`.
