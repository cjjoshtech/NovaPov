"use client";

import { useId, useState, type HTMLInputTypeAttribute } from "react";

type FormFieldProps = {
  label: string;
  name: string;
  type?: HTMLInputTypeAttribute;
  autoComplete?: string;
  inputMode?: "text" | "email";
  defaultValue?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  maxLength?: number;
};

export function FormField({
  label,
  name,
  type = "text",
  autoComplete,
  inputMode,
  defaultValue,
  error,
  hint,
  required = true,
  maxLength,
}: FormFieldProps) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-fg">
        {label}
        {required ? null : <span className="ml-1 font-normal text-fg-2">(optional)</span>}
      </label>
      <div className="relative mt-2">
      <input
        id={id}
        name={name}
        type={isPassword && show ? "text" : type}
        autoComplete={autoComplete}
        inputMode={inputMode}
        defaultValue={defaultValue}
        required={required}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        // Our own messages replace the browser's, and are announced to screen readers.
        className="min-h-12 w-full rounded-full pr-20 border border-line bg-bg px-5 text-base text-fg placeholder:text-fg-2/70 transition-colors hover:border-fg-2/50 focus-visible:border-accent-bright aria-[invalid=true]:border-red-400"
      />
      {isPassword ? (
        <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show} className="absolute right-2 top-1/2 inline-flex min-h-10 -translate-y-1/2 items-center rounded-full px-3 text-sm text-fg-2 hover:text-fg">
          {show ? "Hide" : "Show"}
        </button>
      ) : null}
      </div>
      {hint ? (
        <p id={hintId} className="mt-2 text-sm leading-6 text-fg-2">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="mt-2 text-sm leading-6 text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
