import "server-only";

/**
 * Outgoing email. The owner connects a real provider (SMTP/API) in the
 * Supabase dashboard / Vercel env; until then every send reports
 * "not configured" instead of pretending. When EMAIL_API_URL is set, posts
 * { to, subject, html } and expects 2xx. Postal/contact footer + unsubscribe
 * link are added by the caller.
 */
export function newsletterFrom() {
  return process.env.NEWSLETTER_FROM?.trim() || undefined;
}

export function newsletterFooter(unsubscribeUrl: string) {
  const contact = process.env.NEWSLETTER_POSTAL?.trim() || "NovaPov";
  return `<hr><p style="font-size:12px;color:#666">${contact}<br><a href="${unsubscribeUrl}">Unsubscribe</a></p>`;
}

export async function sendEmail(to: string, subject: string, html: string, replyTo?: string) {
  const endpoint = process.env.EMAIL_API_URL?.trim();
  const token = process.env.EMAIL_API_TOKEN?.trim();
  const from = newsletterFrom();
  if (!endpoint || !from) return { ok: false as const, reason: "Email is not configured. Set EMAIL_API_URL and NEWSLETTER_FROM." };
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ from, to, subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(15000),
    });
    return res.ok ? { ok: true as const } : { ok: false as const, reason: `Email provider returned ${res.status}.` };
  } catch {
    return { ok: false as const, reason: "Email provider unreachable." };
  }
}


export function emailLayout(opts: { headline?: string; bodyHtml: string; imageUrl?: string; buttonUrl?: string; buttonLabel?: string; unsubscribeUrl: string }) {
  const site = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.novapov.com").replace(/\/+$/, "");
  const button = opts.buttonUrl
    ? `<tr><td align="center" style="padding:8px 32px 32px"><a href="${opts.buttonUrl}" style="display:inline-block;background:#00d9ff;color:#05060f;padding:14px 32px;border-radius:999px;text-decoration:none;font-weight:bold;font-size:16px">${opts.buttonLabel ?? "Read the story"}</a></td></tr>`
    : "";
  return (
    `<!doctype html><html><body style="margin:0;padding:0;background:#eef0f7">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0f7"><tr><td align="center" style="padding:24px 12px">` +
    `<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#0b1020">` +
    `<tr><td><a href="${site}"><img src="${site}/newsletter-banner" alt="NovaPov" width="600" style="display:block;width:100%;height:auto;border:0"></a></td></tr>` +
    (opts.imageUrl ? `<tr><td><img src="${opts.imageUrl}" alt="" width="600" style="display:block;width:100%;height:auto;border:0"></td></tr>` : "") +
    (opts.headline ? `<tr><td align="center" style="padding:28px 32px 8px"><h1 style="margin:0;font-size:26px;line-height:1.3;color:#0b1020">${opts.headline}</h1></td></tr>` : "") +
    `<tr><td style="padding:12px 32px 24px;font-size:16px;line-height:1.65;color:#2b3350;text-align:left">${opts.bodyHtml}</td></tr>` +
    button +
    `<tr><td align="center" style="padding:20px 32px 28px;background:#f6f7fb;font-size:12px;line-height:1.6;color:#6b7390">Understand the world. Faster.<br>${process.env.NEWSLETTER_POSTAL?.trim() || "NovaPov"}<br><a href="${opts.unsubscribeUrl}" style="color:#6b7390">Unsubscribe</a></td></tr>` +
    `</table></td></tr></table></body></html>`
  );
}

export function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
