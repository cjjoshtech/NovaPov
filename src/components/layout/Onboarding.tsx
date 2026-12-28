"use client";
import { fetchCreatorStatus } from "@/lib/client/creator-status";

import { useEffect, useRef, useState, type ReactNode } from "react";

const FLAG = "novapov-onboarded";
const TOPICS_KEY = "novapov-topics";
const TOPICS = ["Technology", "Science", "Culture", "Gaming"];
const SLIDES = [
  { title: "Welcome to NovaPov", text: "Short, checked stories from around the world. Understand the world. Faster." },
  { title: "Listen, save, follow", text: "Hear any story read aloud, save it for later, and get alerts only for what matters to you." },
  { title: "Pick what you like", text: "Choose your topics. You can change them any time in your account." },
];

type Screen = "sections" | "search" | "foryou" | "brief" | "videos" | "react" | "creators" | "join" | "bar";
const GUIDE: { title: string; text: string; screen: Screen; tab: number }[] = [
  { title: "Sections", text: "Browse every story by topic: Technology, Science, Culture and Gaming.", screen: "sections", tab: 1 },
  { title: "Search", text: "Find any story, person or company in seconds.", screen: "search", tab: 2 },
  { title: "For You", text: "Stories picked from the topics you follow.", screen: "foryou", tab: 3 },
  { title: "Brief", text: "A short, quick read of what matters today.", screen: "brief", tab: 4 },
  { title: "Videos", text: "Watch the latest video stories.", screen: "videos", tab: 4 },
  { title: "Like, comment, save", text: "With your account you can like and save stories, and join the conversation in the comments.", screen: "react", tab: 0 },
  { title: "Creators", text: "Follow writers you like, or apply to become a creator yourself.", screen: "creators", tab: 2 },
  { title: "Join NovaPov", text: "Want to contribute or work with us? Use the Join tab.", screen: "join", tab: 4 },
  { title: "Your bottom bar", text: "Swipe the bar at the bottom of your screen to see more. Tap Guide there any time to see this again.", screen: "bar", tab: 4 },
];

const bar = "rounded-full bg-white/15";
function Ph({ tab, children }: { tab: number; children: ReactNode }) {
  return (
    <div aria-hidden className="mx-auto w-[11.5rem] rounded-[1.9rem] border border-white/20 bg-[#0a1020] p-2 shadow-[0_24px_70px_-24px_rgba(0,217,255,.55)]">
      <div className="flex h-[19rem] flex-col overflow-hidden rounded-[1.4rem] bg-[#060b18]">
        <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
          <span className="h-3 w-3 rounded-full border border-violet-300/80" />
          <span className="text-[0.55rem] font-semibold text-white">NovaPov</span>
          <span className="ml-auto flex gap-1"><i className="h-3 w-3 rounded-full bg-white/15" /><i className="h-3 w-3 rounded-full bg-white/15" /></span>
        </div>
        <div className="flex-1 space-y-2 overflow-hidden p-3">{children}</div>
        <div className="mx-2 mb-2 flex gap-1 rounded-full border border-white/10 bg-white/5 p-1">
          {[0, 1, 2, 3, 4].map((k) => <i key={k} className={`h-4 flex-1 rounded-full ${k === tab ? "bg-gradient-to-r from-cyan-400 to-indigo-500" : "bg-white/10"}`} />)}
        </div>
      </div>
    </div>
  );
}
const Img = ({ h = "h-14" }: { h?: string }) => <div className={`${h} w-full rounded-lg bg-gradient-to-br from-cyan-400/40 to-indigo-600/50`} />;
const Line = ({ w = "w-full" }: { w?: string }) => <div className={`h-1.5 ${w} ${bar}`} />;

