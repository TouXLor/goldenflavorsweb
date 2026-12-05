import { useEffect, useRef, useState, type FormEvent } from "react";
import emailjs from "@emailjs/browser";
import { Facebook, Mail, Phone } from "lucide-react";
import { INFO } from "../data/info";
import { Logo } from "./Nav";

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
const MIN_MESSAGE_LENGTH = 150;
const SUCCESS_DISPLAY_MS = 3_000;

type FieldErrors = {
  name?: string;
  email?: string;
  message?: string;
};

type FieldName = keyof FieldErrors;

function getFieldError(field: FieldName, value: string) {
  const trimmedValue = value.trim();

  if (field === "name" && !/^\S+(?:\s+\S+)+$/.test(trimmedValue)) {
    return "Enter your first and last name";
  }
  if (field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedValue)) {
    return "Enter a valid email address";
  }
  if (field === "message" && trimmedValue.length < MIN_MESSAGE_LENGTH) {
    return "Minimum 150 characters";
  }
}

export function Footer() {
  const [status, setStatus] = useState<"idle" | "sending" | "success">("idle");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [messageLength, setMessageLength] = useState(0);
  const [submitError, setSubmitError] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const updateFieldError = (field: FieldName, value: string) => {
    setErrors((current) => ({
      ...current,
      [field]: getFieldError(field, value),
    }));
    setSubmitError(false);
  };

  useEffect(() => {
    if (status !== "success") return;

    const timeoutId = window.setTimeout(() => {
      formRef.current?.reset();
      setMessageLength(0);
      setStatus("idle");
    }, SUCCESS_DISPLAY_MS);
    return () => window.clearTimeout(timeoutId);
  }, [status]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;

    if (form.querySelector<HTMLInputElement>('[name="website"]')?.value) return;

    const nameField = form.querySelector<HTMLInputElement>("#name");
    const emailField = form.querySelector<HTMLInputElement>("#email");
    const messageField = form.querySelector<HTMLTextAreaElement>("#message");
    if (!nameField || !emailField || !messageField) return;

    const name = nameField.value.trim();
    const email = emailField.value.trim();
    const message = messageField.value.trim();
    nameField.value = name;
    emailField.value = email;
    messageField.value = message;
    setMessageLength(message.length);
    setSubmitError(false);

    const nextErrors: FieldErrors = {
      name: getFieldError("name", name),
      email: getFieldError("email", email),
      message: getFieldError("message", message),
    };

    setErrors(nextErrors);
    if (nextErrors.name) {
      nameField.focus();
      return;
    }
    if (nextErrors.email) {
      emailField.focus();
      return;
    }
    if (nextErrors.message) {
      messageField.focus();
      return;
    }

    if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
      setSubmitError(true);
      return;
    }

    const timeField = form.querySelector<HTMLInputElement>('[name="time"]');
    if (timeField) timeField.value = new Date().toLocaleString();

    setStatus("sending");
    let sent = false;
    try {
      await emailjs.sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, form, {
        publicKey: EMAILJS_PUBLIC_KEY,
      });
      sent = true;
    } catch {
      setSubmitError(true);
    } finally {
      setStatus(sent ? "success" : "idle");
    }
  };

  return (
    <footer id="contact" className="footer dark">
      <div className="footer__grid">
        <div className="footer__left">
          <ul className="contact">
            <li>
              <Phone size={18} aria-hidden="true" />
              <a href={`tel:${INFO.phone.replace(/\D/g, "")}`}>{INFO.phone}</a>
            </li>
            <li>
              <Mail size={18} aria-hidden="true" />
              <a href={`mailto:${INFO.email}`}>{INFO.email}</a>
            </li>
            <li>
              <Facebook size={18} aria-hidden="true" />
              <a href={INFO.facebook} target="_blank" rel="noopener noreferrer">
                @ GOLDEN FLAVORS
              </a>
            </li>
          </ul>
          <Logo large />
        </div>
        <form ref={formRef} className="form" onSubmit={onSubmit} noValidate>
          <h2 className="form_title">Message Us</h2>
          <div className="form__grid">
            <div className="field">
              <div className="field__label-row">
                <label htmlFor="name">Full Name</label>
                <span
                  id="name-error"
                  className="field__error"
                  aria-live="polite"
                >
                  {errors.name && (
                    <>
                      <span aria-hidden="true">*</span> {errors.name}
                    </>
                  )}
                </span>
              </div>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                aria-invalid={errors.name ? "true" : undefined}
                aria-describedby="name-error"
                onChange={(e) =>
                  updateFieldError("name", e.currentTarget.value)
                }
                onBlur={(e) => updateFieldError("name", e.currentTarget.value)}
              />
            </div>
            <div className="field">
              <div className="field__label-row">
                <label htmlFor="email">Email</label>
                <span
                  id="email-error"
                  className="field__error"
                  aria-live="polite"
                >
                  {errors.email && (
                    <>
                      <span aria-hidden="true">*</span> {errors.email}
                    </>
                  )}
                </span>
              </div>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                aria-invalid={errors.email ? "true" : undefined}
                aria-describedby="email-error"
                onChange={(e) =>
                  updateFieldError("email", e.currentTarget.value)
                }
                onBlur={(e) => updateFieldError("email", e.currentTarget.value)}
              />
            </div>
          </div>
          <div className="field">
            <div className="field__label-row">
              <label htmlFor="message">Message</label>
              <span
                id="message-error"
                className="field__error"
                aria-live="polite"
              >
                {errors.message && (
                  <>
                    <span aria-hidden="true">*</span> {errors.message}
                  </>
                )}
              </span>
            </div>
            <textarea
              id="message"
              name="message"
              rows={4}
              maxLength={5000}
              aria-invalid={errors.message ? "true" : undefined}
              aria-describedby="message-error message-count"
              onChange={(e) => {
                setMessageLength(e.currentTarget.value.trim().length);
                updateFieldError("message", e.currentTarget.value);
              }}
              onBlur={(e) => updateFieldError("message", e.currentTarget.value)}
            />
            <p id="message-count" className="field__counter" aria-live="polite">
              {messageLength} / {MIN_MESSAGE_LENGTH}
            </p>
          </div>
          <div className="form__honeypot" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>
          <input type="hidden" name="time" />
          <button
            className="btn btn--yellow"
            type="submit"
            disabled={status === "sending" || status === "success"}
          >
            {status === "sending" ? (
              "Please wait..."
            ) : status === "success" ? (
              <>
                Sent
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  width="1em"
                  height="1em"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m3 8 3.2 3.2L13 4.5" />
                </svg>
              </>
            ) : (
              "Send Message"
            )}
          </button>
          {submitError && (
            <p className="form__status form__status--error" role="alert">
              Something went wrong. Please try again.
            </p>
          )}
        </form>
      </div>
      <p className="footer__legal">
        <a href={`${import.meta.env.BASE_URL}privacy`}>Privacy Policy</a>{" "}
        &nbsp;|&nbsp; © 2026 Golden Flavors. All rights reserved. &nbsp;|&nbsp;
        Design & Developed by{" "}
        <a
          href="https://touxlor.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          TXL Web Design Studio
        </a>
      </p>
    </footer>
  );
}
