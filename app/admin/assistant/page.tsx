import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {weeklyReport} from "@/lib/weekly";
import {options} from "@/lib/ai/options";
import Link from "next/link";
import { mailStatus } from "@/lib/notify-owner";
import { UsageRefresh } from "./UsageRefresh";
import { dailyStats } from "@/lib/ai/usage";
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
  let stats:Record<string,number>={};
  let used=0,ready=true,rpm=0,visitor=0;
  try{
    leads=await prisma.$queryRaw<Lead[]>`
      SELECT "id","name","email","note","topics","tone","turnCount","createdAt" FROM "AssistantLead"
      WHERE "createdAt" >= NOW() - INTERVAL '30 days' ORDER BY "createdAt" DESC LIMIT 100`;
    stats=await dailyStats();
    report=await weeklyReport().catch(()=>undefined);
    ({daily:cap,rpm,visitor}=await options());
    used=stats.gemini??0;
  }catch{ready=false;}

  return <AdminShell title="Asistan ve iletişim talepleri" description="Tüm ziyaretçilerin kullanımını ve onaylı iletişim taleplerini buradan izleyebilirsiniz.">
    {!ready?<p className="rounded-xl border border-amber-200/20 bg-amber-200/5 p-4 text-sm text-amber-100">Assistant tables are not ready. Apply the database migration before enabling the assistant.</p>:<>
      {user.role==="OWNER"&&<Link className="mb-4 inline-block text-emerald-200" href="/admin/assistant/settings">Kurallar, sınırlar ve özel yanıtlar →</Link>}
      {report&&<section className="mb-5 rounded-xl border border-white/10 p-5 text-sm leading-7">
        <h2>{report.key} haftası · UTC</h2>
        <p className="text-white/65">Tahmini ziyaretçi ağı {report.visits} · Form mesajı {report.messages} · Asistan talebi {report.leads} · Olası iş birliği {report.jobs}</p>
      </section>}
      <section className="mb-5 rounded-xl border border-white/10 p-5 text-sm leading-7">
        <h2>Bugünkü kullanım · Pasifik gece yarısında sıfırlanır</h2>
        <p>Alınan mesajlar {stats.request??0} · Gemini için ayrılan sorgu {used} · Kalan {Math.max(0,cap-used)} · Önbellek {stats.cache??0}</p>
        <p>Gemini’den dönen yanıt {stats.success??0} · Hatalar {stats.failed??0} · Toplam token {stats.tokens??0}</p>
        <p>Site içi yanıtlar · Karşılama ve kısa yanıt {stats.greeting??0} · Bölüm bağlantıları {stats.navigation??0} · Teklif görüşmesi {stats.sales??0} · Konu veya güvenlik yönlendirmesi {stats.redirect??0}</p>
        <p>Gemini öncesi engeller · Dakika sınırı {stats.minute??0} · Ziyaretçi ağı sınırı {stats.visitor??0} · Site günlük sınırı {stats.day??0} · Anahtar eksik {stats.unconfigured??0}</p>
        <p>Google kota hatası (429) {stats["provider-limit"]??0} · Yanıtı filtrelenen {stats.filtered??0}</p>
        <p className="text-white/65">Dakikada {rpm} istek ve ziyaretçi ağı başına günde {visitor} istek sınırı var. Önbellek ve site yanıtları Gemini kotasından düşmez. Özel mesajlar yalnızca toplam mesaj sayısına dahildir.</p>
        <p>Gemini anahtarı {process.env.GEMINI_API_KEY?.trim()?"tanımlı":"eksik"} · E-posta bildirimleri {({"disabled":"kapalı","missing-address":"adres eksik","invalid-resend-key":"Resend anahtarı geçersiz","resend":"Resend yapılandırıldı"})[mailStatus()]}</p>
        <p>Posta servisi kabulü {stats["mail-ok"]??0} · Yapılandırma hatası {stats["mail-config"]??0} · Yetki hatası {stats["mail-auth"]??0} · Gönderici veya adres hatası {stats["mail-from"]??0} · Limit {stats["mail-limit"]??0} · Diğer {stats["mail-error"]??0}</p>
        <p className="text-white/60">Son güncelleme {new Date().toLocaleTimeString("tr-TR",{timeZone:"Europe/Istanbul"})} (Türkiye) · Sayfa açıkken her dakika yenilenir · <UsageRefresh/></p>
      </section>
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <section className="rounded-xl border border-white/10 bg-white/[0.035] p-5"><p className="text-sm text-white/55">Bugünkü Gemini kullanımı</p><p className="mt-2 text-3xl font-medium tabular-nums">{used}<span className="text-lg text-white/40"> / {cap}</span></p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-200" style={{width:Math.min(100,used/cap*100)+"%"}}/></div><p className="mt-2 text-xs text-white/40">Sitenin günlük sınırı</p></section>
        <section className="rounded-xl border border-white/10 bg-white/[0.035] p-5"><p className="text-sm text-white/55">Son iletişim talepleri</p><p className="mt-2 text-3xl font-medium tabular-nums">{leads.length}</p><p className="mt-3 text-xs text-white/40">Son 30 günün en yeni 100 talebi</p></section>
      </div>
      <p className="mb-4 text-sm leading-6 text-white/50">Yalnızca onaylanan iletişim bilgileri, not ve tahmini konu ile üslup etiketleri gösterilir. Sohbetin tamamı kaydedilmez.</p>
      {!leads.length?<div className="rounded-xl border border-white/10 p-8 text-center text-sm text-white/50">Henüz onaylanmış bir talep yok.</div>:<div className="grid gap-3">
        {leads.map(lead=><article id={"lead-"+lead.id} key={lead.id} className="rounded-xl border border-white/10 bg-white/[0.025] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><h2 className="break-words text-lg font-medium">{lead.name}</h2><a href={`mailto:${lead.email}`} className="break-all text-sm text-emerald-100 hover:underline">{lead.email}</a><p className="mt-1 text-xs text-white/40">{new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Istanbul"}).format(lead.createdAt)}</p></div><form action={deleteAssistantLead}><input type="hidden" name="id" value={lead.id}/><ConfirmSubmitButton title="Delete this contact request?" description="This permanently removes the submitted contact data." className="border border-white/10 bg-white/5 text-white/70 hover:bg-red-400/10">Delete</ConfirmSubmitButton></form></div>
          <div className="mt-4 flex flex-wrap gap-2">{lead.topics.map(topic=><span key={topic} className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-white/70">{topic}</span>)}<span className="rounded-full bg-emerald-200/10 px-2.5 py-1 text-xs text-emerald-100">{lead.tone}</span><span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-white/50">{lead.turnCount} analyzed turns</span></div>
          {lead.note&&<p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-white/75">{lead.note}</p>}
        </article>)}
      </div>}
    </>}
  </AdminShell>;
}
