/** Posts a published story to the NovaPov Telegram channel. Does nothing until TELEGRAM_BOT_TOKEN is set. */
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function telegramPost(a: { slug: string; title: string; summary: string; cover: string }): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return false;
  const chat = process.env.TELEGRAM_CHAT_ID?.trim() || "@novapov";
  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.novapov.com";
  const link = `${base}/news/${a.slug}`;
  const summary = a.summary.length > 500 ? `${a.summary.slice(0, 497).trimEnd()}...` : a.summary;
  const text = `<b>${esc(a.title)}</b>\n\n${summary ? esc(summary) + "\n\n" : ""}Read the full story: ${link}\n\nUnderstand the world. Faster.`;
  const call = async (method: string, body: Record<string, unknown>) => {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return res.ok;
  };
  try {
    if (a.cover && text.length <= 1000 && (await call("sendPhoto", { chat_id: chat, photo: a.cover, caption: text, parse_mode: "HTML" }))) return true;
    return await call("sendMessage", { chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: false });
  } catch {
    return false;
  }
}
