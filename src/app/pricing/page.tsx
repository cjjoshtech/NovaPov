import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Plans & pricing",
  description: "NovaPov is free to read today. Paid plans for deeper features are coming soon.",
};

// Prices come from the agreed launch pricing. The comparisons below are plain arithmetic on those prices.
const WEEKLY = 2.99, MONTHLY = 7.99, YEARLY = 59.99;
const weeklyYear = Math.round(WEEKLY * 52 * 100) / 100;   // 155.48
const monthlyYear = Math.round(MONTHLY * 12 * 100) / 100; // 95.88
const vsWeekly = Math.round((1 - YEARLY / weeklyYear) * 100);   // 61
const vsMonthly = Math.round((1 - YEARLY / monthlyYear) * 100); // 37
const yearlyPerMonth = (YEARLY / 12).toFixed(2);                // 5.00
const usd = (n: number) => `$${n.toFixed(2)}`;

const FREE = ["Core news discovery", "Selected articles", "Basic category feeds", "Limited AI search", "Limited video access", "Bookmarks with reasonable limits", "Basic personalisation", "Standard notifications"];
const PAID = ["Full article access", "Full deep dives", "Expanded video library", "Advanced AI search", "Ask NovaPov", "Article and news audio listening", "Personalised NovaPov Brief", "Email briefings", "Advanced notifications", "Expanded bookmarks", "Full topic intelligence"];

const PLANS = [
  { id: "weekly", name: "Weekly", price: usd(WEEKLY), per: "per week", note: `About ${usd(weeklyYear)} if paid for a full year` },
  { id: "monthly", name: "Monthly", price: usd(MONTHLY), per: "per month", note: `${usd(monthlyYear)} if paid for a full year` },
  { id: "yearly", name: "Yearly", price: usd(YEARLY), per: "per year", note: `About $${yearlyPerMonth} a month`, best: true },
];

export default function PricingPage() {
  notFound(); // Pricing is hidden until NovaPov has an audience. Page code kept for later.
  return (
    <div className="container-np py-12 md:py-16">
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent-bright">Plans &amp; pricing</p>
      <h1 className="mt-2 max-w-2xl text-3xl font-semibold tracking-[-0.02em] text-fg md:text-5xl">Free to read. Deeper features are coming.</h1>
      <p className="mt-4 max-w-2xl text-lg leading-8 text-fg-2">NovaPov is free to use today. Paid plans are not open yet. These are the planned launch prices, so you can see what is coming.</p>
      <p role="status" className="mt-5 max-w-2xl rounded-xl border border-info/30 bg-info/10 px-4 py-3 text-sm text-fg">
        <strong>Plans are not on sale yet.</strong> Nothing here takes a payment, and no premium features are locked.
      </p>

      <ul className="mt-10 grid gap-4 md:grid-cols-3" aria-label="Paid plans">
        {PLANS.map((p) => (
          <li key={p.id} className={`flex flex-col rounded-2xl border bg-card p-6 ${p.best ? "border-accent" : "border-line"}`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-semibold text-fg">{p.name}</h2>
              {p.best ? <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-white">Best value</span> : null}
            </div>
            <p className="mt-4 text-4xl font-semibold tracking-[-0.02em] text-fg">{p.price}<span className="ml-2 text-base font-normal text-fg-2">{p.per}</span></p>
            <p className="mt-2 text-sm text-fg-2">{p.note}</p>
            <button type="button" disabled aria-disabled="true" className="mt-6 min-h-11 cursor-not-allowed rounded-full border border-line px-6 text-sm font-medium text-fg-2">Coming soon</button>
          </li>
        ))}
      </ul>

      <section aria-labelledby="savings" className="mt-12 max-w-3xl">
        <h2 id="savings" className="text-2xl font-semibold tracking-[-0.02em] text-fg">What the yearly plan saves</h2>
        <ul className="mt-4 space-y-3 text-fg-2">
          <li>Paying weekly for a full year: {usd(WEEKLY)} × 52 = <strong className="text-fg">{usd(weeklyYear)}</strong>. Yearly at {usd(YEARLY)} is about <strong className="text-fg">{vsWeekly}% cheaper</strong>.</li>
          <li>Paying monthly for a full year: {usd(MONTHLY)} × 12 = <strong className="text-fg">{usd(monthlyYear)}</strong>. Yearly is about <strong className="text-fg">{vsMonthly}% cheaper</strong>.</li>
          <li>Yearly works out to about <strong className="text-fg">${yearlyPerMonth} a month</strong>.</li>
        </ul>
      </section>

      <section aria-labelledby="why" className="mt-12 max-w-3xl">
        <h2 id="why" className="text-2xl font-semibold tracking-[-0.02em] text-fg">Why the plans are priced this way</h2>
        <ul className="mt-4 space-y-4 text-fg-2">
          <li><strong className="text-fg">Weekly, {usd(WEEKLY)}.</strong> A low-cost way to try the paid features before you commit to anything longer.</li>
          <li><strong className="text-fg">Monthly, {usd(MONTHLY)}.</strong> The standard flexible plan: pay month to month and stop whenever you like.</li>
          <li><strong className="text-fg">Yearly, {usd(YEARLY)}.</strong> The best value and the plan we prefer: about ${yearlyPerMonth} a month, with the largest saving over weekly or monthly.</li>
          <li><strong className="text-fg">Kept simple on purpose.</strong> Three paid options, so you can understand them in seconds. There is no lifetime plan at launch.</li>
          <li><strong className="text-fg">You pay for value, not pressure.</strong> We want you to upgrade because the paid features are useful to you, such as full articles, Ask NovaPov and audio. We will explain what each one unlocks instead of showing aggressive pop-ups.</li>
        </ul>
      </section>

      <section aria-labelledby="compare" className="mt-12 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-card p-6">
          <h2 id="compare" className="text-xl font-semibold text-fg">Free <span className="text-fg-2">· $0</span></h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-fg-2">{FREE.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
        <div className="rounded-2xl border border-line bg-card p-6">
          <h2 className="text-xl font-semibold text-fg">Paid plans <span className="text-fg-2">· planned</span></h2>
          <p className="mt-2 text-sm text-fg-2">Everything in Free, plus the items below as they are built. Some are not built yet.</p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-fg-2">{PAID.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
      </section>

      <div className="mt-12 flex flex-wrap gap-3">
        <Link href="/news" className="inline-flex min-h-11 items-center rounded-full bg-accent px-6 text-sm font-medium text-white hover:bg-accent-2">Continue exploring free content</Link>
        <Link href="/register" className="inline-flex min-h-11 items-center rounded-full border border-line px-6 text-sm font-medium text-fg">Create a free account</Link>
      </div>
      <p className="mt-6 max-w-2xl text-xs text-fg-2">Prices are in US dollars and may change before plans open. Payments, when they open, will be handled by a payment provider, not stored by NovaPov.</p>
    </div>
  );
}
