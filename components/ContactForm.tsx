"use client";

import { useState, type FormEvent } from "react";
import { PROJECT_TYPES } from "@/lib/project-types";

// The form collapses once it's sent, which would leave the thank-you message
// above the screen on a phone.
const showOnScreen = (el: HTMLElement | null) =>
  el?.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "center" });

type Status = "idle" | "sending" | "sent" | "error";

export default function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: data.get("name"),
      email: data.get("email"),
      projectType: data.get("projectType") ?? "",
      date: data.get("date"),
      message: data.get("message"),
    };

    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Request failed");
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  };

  const sending = status === "sending";

  if (status === "sent") {
    return (
      <p className="form-success" role="status" ref={showOnScreen}>
        Thanks for reaching out — your message is in, I&apos;ll get back to you soon.
      </p>
    );
  }

  return (
    <form className="contact-form" onSubmit={onSubmit}>
      <div className="form-row">
        <div className="form-field">
          <label htmlFor="cf-name">Name</label>
          <input type="text" id="cf-name" name="name" autoComplete="name" maxLength={100} required disabled={sending} />
        </div>
        <div className="form-field">
          <label htmlFor="cf-email">Email</label>
          <input type="email" id="cf-email" name="email" autoComplete="email" maxLength={100} required disabled={sending} />
        </div>
      </div>
      <fieldset className="form-field form-types" disabled={sending}>
        <legend>What kind of project? <span className="optional">Optional</span></legend>
        <div className="form-chips">
          {PROJECT_TYPES.map((type) => (
            <label key={type}>
              <input type="radio" name="projectType" value={type} />
              <span>{type}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="form-field">
        <label htmlFor="cf-date">When? <span className="optional">Optional</span></label>
        <input type="text" id="cf-date" name="date" placeholder="A date, a month, or not sure yet" maxLength={100} autoComplete="off" disabled={sending} />
      </div>
      <div className="form-field">
        <label htmlFor="cf-message">Message</label>
        <textarea id="cf-message" name="message" rows={5} maxLength={5000} required disabled={sending}></textarea>
      </div>
      <button type="submit" className="btn-primary form-submit" disabled={sending}>
        {sending ? "Sending…" : "Send message"}
      </button>
      {status === "error" && (
        <p className="form-error" role="alert">
          Something went wrong sending that — try again, or email{" "}
          <a href="mailto:contact@seifmoaz.com">contact@seifmoaz.com</a> directly.
        </p>
      )}
    </form>
  );
}
