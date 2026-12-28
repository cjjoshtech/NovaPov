import { SavedOfflineList } from "@/components/news/SavedOfflineList";

export const metadata = { title: "Saved for offline", robots: { index: false, follow: false } };

export default function SavedOfflinePage() {
  return (
    <section className="container-np max-w-2xl py-10 md:py-14">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Saved for offline</h1>
      <p className="mt-2 text-fg-2">Stories you saved on this phone. They open even without internet.</p>
      <SavedOfflineList />
    </section>
  );
}