function Mock({ s, tab }: { s: Screen; tab: number }) {
  let body: ReactNode;
  if (s === "sections") body = (<><p className="text-[0.6rem] font-semibold text-white">Sections</p><div className="grid grid-cols-2 gap-2">{["Tech", "Science", "Culture", "Gaming"].map((t) => <div key={t} className="rounded-lg border border-white/15 bg-white/5 p-2"><Img h="h-8" /><p className="mt-1 text-[0.55rem] text-white/80">{t}</p></div>)}</div></>);
  else if (s === "search") body = (<><div className="flex items-center gap-1 rounded-full border border-cyan-300/50 px-2 py-1.5"><i className="h-2 w-2 rounded-full border border-white/70" /><span className="text-[0.55rem] text-white/60">Search NovaPov</span></div>{[0, 1, 2].map((k) => <div key={k} className="flex gap-2"><div className="h-9 w-9 shrink-0 rounded-md bg-gradient-to-br from-cyan-400/40 to-indigo-600/50" /><div className="flex-1 space-y-1.5 pt-1"><Line /><Line w="w-2/3" /></div></div>)}</>);
  else if (s === "foryou") body = (<><p className="text-[0.6rem] font-semibold text-white">For You</p>{[0, 1].map((k) => <div key={k} className="space-y-1.5 rounded-lg border border-white/10 bg-white/5 p-2"><Img h="h-12" /><Line /><Line w="w-1/2" /></div>)}</>);
  else if (s === "brief") body = (<><p className="text-[0.6rem] font-semibold text-white">Today&apos;s brief</p>{[0, 1, 2, 3].map((k) => <div key={k} className="flex gap-2"><i className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-cyan-300" /><div className="flex-1 space-y-1"><Line /><Line w="w-3/4" /></div></div>)}</>);
  else if (s === "videos") body = (<><p className="text-[0.6rem] font-semibold text-white">Videos</p>{[0, 1].map((k) => <div key={k} className="relative"><Img h="h-[4.2rem]" /><span className="absolute left-1/2 top-1/2 -ml-2.5 -mt-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-[0.5rem] text-black">▶</span></div>)}</>);
  else if (s === "react") body = (<><Img h="h-16" /><Line /><Line w="w-2/3" /><div className="flex gap-1.5 pt-1">{["♥ Like", "💬 3", "🔖 Save"].map((t) => <span key={t} className="rounded-full border border-white/20 px-2 py-1 text-[0.5rem] text-white/80">{t}</span>)}</div><div className="space-y-1 rounded-lg bg-white/5 p-2"><Line w="w-1/3" /><Line /></div></>);
  else if (s === "creators") body = (<><p className="text-[0.6rem] font-semibold text-white">Creators</p>{[0, 1, 2].map((k) => <div key={k} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-2"><i className="h-6 w-6 rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500" /><div className="flex-1 space-y-1"><Line w="w-2/3" /><Line w="w-1/3" /></div><span className="rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-1.5 py-0.5 text-[0.45rem] text-white">Follow</span></div>)}</>);
  else if (s === "join") body = (<><div className="rounded-xl bg-gradient-to-br from-cyan-400/30 to-indigo-600/40 p-3"><p className="text-[0.65rem] font-semibold text-white">Join NovaPov</p><div className="mt-2 space-y-1"><Line /><Line w="w-3/4" /></div></div><div className="rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 py-1.5 text-center text-[0.55rem] font-semibold text-white">Apply to contribute</div><div className="rounded-full border border-white/20 py-1.5 text-center text-[0.55rem] text-white/80">Become a creator</div></>);
  else body = (<><p className="text-[0.6rem] font-semibold text-white">Swipe the bar below →</p><Img h="h-24" /><Line /><Line w="w-2/3" /></>);
  return <Ph tab={tab}>{body}</Ph>;
}

type Mode = null | "intro" | "guide";

export function Onboarding() {
  const [mode, setMode] = useState<Mode>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const uid = useRef<string | null>(null);

  useEffect(() => {
    const openGuide = () => { setI(0); setMode("guide"); };
    const t = window.setTimeout(async () => {
      let d: { uid?: string; newAccount?: boolean } = {};
      try {
        const r = await fetchCreatorStatus();
        d = (await r.json()) as typeof d;
      } catch {}
      if (d.uid) {
        // Signed-in people never get the welcome slides. A brand-new account gets the guide once.
        uid.current = d.uid;
        try {
          if (d.newAccount && !localStorage.getItem(`novapov-guided-${d.uid}`)) openGuide();
        } catch {}
        return;
      }
      try {
        // Visitors without an account no longer get welcome slides; the sign-up pop-up handles them.
      } catch {}
    }, 500);
    window.addEventListener("novapov-guide", openGuide);
    return () => { window.clearTimeout(t); window.removeEventListener("novapov-guide", openGuide); };
  }, []);

  if (!mode) return null;

  const finish = () => {
    try {
      if (mode === "intro") {
        localStorage.setItem(FLAG, "1");
        if (picked.length) localStorage.setItem(TOPICS_KEY, JSON.stringify(picked));
      } else if (uid.current) localStorage.setItem(`novapov-guided-${uid.current}`, "1");
    } catch {}
    setMode(null);
  };

  if (mode === "guide") {
    const g = GUIDE[i];
    const last = i === GUIDE.length - 1;
    return (
      <div role="dialog" aria-modal="true" aria-label="NovaPov guide" className="fixed inset-0 z-[90] flex flex-col overflow-y-auto bg-[#030711] text-white">
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-10 h-72 w-72 -translate-x-1/2 rounded-full bg-gradient-to-br from-cyan-400/25 to-indigo-600/30 blur-3xl" />
        <div className="relative flex items-center gap-3 p-4">
          <div className="flex flex-1 gap-1" aria-hidden>{GUIDE.map((_, k) => <i key={k} className={`h-1 flex-1 rounded-full ${k <= i ? "bg-cyan-300" : "bg-white/15"}`} />)}</div>
          <button type="button" onClick={finish} className="min-h-10 rounded-full border border-white/20 px-4 text-sm text-white/80 hover:text-white">Skip</button>
        </div>
        <div className="relative flex flex-1 flex-col items-center justify-center px-6 py-4 text-center">
          <Mock s={g.screen} tab={g.tab} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">Step {i + 1} of {GUIDE.length}</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-[-0.02em]">{g.title}</h2>
          <p className="mt-2 max-w-xs text-white/70">{g.text}</p>
        </div>
        <div className="relative flex gap-3 p-6 pb-10">
          {i > 0 ? <button type="button" onClick={() => setI(i - 1)} className="min-h-12 rounded-full border border-white/20 px-6 text-base text-white/80">Back</button> : null}
          <button type="button" onClick={() => (last ? finish() : setI(i + 1))} className="min-h-12 flex-1 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 text-base font-semibold text-white">{last ? "Start reading" : "Next"}</button>
        </div>
      </div>
    );
  }

  const last = i === SLIDES.length - 1;
  const s = SLIDES[i];
  return (
    <div role="dialog" aria-modal="true" aria-label="Welcome" className="fixed inset-0 z-[90] flex flex-col bg-[#030711] text-white">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-24 h-72 w-72 -translate-x-1/2 rounded-full bg-gradient-to-br from-cyan-400/40 to-indigo-600/40 blur-3xl" />
      <div className="relative flex justify-end p-4">
        <button type="button" onClick={finish} className="min-h-10 rounded-full border border-white/20 px-4 text-sm text-white/80 hover:text-white">Skip</button>
      </div>
      <div className="relative flex flex-1 flex-col items-center justify-center px-8 text-center">
        <div className="relative h-28 w-28">
          <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_200deg,#d9b8ff,#6f6a85_55%,#cfa8ff)] [mask:radial-gradient(circle,transparent_57%,#000_59%)]" />
          <div className="absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_28px_8px_rgba(255,255,255,.6)]" />
        </div>
        <h2 className="mt-10 text-3xl font-semibold tracking-[-0.02em]">{s.title}</h2>
        <p className="mt-3 max-w-xs text-white/70">{s.text}</p>
        {last ? (
          <ul className="mt-8 flex flex-wrap justify-center gap-2">
            {TOPICS.map((t) => {
              const on = picked.includes(t);
              return (
                <li key={t}>
                  <button type="button" aria-pressed={on} onClick={() => setPicked((p) => (on ? p.filter((x) => x !== t) : [...p, t]))} className={`min-h-11 rounded-full border px-5 text-sm font-medium ${on ? "border-transparent bg-gradient-to-r from-cyan-400 to-indigo-500 text-white" : "border-white/25 text-white/80"}`}>{t}</button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      <div className="relative p-6 pb-10">
        <div className="mb-6 flex justify-center gap-2">
          {SLIDES.map((_, k) => <span key={k} className={`h-1.5 rounded-full ${k === i ? "w-6 bg-cyan-300" : "w-1.5 bg-white/30"}`} />)}
        </div>
        <button type="button" onClick={() => (last ? finish() : setI(i + 1))} className="min-h-12 w-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 text-base font-semibold text-white">{last ? "Get started" : "Next"}</button>
      </div>
    </div>
  );
}
