/**
 * Browser stand-in for "@supabase/supabase-js". The site only uses it to send a file
 * with a one-time upload ticket, and to listen for live bell alerts (now: polling only).
 */
export type EmailOtpType = "signup" | "email" | "recovery" | "invite" | "magiclink" | "email_change";
export type SupabaseClient = ReturnType<typeof createClient>;
export type User = { id: string; email?: string; [k: string]: unknown };

export function createClient(url: string, _key?: string, _opts?: unknown) {
  const base = (url || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/$/, "");
  return {
    storage: {
      from(bucket: string) {
        return {
          async uploadToSignedUrl(path: string, token: string, file: Blob, opts?: { contentType?: string }) {
            try {
              const res = await fetch(`${base}/storage/v1/object/upload/sign/${bucket}/${path}?token=${encodeURIComponent(token)}`, {
                method: "PUT",
                headers: { "content-type": opts?.contentType || file.type || "application/octet-stream" },
                body: file,
              });
              if (!res.ok) return { data: null, error: { message: (await res.text()) || "Upload failed", statusCode: String(res.status) } };
              return { data: { path, fullPath: `${bucket}/${path}` }, error: null };
            } catch (e) {
              return { data: null, error: { message: e instanceof Error ? e.message : "Upload failed", statusCode: "0" } };
            }
          },
        };
      },
    },
    channel(_name: string) {
      const ch = {
        on(..._a: unknown[]) {
          return ch;
        },
        subscribe() {
          return ch;
        },
      };
      return ch;
    },
    removeChannel(_c: unknown) {
      return Promise.resolve("ok");
    },
  };
}
