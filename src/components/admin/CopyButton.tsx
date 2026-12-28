"use client";
import { useState } from "react";
import { btnCls } from "@/components/admin/Notice";
export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" className={btnCls} onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* clipboard blocked */ } }}>{done ? "Copied" : "Copy text"}</button>;
}
