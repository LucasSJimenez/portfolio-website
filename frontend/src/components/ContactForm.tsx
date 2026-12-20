"use client";

import { useState, type FormEvent } from "react";
import { sendContact } from "@/lib/api";
import type { ContactMessage } from "@/lib/types";
import styles from "./ContactForm.module.css";

export const MESSAGE_MAX_LENGTH = 5000;

type FieldName = keyof ContactMessage;
type FieldErrors = Partial<Record<FieldName, string>>;
type Banner = { kind: "success" | "error"; text: string } | null;

const EMPTY: ContactMessage = { name: "", email: "", message: "" };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values: ContactMessage): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.name.trim()) errors.name = "Please enter your name.";
  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }
  if (!values.message.trim()) errors.message = "Please enter a message.";
  return errors;
}

function retryText(seconds: number | null): string {
  if (seconds === null) return "Too many messages sent. Please try again later.";
  const minutes = Math.ceil(seconds / 60);
  const wait = seconds < 60 ? `${seconds} second${seconds === 1 ? "" : "s"}` : `${minutes} minute${minutes === 1 ? "" : "s"}`;
  return `Too many messages sent. Please try again in about ${wait}.`;
}

export default function ContactForm() {
  const [values, setValues] = useState<ContactMessage>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [banner, setBanner] = useState<Banner>(null);
  const [sending, setSending] = useState(false);

  function update(field: FieldName, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setBanner(null);
    const clientErrors = validate(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSending(true);
    const result = await sendContact({
      name: values.name.trim(),
      email: values.email.trim(),
      message: values.message,
    });
    setSending(false);

    switch (result.status) {
      case "sent":
        setValues(EMPTY);
        setErrors({});
        setBanner({ kind: "success", text: "Thanks! Your message has been sent." });
        break;
      case "validation_error": {
        const fieldErrors: FieldErrors = {};
        for (const field of ["name", "email", "message"] as const) {
          const text = result.errors[field];
          if (text) fieldErrors[field] = text;
        }
        setErrors(fieldErrors);
        if (Object.keys(fieldErrors).length === 0) {
          setBanner({ kind: "error", text: "Your message could not be validated. Please check the form." });
        }
        break;
      }
      case "rate_limited":
        setBanner({ kind: "error", text: retryText(result.retryAfterSeconds) });
        break;
      case "delivery_failed":
        setBanner({
          kind: "error",
          text: "Your message could not be delivered. Please try again later.",
        });
        break;
      default:
        setBanner({ kind: "error", text: "Something went wrong. Please try again." });
    }
  }

  const fieldProps = (field: FieldName) => ({
    id: `contact-${field}`,
    name: field,
    value: values[field],
    onChange: (e: { target: { value: string } }) => update(field, e.target.value),
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `contact-${field}-error` : undefined,
  });

  const error = (field: FieldName) =>
    errors[field] ? (
      <p id={`contact-${field}-error`} className={styles.error}>
        {errors[field]}
      </p>
    ) : null;

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.field}>
        <label htmlFor="contact-name">Name</label>
        <input type="text" autoComplete="name" {...fieldProps("name")} />
        {error("name")}
      </div>
      <div className={styles.field}>
        <label htmlFor="contact-email">Email</label>
        <input type="email" autoComplete="email" {...fieldProps("email")} />
        {error("email")}
      </div>
      <div className={styles.field}>
        <label htmlFor="contact-message">Message</label>
        <textarea rows={8} maxLength={MESSAGE_MAX_LENGTH} {...fieldProps("message")} />
        <p className={styles.count}>
          {values.message.length} / {MESSAGE_MAX_LENGTH}
        </p>
        {error("message")}
      </div>
      <button type="submit" className={styles.submit} disabled={sending}>
        {sending ? "Sending…" : "Send message"}
      </button>
      <div role="status">
        {banner?.kind === "success" && <p className={styles.success}>{banner.text}</p>}
      </div>
      <div role="alert">
        {banner?.kind === "error" && <p className={styles.bannerError}>{banner.text}</p>}
      </div>
    </form>
  );
}
