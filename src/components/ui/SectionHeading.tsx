import type { ReactNode } from "react";

type SectionHeadingProps = {
  id?: string;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  className?: string;
};

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  align = "left",
  className = "",
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div className={`${centered ? "mx-auto text-center" : ""} max-w-2xl ${className}`.trim()}>
      {eyebrow ? (
        <p className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-accent-bright">
          {eyebrow}
        </p>
      ) : null}
      <h2 id={id} className="text-h2 font-semibold text-fg text-balance">
        {title}
      </h2>
      {description ? (
        <p className="mt-5 text-base leading-7 text-fg-2 md:text-lg md:leading-8 text-pretty">
          {description}
        </p>
      ) : null}
    </div>
  );
}
