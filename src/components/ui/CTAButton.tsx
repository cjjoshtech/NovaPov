import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap " +
  "transition-[background-color,border-color,color,transform] duration-200 " +
  "active:translate-y-px motion-reduce:transition-none motion-reduce:active:translate-y-0";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-2 border border-transparent",
  secondary:
    "border border-line bg-elevated/60 text-fg hover:border-fg-2/50 hover:bg-elevated",
  ghost: "text-fg-2 hover:text-fg border border-transparent",
};

const sizes: Record<Size, string> = {
  sm: "min-h-9 px-4 text-sm",
  md: "min-h-11 px-5 text-[0.9375rem]",
  lg: "min-h-12 px-7 text-base",
};

type CTAButtonProps = Omit<ComponentProps<typeof Link>, "className" | "children"> & {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
};

/** Link styled as a button. Always a real destination: never a dead button. */
export function CTAButton({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: CTAButtonProps) {
  return (
    <Link
      {...props}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`.trim()}
    >
      {children}
    </Link>
  );
}
