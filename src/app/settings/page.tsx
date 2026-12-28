import { SettingsPanel } from "@/components/layout/SettingsPanel";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <section className="container-np max-w-2xl py-10 md:py-14">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Settings</h1>
      <p className="mt-2 text-fg-2">Make NovaPov feel right for you.</p>
      <SettingsPanel />
    </section>
  );
}
