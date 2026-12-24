import { roles } from "../content";

const START = 2010;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const label = (date) => (date ? `${MONTHS[date[1] - 1]} ${date[0]}` : "now");

export default function Career() {
  const today = new Date();
  const now = [today.getFullYear(), today.getMonth() + 1];
  const span = now[0] + now[1] / 12 - START;
  const at = ([year, month], end) => ((year + (month - (end ? 0 : 1)) / 12 - START) / span) * 100;
  const ticks = [2010, 2015, 2020, 2025];

  return (
    <section className="career" id="experience">
      <div className="wrap">
        <h2>From fixing computers to teaching how they work</h2>
        <p className="lead">
          I started in IT support, moved into frontend development and have taught Computer Science
          since 2023. Students get answers that come from doing the job.
        </p>
        <div className="scale" aria-hidden="true">
          {ticks.map((year) => (
            <span key={year} style={{ left: `${((year - START) / span) * 100}%` }}>{year}</span>
          ))}
        </div>
        <ol>
          {roles.map((role) => {
            const left = at(role.from);
            const right = at(role.to ?? now, true);
            return (
              <li key={role.org}>
                <div>
                  <h3>{role.title}</h3>
                  <p className="org">{role.org}</p>
                </div>
                <p className="about-role">{role.text}</p>
                <div className="when">
                  <p>{label(role.from)} to {label(role.to)}<span>{role.meta}</span></p>
                  <div className="track">
                    <i data-kind={role.kind} style={{ left: `${left}%`, width: `${Math.max(right - left, 1.5)}%` }} />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
