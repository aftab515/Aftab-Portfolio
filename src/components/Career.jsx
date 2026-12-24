import { roles } from "../content";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const label = (date) => (date ? `${MONTHS[date[1] - 1]} ${date[0]}` : "now");

export default function Career() {
  return (
    <section data-stop className="left" id="experience">
      <div className="column">
        <h2>From fixing computers to teaching how they work</h2>
        <p className="lead">
          Each memory chip holds one job. I started in IT support, moved into frontend development
          and have taught Computer Science since 2023.
        </p>
        <ol className="roles">
          {roles.map((role) => (
            <li key={role.org} data-role>
              <p className="dates">{label(role.from)} to {label(role.to)}</p>
              <h3>{role.title}</h3>
              <p className="org">{role.org}. {role.meta}</p>
              <p>{role.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
