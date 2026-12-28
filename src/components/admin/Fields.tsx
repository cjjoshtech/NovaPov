"use client";

import { useEffect, useId, useRef, type ChangeEventHandler, type ReactNode } from "react";

const control =
  "mt-2 w-full border border-line bg-bg px-5 text-base text-fg placeholder:text-fg-2/70 transition-colors hover:border-fg-2/50 focus-visible:border-accent-bright aria-[invalid=true]:border-red-400";

type Common = { label: string; name: string; error?: string; hint?: ReactNode; required?: boolean };

function Wrapper({ id, label, error, hint, required, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-fg">
        {label}
        {required ? null : <span className="ml-1 font-normal text-fg-2">(optional)</span>}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="mt-2 text-sm leading-6 text-fg-2">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm leading-6 text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id: string, hint: ReactNode, error?: string) =>
  [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;

export function TextAreaField({
  label, name, error, hint, required = true, rows = 4, defaultValue, maxLength, onTextChange,
}: Common & { rows?: number; defaultValue?: string; maxLength?: number; onTextChange?: (value: string) => void }) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} name={name} error={error} hint={hint} required={required}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        maxLength={maxLength}
        onChange={onTextChange ? (event) => onTextChange(event.target.value) : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`${control} rounded-2xl py-3 leading-7`}
      />
    </Wrapper>
  );
}

export function SelectField({
  label, name, error, hint, required = true, defaultValue, value, onChange, children,
}: Common & {
  defaultValue?: string;
  value?: string;
  onChange?: ChangeEventHandler<HTMLSelectElement>;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} name={name} error={error} hint={hint} required={required}>
      <select
        id={id}
        name={name}
        {...(value !== undefined ? { value } : { defaultValue })}
        onChange={onChange}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`${control} min-h-12 rounded-full`}
      >
        {children}
      </select>
    </Wrapper>
  );
}

export function DateTimeField({
  label, name, error, hint, required = false, defaultValue, initialIso,
}: Common & { defaultValue?: string; initialIso?: string | null }) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);

  // The viewer's time zone is only known in the browser, so set the shown value on the DOM node after mount.
  useEffect(() => {
    if (ref.current && !ref.current.value && initialIso) {
      const date = new Date(initialIso);
      if (!Number.isNaN(date.getTime())) {
        ref.current.value = new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
      }
    }
  }, [initialIso]);

  return (
    <Wrapper id={id} label={label} name={name} error={error} hint={hint} required={required}>
      <input
        ref={ref}
        id={id}
        name={name}
        type="datetime-local"
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`${control} min-h-12 rounded-full`}
      />
    </Wrapper>
  );
}
