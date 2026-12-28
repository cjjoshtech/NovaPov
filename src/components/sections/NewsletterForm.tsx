"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { NEWSLETTER_ENDPOINT } from "@/lib/site";

type Status = "idle" | "loading" | "success" | "error" | "unavailable";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const hintId = useId();
  const feedbackId = useId();

  const loading = status === "loading";
  const invalid = status === "error" && message.length > 0;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const value = email.trim();
    if (!value) {
      setStatus("error");
      setMessage("Enter your email address.");
      inputRef.current?.focus();
      return;
    }
    if (!EMAIL_PATTERN.test(value)) {
      setStatus("error");
      setMessage("That email address doesn't look right. Check it and try again.");
      inputRef.current?.focus();
      return;
    }

    setStatus("loading");
    setMessage("");
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 10000);
      // Built-in double opt-in first; legacy external endpoint as fallback.
      let response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
        signal: controller.signal,
      });
      if (response.status === 503 && NEWSLETTER_ENDPOINT) {
        response = await fetch(NEWSLETTER_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: value }),
          signal: controller.signal,
        });
      }
      window.clearTimeout(timeout);
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error((data && data.message) || `Request failed with ${response.status}`);
      setStatus("success");
      setMessage((data && data.message) || "You're subscribed. Thanks for following NovaPov.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("We couldn't complete your signup. Check your connection and try again.");
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        className="rounded-xl border border-success/30 bg-success/10 px-5 py-4 text-sm leading-6 text-fg"
      >
        {message}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-describedby={hintId}>
      <label htmlFor={inputId} className="block text-sm font-medium text-fg">
        Email address
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input
          ref={inputRef}
          id={inputId}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (status === "error" || status === "unavailable") {
              setStatus("idle");
              setMessage("");
            }
          }}
          disabled={loading}
          aria-invalid={invalid}
          aria-describedby={`${hintId} ${feedbackId}`}
          className="min-h-12 w-full flex-1 rounded-full border border-line bg-bg px-5 text-base text-fg placeholder:text-fg-2/70 transition-colors hover:border-fg-2/50 focus-visible:border-accent-bright disabled:opacity-60 aria-[invalid=true]:border-red-400"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-7 text-base font-medium text-white transition-colors hover:bg-accent-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:transition-none"
        >
          {loading ? "Subscribing…" : "Subscribe"}
        </button>
      </div>

      <p id={hintId} className="mt-3 text-sm leading-6 text-fg-2">
        Important developments and NovaPov updates, by email. Confirm your email, unsubscribe at any time.
      </p>

      <div id={feedbackId} aria-live="polite" className="min-h-6">
        {message ? (
          <p className={`mt-2 text-sm leading-6 ${status === "error" ? "text-red-300" : "text-fg-2"}`}>
            {message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
