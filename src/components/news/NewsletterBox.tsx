import { NewsletterForm } from "@/components/sections/NewsletterForm";
import { PushButton } from "@/components/pwa/PushButton";

export function NewsletterBox() {
  const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  return (
    <aside aria-labelledby="newsletter-box" className="rounded-2xl border border-accent/30 bg-accent/10 p-5 md:p-6">
      <h2 id="newsletter-box" className="text-lg font-semibold text-fg">The daily briefing</h2>
      <p className="mt-2 text-sm leading-6 text-fg-2">
        Top stories every morning, plus breaking news when it matters. Confirm your email to join.
      </p>
      <div className="mt-4"><NewsletterForm /></div>
      <div className="mt-4 border-t border-line pt-4"><PushButton vapidKey={vapidKey} /></div>
    </aside>
  );
}
