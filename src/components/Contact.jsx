import { useEffect, useState } from "react";
import emailjs from "@emailjs/browser";
import { links } from "../content";

// EmailJS public identifiers. They are designed to be used in the browser.
const SERVICE = "service_9o0n56s";
const TEMPLATE = "template_4x9yqab";
const PUBLIC_KEY = "MQvf5zrhZRk09vYMK";

const EMPTY = { name: "", email: "", message: "" };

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
      await emailjs.send(
        SERVICE,
        TEMPLATE,
        {
          from_name: form.name,
          to_name: "Aftab",
          from_email: form.email,
          to_email: links.email,
          message: form.message,
        },
        { publicKey: PUBLIC_KEY }
      );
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
          <label htmlFor="email">Your email</label>
          <input id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={change} />
          <label htmlFor="message">Your message</label>
          <textarea id="message" name="message" rows="6" required value={form.message} onChange={change} />
          <button className="button primary" type="submit" disabled={status === "sending"}>
            {status === "sending" ? "Sending message" : "Send message"}
          </button>
          <p role="status">
            {status === "sent" && "Message sent. I’ll reply by email."}
            {status === "failed" && `The message didn’t send. Please email ${links.email} instead.`}
          </p>
        </form>
      </div>
    </section>
  );
}
