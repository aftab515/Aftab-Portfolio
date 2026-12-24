import { useEffect, useState } from "react";
import { links } from "../content";

// FormSubmit emails each message to this address. There is no account, key or mailbox connection:
// it only needs the address to be confirmed once, from the email it sends after the first message.
const ENDPOINT = `https://formsubmit.co/ajax/${links.email}`;

const EMPTY = { name: "", email: "", message: "", _honey: "" };

export default function Contact({ name, onMessage }) {
  const [form, setForm] = useState(EMPTY);
  // The name typed on the 3D keys at the start fills in the form.
  useEffect(() => setForm((f) => ({ ...f, name })), [name]);
  useEffect(() => onMessage(form.message), [form.message, onMessage]);
  const [status, setStatus] = useState("idle");
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          ...form,
          _subject: `Portfolio message from ${form.name}`,
          _template: "table",
        }),
      });
      // A refused message can still come back with status 200, so read the answer too.
      const result = await response.json();
      if (!response.ok || String(result.success) !== "true") throw new Error(result.message);
      setForm(EMPTY);
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  // If sending fails, the visitor can still pass on what they wrote.
  const written = encodeURIComponent(`${form.message}\n\n${form.name}, ${form.email}`);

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
          <label htmlFor="email">Your email</label>
          <input id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={change} />
          <label htmlFor="message">Your message</label>
          <textarea id="message" name="message" rows="6" required value={form.message} onChange={change} />
          <input className="trap" name="_honey" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form._honey} onChange={change} />
          <button className="button primary" type="submit" disabled={status === "sending"}>
            {status === "sending" ? "Sending message" : "Send message"}
          </button>
          <p role="status">
            {status === "sent" && "Message sent. I’ll reply by email."}
            {status === "failed" && (
              <>
                The message didn’t send. Your text is still here, so you can send it
                by <a href={`${links.whatsapp}?text=${written}`}>WhatsApp</a> or <a href={`mailto:${links.email}?subject=Lesson&body=${written}`}>email</a> instead.
              </>
            )}
          </p>
        </form>
      </div>
    </section>
  );
}
