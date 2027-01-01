import { useCallback, useMemo, useState } from "react";
import { about, certificates, clientWork, education, lessons, links, practice, projects, skills, subjects, training } from "./content";
import Machine from "./components/Machine";
import Lab from "./components/Lab";
import Career from "./components/Career";
import Contact from "./components/Contact";

const STOPS = [
  ["teaching", "About"],
  ["try", "Try it"],
  ["experience", "Experience"],
  ["education", "Education"],
  ["projects", "Projects"],
  ["contact", "Contact"],
];

export default function App() {
  const [typed, setTyped] = useState("");
  const [bits, setBits] = useState(65);
  const [message, setMessage] = useState("");
  const [stop, setStop] = useState("top");

  // The keys hold capital letters only, because those are the codes the bus carries.
  const letters = typed.normalize("NFD").replace(/[^a-z]/gi, "").toUpperCase().slice(0, 10);
  const name = letters || "HELLO";
  const codes = useMemo(() => [...name].map((c) => c.charCodeAt(0)), [name]);
  const greeting = letters && letters[0] + letters.slice(1).toLowerCase();

  const type = (e) => {
    setTyped(e.target.value);
    const last = e.target.value.replace(/[^a-z]/gi, "").slice(-1).toUpperCase();
    if (last) setBits(last.charCodeAt(0));
  };
  const go = useCallback((e) => {
    e.preventDefault();
    document.activeElement?.blur();
    document.getElementById("teaching").scrollIntoView();
  }, []);

  return (
    <>
      <Machine name={name} greeting={greeting} codes={codes} bits={bits} message={message} onStop={setStop} />
      <nav aria-label="Main">
        <a className="name" href="#top">Aftab Sadiq</a>
        <div>
          <a className="notes-tab" href={links.learnCs}>Learn CS with Aftab</a>
          {STOPS.map(([id, title]) => (
            <a key={id} href={`#${id}`} aria-current={stop === id ? "true" : undefined}>{title}</a>
          ))}
        </div>
      </nav>
      <main>
        <header data-stop className="left hero" id="top">
          <div className="column">
            <h1>Computer Science, taught from the inside.</h1>
            <p className="lead">
              I’m Aftab Sadiq, a Computer Science teacher at The City School in Faisalabad. I teach
              students to build, not just pass.
            </p>
            <form className="start" onSubmit={go}>
              <label htmlFor="visitor">Type your first name and follow it through the machine</label>
              <div>
                <input
                  id="visitor" value={typed} onChange={type} maxLength="24"
                  autoComplete="given-name" spellCheck="false" placeholder="Hello"
                />
                <button className="button" type="submit">Send it</button>
              </div>
              <p className="code" aria-live="polite">
                {typed.trim() && !letters
                  ? "Please use English letters, because the keys only have A to Z."
                  : <>{name[name.length - 1]} is {codes[codes.length - 1]}, which the computer stores as <b>{codes[codes.length - 1].toString(2).padStart(8, "0")}</b></>}
              </p>
            </form>
          </div>
        </header>

        <section data-stop className="left" id="teaching">
          <div className="column">
            <h2>The processor does the thinking. I teach how.</h2>
            {about.map((text) => <p key={text}>{text}</p>)}
            <p>{practice.before}<a href={links.learnCs}>{practice.name}</a>{practice.after}</p>
            <p>{lessons}</p>
            <p className="actions">
              <a className="button" href={links.preply}>Book a lesson on Preply</a>
              <a className="button plain" href={links.whatsapp}>Message me on WhatsApp</a>
            </p>
            <p>
              Studying for O Levels? My 96 Computer Science notes are{" "}
              <a href="./notes/">free to read and download</a>.
            </p>
            <h3 className="sub">What I can help you with</h3>
            <dl className="subjects">
              {subjects.map((s) => (
                <div key={s.title}><dt>{s.title}</dt><dd>{s.text}</dd></div>
              ))}
            </dl>
            <figure>
              <blockquote>“He explained every concept clearly and gave real-life examples that helped a lot.”</blockquote>
              <figcaption>
                Muhammad, on learning Theory of Automata. Rated 5.0 on TutorOcean.{" "}
                <a href={links.tutorocean}>Read both student reviews</a>
              </figcaption>
            </figure>
          </div>
        </section>

        <Lab value={bits} setValue={setBits} />
        <Career />

        <section data-stop className="right" id="education">
          <div className="column">
            <h2>What I’ve stored so far</h2>
            {education.map((item) => (
              <article className="degree" key={item.title}>
                <p className="figure">{item.figure}<span>{item.unit}</span></p>
                <h3>{item.title}</h3>
                <p className="org">{item.org}, {item.dates}</p>
                <p>{item.text}</p>
              </article>
            ))}
            <p>{training}</p>
            <h3 className="sub">Twelve certificates you can check</h3>
            <ul className="certificates">
              {certificates.map((item) => (
                <li key={item.title}>
                  <a href={item.href}>{item.title}</a>
                  <span>{item.by}, {item.date}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section data-stop className="left" id="projects">
          <div className="column">
            {clientWork.skills.length > 0 && (
              <div className="client-work">
                <h2>What I’m doing for clients now</h2>
                {clientWork.intro && <p>{clientWork.intro}</p>}
                <dl className="subjects">
                  {clientWork.skills.map((s) => (
                    <div key={s.title}><dt>{s.title}</dt><dd>{s.text}</dd></div>
                  ))}
                </dl>
                <ul className="agencies">
                  {clientWork.agencies.map((a) => (
                    <li key={a.name}><a href={a.href}>{a.name}</a> {a.text}</li>
                  ))}
                </ul>
              </div>
            )}
            <h2>Things I’ve built</h2>
            <ul className="projects">
              {projects.map((project) => (
                <li key={project.title}>
                  <h3><a href={project.href}>{project.title}</a></h3>
                  <p>{project.text}</p>
                  <p className="org">{project.stack.join(", ")}</p>
                </li>
              ))}
            </ul>
            <h3 className="sub">What I work with</h3>
            <dl className="skills">
              {skills.map((group) => (
                <div key={group.title}><dt>{group.title}</dt><dd>{group.list.join(", ")}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <Contact name={greeting} onMessage={setMessage} />
      </main>
      <footer>
        <p>Aftab Sadiq, Faisalabad, Pakistan</p>
        <a href="#top">Back to the keyboard</a>
      </footer>
    </>
  );
}
