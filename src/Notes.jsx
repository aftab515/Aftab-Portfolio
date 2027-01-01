import { useEffect, useMemo, useState } from "react";
import { links } from "./content";
import { allNotes, chapters } from "./notes";
import words from "./notes-words.json";

// "../notes/" finds the PDFs whether the address ends in /notes or /notes/.
const file = (name) => `../notes/${name}`;
const total = chapters.reduce((sum, c) => sum + c.notes.length, 0);
const papers = [
  { number: 1, title: "Computer systems" },
  { number: 2, title: "Algorithms, programming and logic" },
];
const tidy = (text) => text.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const index = Object.fromEntries(
  chapters.flatMap((c) => c.notes.map((n) => [n.no, ` ${tidy(`${n.title} ${c.title}`)} ${words[n.no]}`]))
);

export default function Notes() {
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState(null);
  const asked = tidy(search);

  const shown = useMemo(() => {
    const parts = asked.split(" ").filter(Boolean);
    return chapters
      .map((c) => ({ ...c, found: c.notes.filter((n) => parts.every((p) => index[n.no].includes(` ${p}`))) }))
      .filter((c) => c.found.length > 0);
  }, [asked]);
  const count = shown.reduce((sum, c) => sum + c.found.length, 0);

  // Video captions link straight to a note (/notes#33) or a chapter (/notes#chapter-3).
  useEffect(() => {
    const jump = (behavior) => {
      const id = location.hash.slice(1);
      setPicked(id);
      if (id) document.getElementById(id)?.scrollIntoView({ behavior });
    };
    const follow = () => jump("auto");
    // Someone arriving from a caption lands on the note at once, without scrolling past the rest.
    document.fonts.ready.then(() => jump("instant"));
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);

  return (
    <>
      <nav aria-label="Main">
        <a className="name" href="../">Aftab Sadiq</a>
        <div>
          <a className="notes-tab" href={links.learnCs}>Learn CS with Aftab</a>
          <a href="../#teaching">About</a>
          <a href="../#try">Try it</a>
          <a href="../#experience">Experience</a>
          <a href="../#education">Education</a>
          <a href="../#projects">Projects</a>
          <a href="../#contact">Contact</a>
        </div>
      </nav>
      <main className="notes" id="top">
        <header>
          <div>
            <h1>Learn CS with Aftab</h1>
            <p className="course">O Level Computer Science notes, free to download</p>
            <p className="lead">
              {total} one-page notes for the whole Cambridge 2210 syllabus. Each one has the key idea,
              the common mistakes, and questions to try with their answers.
            </p>
            <p className="actions">
              <a className="button" href={file(allNotes)} download>Download all {total} notes</a>
              <a className="button plain" href="#chapters">Choose a chapter</a>
            </p>
            <p className="hint">One PDF, {total} pages, 4 MB</p>
          </div>
          <div className="pages" aria-hidden="true">
            <img src={file("page-gates.webp")} alt="" width="744" height="1053" />
            <img src={file("page-trace.webp")} alt="" width="744" height="1053" />
            <img src={file("page-ram.webp")} alt="" width="744" height="1053" />
          </div>
        </header>

        <section className="finder" id="chapters" aria-label="Find a note">
          <div>
            <label htmlFor="search">Find a topic</label>
            <input
              id="search" type="search" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Try binary, router or arrays" autoComplete="off"
            />
            <p className="hint" role="status">
              {asked && (count ? `${count} ${count === 1 ? "note" : "notes"} found` : "")}
            </p>
          </div>
          {!asked && papers.map((paper) => (
            <div key={paper.number}>
              <h2>Paper {paper.number} <span>{paper.title}</span></h2>
              <ol>
                {chapters.filter((c) => c.paper === paper.number).map((c) => (
                  <li key={c.number}><a href={`#chapter-${c.number}`}><b>{c.number}</b>{c.title}</a></li>
                ))}
              </ol>
            </div>
          ))}
        </section>

        {asked && !count && (
          <p className="none">
            No note mentions “{search.trim()}”. Try a shorter word, or{" "}
            <button type="button" onClick={() => setSearch("")}>show all the notes</button>.
          </p>
        )}

        {shown.map((c) => (
          <section className="chapter" key={c.number} id={`chapter-${c.number}`} aria-labelledby={`title-${c.number}`}>
            <div className="heading">
              <p>Chapter {c.number}</p>
              <h2 id={`title-${c.number}`}>{c.title}</h2>
              <a className="button plain" href={file(c.file)} download>
                Download chapter {c.number}
              </a>
              <p className="hint">One PDF, {c.notes.length} pages</p>
            </div>
            <ul>
              {c.found.map((n) => (
                <li key={n.no} id={String(n.no)} className={picked === String(n.no) ? "picked" : undefined}>
                  <a className="read" href={file(n.file)} target="_blank" rel="noopener">
                    <span className="topic">{n.topic}</span>{n.title}
                  </a>
                  <a className="save" href={file(n.file)} download aria-label={`Download ${n.title}`}>Download</a>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="help">
          <h2>Stuck on a topic?</h2>
          <p>I teach O Level Computer Science online, in English and Urdu. Send me your question, or book a lesson and we’ll work through it together.</p>
          <p className="actions">
            <a className="button" href={links.whatsapp}>Message me on WhatsApp</a>
            <a className="button plain" href={links.preply}>Book a lesson on Preply</a>
          </p>
        </section>
      </main>
      <footer>
        <p>Original notes and questions by Learn CS with Aftab. Not produced or endorsed by Cambridge International.</p>
        <a href="#top">Back to the top</a>
      </footer>
    </>
  );
}
