import type { ReactNode } from "react";

type AuthCardProps = {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthCard({ title, description, children, footer }: AuthCardProps) {
  return (
    <section aria-labelledby="auth-title" className="container-np py-12 md:py-20">
      <div className="mx-auto max-w-md">
        <h1 id="auth-title" className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">
          {title}
        </h1>
        {description ? <p className="mt-3 text-base leading-7 text-fg-2">{description}</p> : null}
        <div className="mt-8 rounded-2xl border border-line bg-card p-5 md:p-8">{children}</div>
        {footer ? <div className="mt-6 text-center text-sm leading-6 text-fg-2">{footer}</div> : null}
      </div>
    </section>
  );
}

export function NotConfigured() {
  return (
    <AuthCard
      title="Accounts are not available yet."
      description="NovaPov accounts are not open at the moment. Please check back soon."
    >
      <p className="text-sm leading-6 text-fg-2">
        You can still read about NovaPov on the home page.
        {process.env.NODE_ENV !== "production" ? (
          <>
            {" "}
            <span className="text-fg">
              Developer note: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see
              SETUP-SUPABASE.md).
            </span>
          </>
        ) : null}
      </p>
    </AuthCard>
  );
}
