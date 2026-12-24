import { useEffect, useState } from "react";
import { contactKey, links } from "../content";

// Web3Forms emails each message to the inbox its access key was made for. The key is public by
// design: it can only send to that inbox. Without a key, the form opens WhatsApp instead.
const ENDPOINT = "https://api.web3forms.com/submit";

const EMPTY = { name: "", email: "", message: "" };

export default function Contact({ name, onMessage }) {
  const [form, setForm] = useState(EMPTY);
  // The name typed on the 3D keys at the start fills in the form.
  useEffect(() => setForm((f) => ({ ...f, name })), [name]);
  useEffect(() => onMessage(form.message), [form.message, onMessage]);
  const [status, setStatus] = useState("idle");
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const byEmail = Boolean(contactKey);
  // The visitor's text, ready to pass on by WhatsApp or email.
  const written = encodeURIComponent([form.message, [form.name, form.email].filter(Boolean).join(", ")].join("\n\n"));
  const whatsapp = `${links.whatsapp}?text=${written}`;

  const submit = async (e) => {
    e.preventDefault();
    if (!byEmail) {
      window.open(whatsapp, "_blank", "noopener");
      setStatus("opened");
      return;
    }
    setStatus("sending");
    try {
      const body = new FormData(e.currentTarget);
      body.append("access_key", contactKey);
      body.append("subject", `Portfolio message from ${form.name}`);
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/json" },
        body,
        // A service that hangs counts as failed, so the visitor gets the WhatsApp button.
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message);
      setForm(EMPTY);
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <section data-stop className="right" id="contact">
      <div className="column">
          <h2>Tell me what you’re stuck on</h2>
          <p className="lead">
            Send the topic, the exam board and the exam date if there is one. Parents and schools are
            welcome to write too. Your message appears on the screen as you type it.
          </p>
          <ul className="ways">
            <li><a href={links.whatsapp}>WhatsApp</a><span>+92 300 7920009</span></li>
            <li><a href={`mailto:${links.email}`}>Email</a><span>{links.email}</span></li>
            <li><a href={links.preply}>Preply</a><span>Book a lesson</span></li>
            <li><a href={links.tutorocean}>TutorOcean</a><span>Message to book a session</span></li>
            <li><a href={links.linkedin}>LinkedIn</a><span>in/aftabsadiq1</span></li>
            <li><a href={links.github}>GitHub</a><span>aftab515</span></li>
          </ul>
        <form onSubmit={submit}>
          <label htmlFor="name">Your name</label>
          <input id="name" name="name" autoComplete="name" required value={form.name} onChange={change} />
          {byEmail && <label htmlFor="email">Your email</label>}
          {byEmail && <input id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={change} />}
          <label htmlFor="message">Your message</label>
          <textarea id="message" name="message" rows="6" required value={form.message} onChange={change} />
          {byEmail && <input className="trap" type="checkbox" name="botcheck" tabIndex={-1} aria-hidden="true" />}
          <button className="button primary" type="submit" disabled={status === "sending"}>
            {!byEmail ? "Send on WhatsApp" : status === "sending" ? "Sending message" : "Send message"}
          </button>
          <p role="status">
            {status === "sent" && "Message sent. I’ll reply by email."}
            {status === "opened" && (
              <>WhatsApp has your message ready to send. If it didn’t open, <a href={whatsapp}>open it here</a>.</>
            )}
            {status === "failed" && (
              <>
                The message didn’t send, but your text is still here.
                <a className="button primary" href={whatsapp} target="_blank" rel="noopener">Send it on WhatsApp</a>
                or <a href={`mailto:${links.email}?subject=Lesson&body=${written}`}>send it by email</a>.
              </>
            )}
          </p>
        </form>
      </div>
    </section>
  );
}
