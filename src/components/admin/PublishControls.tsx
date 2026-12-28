"use client";

import { useEffect, useRef } from "react";
import { publishApproved } from "@/lib/admin/actions";

/** Publish an approved revision now, or pick a time to schedule it. The database re-checks approval either way. */
export function PublishControls({ id }: { id: string }) {
  const tz = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (tz.current) tz.current.value = String(new Date().getTimezoneOffset());
  }, []);
  return (
    <form action={publishApproved} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
      <input type="hidden" name="id" value={id} />
      <input ref={tz} type="hidden" name="tzOffset" defaultValue="0" />
      <div>
        <label htmlFor={`when-${id}`} className="text-sm font-medium text-fg">Schedule for (leave empty to publish now)</label>
        <input id={`when-${id}`} name="when" type="datetime-local" className="mt-1 w-full rounded-2xl border border-line bg-bg px-4 py-2 text-base text-fg" />
      </div>
      <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-6 text-sm font-medium text-white hover:bg-accent-2">
        Publish / schedule
      </button>
    </form>
  );
}
