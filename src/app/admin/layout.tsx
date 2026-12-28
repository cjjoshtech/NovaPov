import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { BrandBanner } from "@/components/ui/BrandBanner";
import { requireStaff } from "@/lib/auth/session";
import { PANEL_CSS } from "@/lib/panel-theme";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const CSS = `
.admin-shell h1{position:relative;padding-left:14px}
.admin-shell h1::before{content:"";position:absolute;left:0;top:.18em;bottom:.18em;width:4px;border-radius:4px;background:linear-gradient(#00D9FF,#6d5efc)}
.admin-shell .bg-card{transition:border-color .2s ease,box-shadow .2s ease}
.admin-shell .bg-card:hover{border-color:rgba(0,217,255,.35);box-shadow:0 10px 30px -14px rgba(0,217,255,.3)}
.admin-shell input:focus,.admin-shell textarea:focus,.admin-shell select:focus{outline:none;border-color:#00D9FF;box-shadow:0 0 0 3px rgba(0,217,255,.2)}
.admin-shell tbody tr{transition:background .15s ease}
.admin-shell tbody tr:hover{background:rgba(0,217,255,.05)}
.admin-shell h2{letter-spacing:-.01em}
.admin-shell p,.admin-shell li,.admin-shell h1,.admin-shell h2,.admin-shell h3,.admin-shell a,.admin-shell code{overflow-wrap:anywhere}
.admin-shell img{max-width:100%;height:auto}
.admin-shell select,.admin-shell textarea,.admin-shell input:not([type=checkbox]):not([type=radio]){max-width:100%}
.admin-shell section.bg-card,.admin-shell li.bg-card{border-radius:1.25rem}
@media (max-width:640px){.admin-shell h1{font-size:1.6rem}.admin-shell{padding-top:1rem}}
.admin-shell .grid>*{min-width:0}
.admin-shell table{border-collapse:separate;border-spacing:0}
.admin-shell thead th{font-size:.7rem;text-transform:uppercase;letter-spacing:.1em;opacity:.7;font-weight:600}
.admin-shell button:not(:disabled),.admin-shell a[class*="rounded-full"]{transition:transform .15s ease,box-shadow .2s ease,border-color .2s ease}
.admin-shell button[class*="bg-accent"]:hover:not(:disabled){box-shadow:0 0 18px -4px rgba(0,217,255,.6);transform:translateY(-1px)}
.admin-shell ::selection{background:rgba(0,217,255,.3)}
`;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { profile } = await requireStaff();
  return (
    <>
    <div className="container-np pt-4"><BrandBanner /></div>
    <div className="admin-shell np-panel container-np py-6 md:py-10 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8">
      <style>{CSS + PANEL_CSS}</style>
      <AdminNav role={profile.role} />
      <div className="admin-content min-w-0 overflow-x-auto">{children}</div>
    </div>
    </>
  );
}
