import { UsageChart } from "./UsageChart";
import { getSiteSettings } from "@/lib/portfolio-data";
import { usageHistory, conversions } from "@/lib/ai/usage";
import { adminTr } from "@/app/admin/locale";
import { can } from "@/lib/admin-access";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { weeklyReport } from "@/lib/weekly";
import { options } from "@/lib/ai/options";
import Link from "next/link";
import { mailStatus } from "@/lib/notify-owner";
import { UsageRefresh } from "./UsageRefresh";
import { dailyStats } from "@/lib/ai/usage";
import { SectionCard } from "../admin-ui";
import { AdminShell } from "../admin-shell";
import { stages, stageOf } from "@/lib/ai/insights";
import { deleteAssistantLead, setStage } from "./actions";
import { ConfirmSubmitButton } from "../form-controls";

type Lead = {
  stage: string | null;
  version: string | null;
  id: string;
  name: string;
  email: string;
  note: string;
  topics: string[];
  tone: string;
  turnCount: number;
  createdAt: Date;
};
export const dynamic = "force-dynamic";
export default async function AssistantLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    kind?: string;
    stage?: string;
    conflict?: string;
  }>;
}) {
  const tr = await adminTr();

  const params = await searchParams;
  const user = await requireAdmin("inbox.manage");
  let leads: Lead[] = [];
  let report: Awaited<ReturnType<typeof weeklyReport>> | undefined,
    cap = 0;
  let mode = "";
  let stats: Record<string, number> = {};
  let used = 0,
    ready = true,
    rpm = 0,
    visitor = 0;
  try {
    leads = await prisma.$queryRaw<Lead[]>`
      SELECT l.id,l.name,l.email,l.note,l.topics,l.tone,l."turnCount",l."createdAt",s.id AS version, s."afterJson" #>> '{}' AS stage FROM "AssistantLead" l
      LEFT JOIN LATERAL (SELECT id,"afterJson" FROM "AdminAuditLog"
        WHERE "entityType"='LeadStage' AND "entityId"=l.id ORDER BY "createdAt" DESC,id DESC LIMIT 1) s ON TRUE
      WHERE "createdAt" >= NOW() - INTERVAL '30 days' ORDER BY "createdAt" DESC LIMIT 900`;
    stats = await dailyStats();
    report = await weeklyReport().catch(() => undefined);
    const config = await options();
    ({ daily: cap, rpm, visitor } = config);
    mode = config.policy.mode;
    used = stats.gemini ?? 0;
  } catch {
    ready = false;
  }

  const [days, funnel, settings] = await Promise.all([
    usageHistory().catch(() => null),
    conversions().catch(() => null),
    getSiteSettings(),
  ]);
  const samples = (stats["probe-hit"] ?? 0) + (stats["probe-miss"] ?? 0);
  const ratio = funnel?.chats
    ? new Intl.NumberFormat(tr ? "tr-TR" : "en-US", {
        style: "percent",
        maximumFractionDigits: 1,
      }).format(funnel.jobs / funnel.chats)
    : "—";
  const query = String(params.q || "")
    .trim()
    .toLocaleLowerCase("tr");
  const job = (l: Lead) => l.topics.includes("Hiring / collaboration");
  const matches = leads.filter(
    (l) =>
      (!params.stage || stageOf(l.stage) === params.stage) &&
      (params.kind !== "job" || job(l)) &&
      [l.name, l.email, l.note].some(
        (s) => s?.toLocaleLowerCase("tr").includes(query),
      ),
  );
  const mailErrors = [
    "mail-config",
    "mail-auth",
    "mail-from",
    "mail-limit",
    "mail-error",
  ].reduce((n, k) => n + (stats[k] || 0), 0);
  const tiles = [
    [tr ? "Mesaj" : "Messages", stats.request ?? 0],
    ["Gemini", used + " / " + cap],
    [tr ? "Önbellek" : "Cache hits", stats.cache ?? 0],
    ["Token", (stats.tokens ?? 0).toLocaleString(tr ? "tr-TR" : "en-US")],
  ];
  const stageOptions = Object.entries(stages).map(([k, v]) => (
    <option key={k} value={k}>
      {v[tr ? 1 : 0]}
    </option>
  ));
  const caption: Record<string, string> = {
    "Hiring / collaboration": tr ? "İş fırsatı" : "Job opportunity",
    Projects: tr ? "Projeler" : "Projects",
    "Technical skills": tr ? "Teknik beceriler" : "Technical skills",
    Portfolio: tr ? "Portfolyo" : "Portfolio",
    Contact: tr ? "İletişim" : "Contact",
  };
  return (
    <AdminShell
      title={tr ? "Asistan ve talepler" : "Assistant & leads"}
      description={
        tr
          ? "Bugünkü kullanım ve son 30 günde onaylanan iletişim talepleri."
          : "Today’s usage and contact requests submitted in the last 30 days."
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-sm">
        {can(user.role, "assistant.configure") && (
          <Link
            className="rounded-lg bg-teal-200 px-4 py-2 font-medium text-slate-950"
            href="/admin/assistant/settings"
          >
            {tr ? "Asistan ayarları →" : "Assistant settings →"}
          </Link>
        )}
        <span className="text-slate-400">
          {new Date().toLocaleTimeString(tr ? "tr-TR" : "en-US", {
            timeZone: "Europe/Istanbul",
          })}{" "}
          {tr ? "· Dakikada bir güncellenir ·" : "· Refreshes every minute ·"}{" "}
          <UsageRefresh />
        </span>
      </div>
      {!ready && (
        <p
          role="alert"
          className="mb-4 rounded-xl bg-amber-200/10 p-4 text-amber-200"
        >
          {tr
            ? "Bazı veriler alınamadı. Veritabanı bağlantısını kontrol edin."
            : "Some data is unavailable. Check the database connection."}
        </p>
      )}
      {ready && (
        <SectionCard className="mb-6">
          <div id="usage" className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {tiles.map(([label, n]) => (
              <div key={label}>
                <p className="text-sm text-slate-400">{label}</p>
                <p className="mt-1 text-2xl font-medium tabular-nums">{n}</p>
              </div>
            ))}
          </div>
          <div className="my-4 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-teal-300"
              style={{ width: Math.min(100, (used / cap) * 100) + "%" }}
            />
          </div>
          <div className="flex flex-wrap justify-between gap-2 text-sm text-slate-400">
            <span>
              {mode === "site"
                ? tr
                  ? "Yalnızca site"
                  : "Site only"
                : process.env.GEMINI_API_KEY?.trim()
                  ? Math.max(0, cap - used) +
                    " " +
                    (tr ? "sorgu kaldı" : "requests remaining")
                  : tr
                    ? "Gemini anahtarı eksik"
                    : "Gemini key missing"}{" "}
              {tr
                ? "· Pasifik saatine göre günlük"
                : "· Daily reset at midnight Pacific time"}
            </span>
            <span
              className={
                mailErrors || stats.failed ? "text-amber-200" : "text-teal-200"
              }
            >
              {stats.failed || 0} {tr ? "model hatası ·" : "model errors ·"}{" "}
              {mailErrors} {tr ? "e-posta hatası" : "email errors"}
            </span>
          </div>
          {samples > 0 && (
            <p className="mt-3 text-sm text-slate-300">
              {tr
                ? "Bugün örnek sorularda beklenen terimi içeren Gemini yanıtları"
                : "Gemini sample replies containing an expected term today"}{" "}
              · {stats["probe-hit"] ?? 0}/{samples}
            </p>
          )}
          {!settings.analyticsEnabled && (
            <Link
              href="/admin/settings"
              className="mt-4 block text-sm text-amber-200"
            >
              {tr
                ? "Ziyaret, konuşma ve konu ölçümü kapalı. Site ayarlarına git"
                : "Visitor, chat and topic analytics are off. Open site settings"}{" "}
              →
            </Link>
          )}
          {funnel ? (
            <section className="mt-5 rounded-xl border border-teal-200/15 bg-teal-300/[.035] p-4">
              <h2 className="text-sm font-medium text-teal-200">
                {tr
                  ? "Sohbetten iş teklifine · Son 30 gün"
                  : "Chat to job offer · Last 30 days"}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  [tr ? "Sohbet" : "Chats", funnel.chats],
                  [tr ? "Onaylı talep" : "Consented leads", funnel.leads],
                  [tr ? "İş teklifi" : "Job offers", funnel.jobs],
                  [tr ? "Dönüşüm" : "Conversion", ratio],
                ].map(([label, n]) => (
                  <div key={label}>
                    <p className="text-xs text-slate-400">{label}</p>
                    <p className="mt-1 text-xl tabular-nums">{n}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-400">
                {tr
                  ? "Ölçülen tekil sohbetlerden onaylı iş teklifine dönüşenlerin oranı. Silinen talepler hariç."
                  : "Share of measured chat sessions with a consented job offer. Deleted leads are excluded."}
              </p>
            </section>
          ) : (
            <p>
              {tr
                ? "Dönüşüm verisi alınamadı."
                : "Conversion data unavailable."}
            </p>
          )}
          {days ? (
            <UsageChart
              days={days}
              owner={can(user.role, "assistant.configure")}
            />
          ) : (
            <p>{tr ? "Geçmiş alınamadı" : "History unavailable"}</p>
          )}
          <details className="mt-4 border-t border-white/10 pt-4 text-sm">
            <summary>
              {tr ? "Kullanım ve hata ayrıntıları" : "Usage and error details"}
            </summary>
            <div className="mt-4 grid gap-4 leading-7 text-slate-300 md:grid-cols-2">
              <div>
                <h3 className="font-medium text-white">
                  {tr ? "Mesajların dağılımı" : "Message breakdown"}
                </h3>
                <p>
                  {tr ? "Gemini yanıtı" : "Gemini replies"} {stats.success || 0}{" "}
                  {tr ? "· Filtrelenen" : "· Filtered"} {stats.filtered || 0}
                </p>
                <p>
                  {tr
                    ? "Karşılama ve kısa yanıt"
                    : "Greetings and short replies"}{" "}
                  {stats.greeting || 0} {tr ? "· Site" : "· Site"}{" "}
                  {stats.navigation || 0}
                </p>
                <p>
                  {tr ? "Özel kural yanıtı" : "Custom replies"}{" "}
                  {stats.custom || 0} {tr ? "· Teklif" : "· Proposals"}{" "}
                  {stats.sales || 0} {tr ? "· Yönlendirme" : "· Redirects"}{" "}
                  {stats.redirect || 0}
                </p>
                <p>
                  {tr
                    ? "Özel mesajlar yalnızca toplam mesaj sayısında görünür."
                    : "Private messages count only toward the message total."}
                </p>
              </div>
              <div>
                <h3 className="font-medium text-white">
                  {tr ? "Sorgu sınırları" : "Request limits"}
                </h3>
                <p>
                  {tr ? "Dakikada" : "Per minute"} {rpm}{" "}
                  {tr
                    ? "· Ziyaretçi ağı başına günde"
                    : "· Per visitor network per day"}{" "}
                  {visitor}
                </p>
                <p>
                  {tr
                    ? "Engellenen istekler · Dakika"
                    : "Blocked requests · Minute"}{" "}
                  {stats.minute || 0} {tr ? "· Ağ" : "· Network"}{" "}
                  {stats.visitor || 0} {tr ? "· Gün" : "· Day"} {stats.day || 0}
                </p>
                <p>
                  {tr ? "Google kota hatası" : "Google quota errors"}{" "}
                  {stats["provider-limit"] || 0}{" "}
                  {tr ? "· Anahtar eksik" : "· Missing key"}{" "}
                  {stats.unconfigured || 0}
                </p>
              </div>
              <div>
                <h3 className="font-medium text-white">
                  {tr ? "E-posta ·" : "Email ·"}{" "}
                  {
                    {
                      disabled: tr ? "Kapalı" : "Off",
                      "missing-address": tr ? "Adres eksik" : "Missing address",
                      "invalid-resend-key": tr
                        ? "Anahtar geçersiz"
                        : "Invalid key",
                      resend: tr
                        ? "Resend yapılandırıldı"
                        : "Resend configured",
                    }[mailStatus()]
                  }
                </h3>
                <p>
                  {tr ? "Servis kabulü" : "Accepted by service"}{" "}
                  {stats["mail-ok"] || 0}{" "}
                  {tr ? "· Yapılandırma" : "· Configuration"}{" "}
                  {stats["mail-config"] || 0}{" "}
                  {tr ? "· Yetki" : "· Authorization"} {stats["mail-auth"] || 0}
                </p>
                <p>
                  {tr ? "Adres" : "Address"} {stats["mail-from"] || 0}{" "}
                  {tr ? "· Limit" : "· Limit"} {stats["mail-limit"] || 0}{" "}
                  {tr ? "· Diğer" : "· Other"} {stats["mail-error"] || 0}
                </p>
              </div>
              {report && (
                <div>
                  <h3 className="font-medium text-white">
                    {report.key} {tr ? "haftası · UTC" : "week · UTC"}
                  </h3>
                  <p>
                    {tr ? "Ziyaretçi ağı" : "Visitor networks"} {report.visits}{" "}
                    {tr ? "· Form" : "· Forms"} {report.messages}
                  </p>
                  <p>
                    {tr ? "Asistan talebi" : "Assistant leads"} {report.leads}{" "}
                    {tr ? "· İş fırsatı" : "· Opportunities"} {report.jobs}
                  </p>
                </div>
              )}
            </div>
          </details>
        </SectionCard>
      )}
      <h2 className="mb-4 text-lg font-medium">
        {tr ? "İletişim talepleri ·" : "Contact requests ·"} {matches.length}
      </h2>
      <form className="mb-5 flex flex-wrap gap-3 text-sm">
        <input
          aria-label={tr ? "Talep ara" : "Search requests"}
          name="q"
          defaultValue={params.q}
          placeholder={
            tr ? "Ad, e-posta veya not ara" : "Search by name, email or note"
          }
          className="min-w-0 flex-1 basis-52 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5"
        />
        <select
          aria-label={tr ? "Talep türü" : "Request type"}
          name="kind"
          defaultValue={params.kind}
          className="rounded-lg border border-white/15 bg-[#171b22] px-3 py-2"
        >
          <option value="">{tr ? "Tüm talepler" : "All requests"}</option>
          <option value="job">
            {tr ? "İş fırsatları" : "Job opportunities"}
          </option>
        </select>
        <select
          className="rounded-lg border border-white/15 bg-[#171b22] px-3 py-2"
          name="stage"
          aria-label={tr ? "Durum" : "Status"}
          defaultValue={params.stage}
        >
          <option value="">{tr ? "Tüm durumlar" : "All statuses"}</option>
          {stageOptions}
        </select>
        <button className="rounded-lg bg-white px-4 py-2 text-black">
          {tr ? "Filtrele" : "Filter"}
        </button>
        {(query || params.kind || params.stage) && (
          <Link className="p-2 text-teal-200" href="/admin/assistant">
            {tr ? "Temizle" : "Clear"}
          </Link>
        )}
      </form>
      {params.conflict && (
        <p role="alert">
          {tr
            ? "Talep değişti veya silindi. Güncel kaydı kontrol edin."
            : "The lead changed or was removed. Check the latest record."}
        </p>
      )}
      {ready && !matches.length && (
        <p className="rounded-xl border border-white/10 p-6 text-sm text-slate-400">
          {tr ? "Gösterilecek talep yok." : "No requests to display."}
        </p>
      )}
      <div className="grid gap-3">
        {matches.map((l) => (
          <article
            id={"lead-" + l.id}
            key={l.id}
            className="scroll-mt-5 rounded-xl border border-white/10 bg-[#12161c] p-5 target:border-teal-300"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-medium">{l.name}</h3>
                <p className="mt-1 text-sm text-slate-400">
                  {l.email} ·{" "}
                  {l.createdAt.toLocaleString(tr ? "tr-TR" : "en-US", {
                    timeZone: "Europe/Istanbul",
                  })}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={
                    "mailto:" + encodeURIComponent(l.email).replace("%40", "@")
                  }
                  className="rounded-lg bg-teal-200/10 px-4 py-2 text-sm text-teal-200"
                >
                  {tr ? "Yanıtla" : "Reply"}
                </a>
                <form action={deleteAssistantLead}>
                  <input type="hidden" name="id" value={l.id} />
                  <ConfirmSubmitButton
                    title={tr ? "Talep silinsin mi?" : "Delete request?"}
                    description={
                      tr
                        ? "Bu iletişim kaydı kalıcı olarak silinir."
                        : "This permanently deletes the contact record."
                    }
                    confirmLabel={tr ? "Sil" : "Delete"}
                  >
                    {tr ? "Sil" : "Delete"}
                  </ConfirmSubmitButton>
                </form>
              </div>
            </div>
            <form
              action={setStage}
              className="my-3 flex flex-wrap items-center gap-3 text-sm"
            >
              <input type="hidden" name="id" value={l.id} />
              <input type="hidden" name="version" value={l.version ?? ""} />
              <label>
                {tr ? "Durum" : "Status"}{" "}
                <select
                  key={l.version}
                  name="stage"
                  defaultValue={stageOf(l.stage)}
                  className="ml-2 rounded-lg border border-white/15 bg-[#171b22] p-2"
                >
                  {stageOptions}
                </select>
              </label>
              <button className="rounded-lg bg-teal-300/10 px-3 py-2 text-teal-200">
                {tr ? "Durumu kaydet" : "Save status"}
              </button>
            </form>
            {l.note && (
              <p className="my-4 whitespace-pre-wrap text-sm leading-6 text-slate-200">
                {l.note}
              </p>
            )}
            <p className="mt-3 text-xs text-slate-400">
              {l.topics.map((t) => caption[t] || t).join(" · ")} · {l.turnCount}{" "}
              {tr ? "mesaj ·" : "messages ·"}{" "}
              {l.tone.startsWith("Tense")
                ? tr
                  ? "Gergin"
                  : "Tense"
                : l.tone.startsWith("Courteous")
                  ? tr
                    ? "Nazik"
                    : "Courteous"
                  : tr
                    ? "Nötr"
                    : "Neutral"}{" "}
              {tr ? "üslup" : "tone"}
            </p>
          </article>
        ))}
      </div>
    </AdminShell>
  );
}
