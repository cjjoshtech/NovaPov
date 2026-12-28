import { FacebookIcon, LinkedInIcon, TelegramIcon, TikTokIcon, WhatsAppIcon, XIcon } from "@/components/ui/Icons";

/** Maps a verified social link label to its brand icon. Unknown labels render nothing. */
export function SocialIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case "X": return <XIcon className={className} />;
    case "WhatsApp": return <WhatsAppIcon className={className} />;
    case "TikTok": return <TikTokIcon className={className} />;
    case "Facebook": return <FacebookIcon className={className} />;
    case "LinkedIn": return <LinkedInIcon className={className} />;
    case "Telegram": return <TelegramIcon className={className} />;
    case "Quora": return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M13 14.5l3.5 4.5" /></svg>
    );
    default: return null;
  }
}