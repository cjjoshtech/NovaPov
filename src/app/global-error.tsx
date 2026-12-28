"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#0b0d14", color: "#f4f5f8", margin: 0 }}>
        <main style={{ maxWidth: 480, margin: "0 auto", padding: "96px 24px", textAlign: "center" }}>
          <h1 style={{ fontSize: 28, fontWeight: 600 }}>NovaPov hit a problem.</h1>
          <p style={{ marginTop: 16, opacity: 0.8 }}>Please try again. Understand the world. Faster.</p>
          <button type="button" onClick={() => window.location.reload()} style={{ marginTop: 24, minHeight: 44, padding: "0 24px", borderRadius: 999, border: 0, background: "#7c3aed", color: "#fff", fontSize: 15 }}>Try again</button>
          {error.digest ? <p style={{ marginTop: 24, fontSize: 12, opacity: 0.6 }}>Reference: {error.digest}</p> : null}
        </main>
      </body>
    </html>
  );
}
