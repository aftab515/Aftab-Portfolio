import { certificates, education, lessons, links, projects, skills, subjects, training } from "./content";
import Hero from "./components/Hero";
import Lab from "./components/Lab";
import Career from "./components/Career";
import Contact from "./components/Contact";

export default function App() {
  return (
    <>
      <nav aria-label="Main">
        <div className="wrap">
          <a className="name" href="#top">Aftab Sadiq</a>
          <div>
            <a href="#teaching">Teaching</a>
            <a href="#experience">Experience</a>
            <a href="#projects">Projects</a>
            <a href="#contact">Contact</a>
          </div>
        </div>
      </nav>
      <Hero />
      <main>
        <section className="teaching" id="teaching">
          <div className="wrap">
            <h2>What I can help you with</h2>
            <div className="subjects">
              {subjects.map((subject) => (
                <article key={subject.title}>
                  <h3>{subject.title}</h3>
                  <p>{subject.text}</p>
                </article>
              ))}
            </div>
            <p className="skills"><strong>Lessons</strong> {lessons}</p>
            <p className="skills"><strong>Skills</strong> {skills}</p>
            <figure>
              <p className="score">5.0</p>
              <div>
                <blockquote>“He explained every concept clearly and gave real-life examples that helped a lot.”</blockquote>
                <figcaption>
                  Muhammad, on learning Theory of Automata.{" "}
                  <a href={links.tutorocean}>Read both student reviews on TutorOcean</a>
                </figcaption>
              </div>
            </figure>
          </div>
        </section>
        <Lab />
        <Career />
        <section className="education" id="education">
          <div className="wrap">
            <h2>Still a student myself</h2>
            <div className="degrees">
              {education.map((item) => (
                <article key={item.title}>
                  <p className="figure">{item.figure}<span>{item.unit}</span></p>
                  <h3>{item.title}</h3>
                  <p className="org">{item.org}, {item.dates}</p>
                  <p>{item.text}</p>
                </article>
              ))}
            </div>
            <p className="training">{training}</p>
            <h3 className="sub">Certificates you can check</h3>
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
        <section className="projects" id="projects">
          <div className="wrap">
            <h2>Things I’ve built</h2>
            <ul>
              {projects.map((project) => (
                <li key={project.title}>
                  <a href={project.href}>{project.title}</a>
                  <p>{project.text}</p>
                  <span>{project.stack}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <Contact />
      </main>
      <footer>
        <div className="wrap">
          <p>Aftab Sadiq, Faisalabad, Pakistan</p>
          <a href="#top">Back to the bubble sort</a>
        </div>
      </footer>
    </>
  );
}
