/** Shared "control centre" look for the admin and creator panels. Still, no motion: glass, glow and depth only. */
export const PANEL_CSS = `
.np-panel{isolation:isolate;position:relative}
.np-panel::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
 background:
  radial-gradient(46rem 22rem at 6% -4%,rgba(0,217,255,.14),transparent 62%),
  radial-gradient(40rem 22rem at 100% 0%,rgba(109,94,252,.18),transparent 62%),
  linear-gradient(rgba(130,170,255,.05) 1px,transparent 1px) 0 0/44px 44px,
  linear-gradient(90deg,rgba(130,170,255,.05) 1px,transparent 1px) 0 0/44px 44px}
.np-panel *{scrollbar-width:thin;scrollbar-color:rgba(125,211,252,.3) transparent}
.np-panel .bg-card{background:linear-gradient(150deg,color-mix(in srgb,var(--color-card,#0e1424) 90%,#7dd3fc 10%),color-mix(in srgb,var(--color-card,#0e1424) 96%,transparent));border-color:rgba(125,211,252,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 20px 44px -28px rgba(0,0,0,.85)}
.np-panel .bg-card:hover{border-color:rgba(0,217,255,.42);box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 0 0 1px rgba(0,217,255,.12),0 26px 60px -28px rgba(0,217,255,.4)}
.np-panel h1{font-weight:650;letter-spacing:-.03em;background:linear-gradient(90deg,var(--color-fg,#fff) 45%,#22b8d6);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.np-panel button[class*="bg-accent"],.np-panel a[class*="bg-accent"],.np-panel button[class*="from-cyan-400"],.np-panel a[class*="from-cyan-400"]{background-image:linear-gradient(90deg,#00d9ff,#6d5efc);color:#fff;box-shadow:0 10px 30px -12px rgba(0,217,255,.75),inset 0 1px 0 rgba(255,255,255,.28)}
.np-panel a[class*="rounded-full"][class*="border-line"],.np-panel button[class*="rounded-full"][class*="border-line"]{background:rgba(255,255,255,.03);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.np-panel a[class*="rounded-full"][class*="border-line"]:hover,.np-panel button[class*="rounded-full"][class*="border-line"]:hover{border-color:rgba(0,217,255,.55)}
.np-panel input:not([type=checkbox]):not([type=radio]),.np-panel textarea,.np-panel select{background:color-mix(in srgb,var(--color-bg,#05070d) 78%,transparent);border-color:rgba(125,211,252,.2)}
.np-panel th{border-bottom:1px solid rgba(125,211,252,.2)}
.np-panel td{border-bottom:1px solid rgba(125,211,252,.08)}
.np-tile{position:relative;overflow:hidden}
.np-tile::after{content:"";position:absolute;inset:0 0 auto 0;height:2px;background:linear-gradient(90deg,#00d9ff,#6d5efc,transparent)}
.np-num{background:linear-gradient(180deg,var(--color-fg,#fff) 30%,#38bdf8);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.np-hero{box-shadow:0 0 0 1px rgba(0,217,255,.2),0 40px 90px -50px rgba(0,217,255,.55),inset 0 1px 0 rgba(255,255,255,.08)}
.np-chip{display:inline-flex;align-items:center;gap:.4rem;border:1px solid rgba(0,217,255,.35);background:rgba(0,217,255,.08);color:#7de8ff;border-radius:999px;padding:.2rem .7rem;font-size:.7rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase}
.np-dot{display:inline-block;width:.45rem;height:.45rem;border-radius:999px;background:#34d399;box-shadow:0 0 10px 2px rgba(52,211,153,.6)}
`;
