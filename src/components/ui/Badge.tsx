import type { ReactNode } from "react";

type Tone = "neutral" | "accent" | "success" | "info";

const tones: Record<Tone, string> = {
  neutral: "border-line bg-elevated/70 text-fg-2",
  accent: "border-accent/40 bg-accent/10 text-accent-bright",
  success: "border-success/30 bg-success/10 text-success",
  info: "border-info/30 bg-info/10 text-info",
};

export function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.12em] ${tones[tone]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
