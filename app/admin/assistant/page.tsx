import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {weeklyReport} from "@/lib/weekly";
import {options} from "@/lib/ai/options";
import Link from "next/link";
import { pacificDay } from "@/lib/ai/assistant-control";
import { AdminShell } from "../admin-shell";
import { deleteAssistantLead } from "./actions";
import { ConfirmSubmitButton } from "../form-controls";

type Lead = { id:string; name:string; email:string; note:string; topics:string[]; tone:string; turnCount:number; createdAt:Date };
export const dynamic="force-dynamic";
export default async function AssistantLeadsPage(){
  const user=await requireAdmin();
  if(!["OWNER","ADMIN"].includes(user.role)) redirect("/admin");
  let leads:Lead[]=[];
  let report:Awaited<ReturnType<typeof weeklyReport>>|undefined,cap=0;
  let used=0,ready=true;
  try{
    await prisma.$executeRaw`DELETE FROM "AssistantLead" WHERE "createdAt" < NOW() - INTERVAL '30 days'`;
    await prisma.$executeRaw`DELETE FROM "AssistantRateBucket" WHERE "updatedAt" < NOW() - INTERVAL '7 days'`;
    leads=await prisma.$queryRaw<Lead[]>`
      SELECT "id","name","email","note","topics","tone","turnCount","createdAt" FROM "AssistantLead"
      WHERE "createdAt" >= NOW() - INTERVAL '30 days' ORDER BY "createdAt" DESC LIMIT 100`;
    const rows=await prisma.$queryRaw<Array<{count:number}>>`
      SELECT "count" FROM "AssistantRateBucket" WHERE "key" = ${"gemini:day:"+pacificDay()}`;
    report=await weeklyReport();cap=(await options()).daily;
    used=rows[0]?.count??0;
  }catch{ready=false;}

  return <AdminShell title="Assistant leads" description="Review consented contact requests and the assistant's application-wide Gemini usage.">
    {!ready?<p className="rounded-xl border border-amber-200/20 bg-amber-200/5 p-4 text-sm text-amber-100">Assistant tables are not ready. Apply the database migration before enabling the assistant.</p>:<>
      {user.role==="OWNER"&&<Link className="mb-4 inline-block text-emerald-200" href="/admin/assistant/settings">Rules, limits & private replies →</Link>}
      {report&&<section className="mb-5 rounded-xl border border-white/10 p-5 text-sm leading-7">
        <h2>Week of {report.key} · UTC</h2>
        <p className="text-white/65">Visitor networks (Vercel analytics enabled only) {report.visits} · Form messages {report.messages} · Assistant leads {report.leads} · Potential collaborations among leads {report.jobs}</p>
      </section>}
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <section className="rounded-xl border border-white/10 bg-white/[0.035] p-5"><p className="text-sm text-white/55">Gemini requests today</p><p className="mt-2 text-3xl font-medium tabular-nums">{used}<span className="text-lg text-white/40"> / {cap}</span></p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-200" style={{width:Math.min(100,used/cap*100)+"%"}}/></div><p className="mt-2 text-xs text-white/40">Application cap · resets at midnight Pacific time</p></section>
        <section className="rounded-xl border border-white/10 bg-white/[0.035] p-5"><p className="text-sm text-white/55">Recent contact requests</p><p className="mt-2 text-3xl font-medium tabular-nums">{leads.length}</p><p className="mt-3 text-xs text-white/40">Up to 100 requests from the last 30 days</p></section>
      </div>
      <p className="mb-4 text-sm leading-6 text-white/50">Only submitted contact details, an optional note, and approximate conversation topic and language-style labels are shown. Labels describe text, not a person. No chat transcript is retained.</p>
      {!leads.length?<div className="rounded-xl border border-white/10 p-8 text-center text-sm text-white/50">No consented contact requests yet.</div>:<div className="grid gap-3">
        {leads.map(lead=><article key={lead.id} className="rounded-xl border border-white/10 bg-white/[0.025] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><h2 className="break-words text-lg font-medium">{lead.name}</h2><a href={`mailto:${lead.email}`} className="break-all text-sm text-emerald-100 hover:underline">{lead.email}</a><p className="mt-1 text-xs text-white/40">{new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Istanbul"}).format(lead.createdAt)}</p></div><form action={deleteAssistantLead}><input type="hidden" name="id" value={lead.id}/><ConfirmSubmitButton title="Delete this contact request?" description="This permanently removes the submitted contact data." className="border border-white/10 bg-white/5 text-white/70 hover:bg-red-400/10">Delete</ConfirmSubmitButton></form></div>
          <div className="mt-4 flex flex-wrap gap-2">{lead.topics.map(topic=><span key={topic} className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-white/70">{topic}</span>)}<span className="rounded-full bg-emerald-200/10 px-2.5 py-1 text-xs text-emerald-100">{lead.tone}</span><span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-white/50">{lead.turnCount} analyzed turns</span></div>
          {lead.note&&<p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-white/75">{lead.note}</p>}
        </article>)}
      </div>}
    </>}
  </AdminShell>;
}
