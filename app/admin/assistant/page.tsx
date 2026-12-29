import { redirect } from "next/navigation";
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
import { deleteAssistantLead } from "./actions";
import { ConfirmSubmitButton } from "../form-controls";

type Lead = {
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
  searchParams: Promise<{ q?: string; kind?: string }>;
}) {
  const params = await searchParams;
  const user = await requireAdmin();
  if (!["OWNER", "ADMIN"].includes(user.role)) redirect("/admin");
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
      SELECT "id","name","email","note","topics","tone","turnCount","createdAt" FROM "AssistantLead"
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

  const query = String(params.q || "")
    .trim()
    .toLocaleLowerCase("tr");
  const job = (l: Lead) => l.topics.includes("Hiring / collaboration");
  const matches = leads.filter(
    (l) =>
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
    ["Mesaj", stats.request ?? 0],
    ["Gemini", used + " / " + cap],
    ["Önbellek", stats.cache ?? 0],
    ["Token", (stats.tokens ?? 0).toLocaleString("tr-TR")],
  ];
  const caption: Record<string, string> = {
    "Hiring / collaboration": "İş fırsatı",
    Projects: "Projeler",
    "Technical skills": "Teknik beceriler",
    Portfolio: "Portfolyo",
    Contact: "İletişim",
  };
  return (
    <AdminShell
      title="Asistan ve talepler"
      description="Bugünkü kullanım ve son 30 günde onaylanan iletişim talepleri."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-sm">
        {user.role === "OWNER" && (
          <Link
            className="rounded-lg bg-teal-200 px-4 py-2 font-medium text-slate-950"
            href="/admin/assistant/settings"
          >
            Asistan ayarları →
          </Link>
        )}
        <span className="text-slate-400">
          {new Date().toLocaleTimeString("tr-TR", {
            timeZone: "Europe/Istanbul",
          })}{" "}
          · Dakikada bir güncellenir · <UsageRefresh />
        </span>
      </div>
      {!ready && (
        <p
          role="alert"
          className="mb-4 rounded-xl bg-amber-200/10 p-4 text-amber-200"
        >
          Bazı veriler alınamadı. Veritabanı bağlantısını kontrol edin.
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
                ? "Yalnızca site"
                : process.env.GEMINI_API_KEY?.trim()
                  ? Math.max(0, cap - used) + " sorgu kaldı"
                  : "Gemini anahtarı eksik"}{" "}
              · Pasifik saatine göre günlük
            </span>
            <span
              className={
                mailErrors || stats.failed ? "text-amber-200" : "text-teal-200"
              }
            >
              {stats.failed || 0} model hatası · {mailErrors} e-posta hatası
            </span>
          </div>
          <details className="mt-4 border-t border-white/10 pt-4 text-sm">
            <summary>Kullanım ve hata ayrıntıları</summary>
            <div className="mt-4 grid gap-4 leading-7 text-slate-300 md:grid-cols-2">
              <div>
                <h3 className="font-medium text-white">Mesajların dağılımı</h3>
                <p>
                  Gemini yanıtı {stats.success || 0} · Filtrelenen{" "}
                  {stats.filtered || 0}
                </p>
                <p>
                  Karşılama ve kısa yanıt {stats.greeting || 0} · Site{" "}
                  {stats.navigation || 0}
                </p>
                <p>
                  Özel kural yanıtı {stats.custom || 0} · Teklif{" "}
                  {stats.sales || 0} · Yönlendirme {stats.redirect || 0}
                </p>
                <p>Özel mesajlar yalnızca toplam mesaj sayısında görünür.</p>
              </div>
              <div>
                <h3 className="font-medium text-white">Sorgu sınırları</h3>
                <p>
                  Dakikada {rpm} · Ziyaretçi ağı başına günde {visitor}
                </p>
                <p>
                  Engellenen istekler · Dakika {stats.minute || 0} · Ağ{" "}
                  {stats.visitor || 0} · Gün {stats.day || 0}
                </p>
                <p>
                  Google kota hatası {stats["provider-limit"] || 0} · Anahtar
                  eksik {stats.unconfigured || 0}
                </p>
              </div>
              <div>
                <h3 className="font-medium text-white">
                  E-posta ·{" "}
                  {
                    {
                      disabled: "Kapalı",
                      "missing-address": "Adres eksik",
                      "invalid-resend-key": "Anahtar geçersiz",
                      resend: "Resend yapılandırıldı",
                    }[mailStatus()]
                  }
                </h3>
                <p>
                  Servis kabulü {stats["mail-ok"] || 0} · Yapılandırma{" "}
                  {stats["mail-config"] || 0} · Yetki {stats["mail-auth"] || 0}
                </p>
                <p>
                  Adres {stats["mail-from"] || 0} · Limit{" "}
                  {stats["mail-limit"] || 0} · Diğer {stats["mail-error"] || 0}
                </p>
              </div>
              {report && (
                <div>
                  <h3 className="font-medium text-white">
                    {report.key} haftası · UTC
                  </h3>
                  <p>
                    Ziyaretçi ağı {report.visits} · Form {report.messages}
                  </p>
                  <p>
                    Asistan talebi {report.leads} · İş fırsatı {report.jobs}
                  </p>
                </div>
              )}
            </div>
          </details>
        </SectionCard>
      )}
      <h2 className="mb-4 text-lg font-medium">
        İletişim talepleri · {matches.length}
      </h2>
      <form className="mb-5 flex flex-wrap gap-3 text-sm">
        <input
          aria-label="Talep ara"
          name="q"
          defaultValue={params.q}
          placeholder="Ad, e-posta veya not ara"
          className="min-w-0 flex-1 basis-52 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5"
        />
        <select
          aria-label="Talep türü"
          name="kind"
          defaultValue={params.kind}
          className="rounded-lg border border-white/15 bg-[#171b22] px-3 py-2"
        >
          <option value="">Tüm talepler</option>
          <option value="job">İş fırsatları</option>
        </select>
        <button className="rounded-lg bg-white px-4 py-2 text-black">
          Filtrele
        </button>
        {(query || params.kind) && (
          <Link className="p-2 text-teal-200" href="/admin/assistant">
            Temizle
          </Link>
        )}
      </form>
      {ready && !matches.length && (
        <p className="rounded-xl border border-white/10 p-6 text-sm text-slate-400">
          Gösterilecek talep yok.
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
                  {l.createdAt.toLocaleString("tr-TR", {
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
                  Yanıtla
                </a>
                <form action={deleteAssistantLead}>
                  <input type="hidden" name="id" value={l.id} />
                  <ConfirmSubmitButton
                    title="Talep silinsin mi?"
                    description="Bu iletişim kaydı kalıcı olarak silinir."
                    confirmLabel="Sil"
                  >
                    Sil
                  </ConfirmSubmitButton>
                </form>
              </div>
            </div>
            {l.note && (
              <p className="my-4 whitespace-pre-wrap text-sm leading-6 text-slate-200">
                {l.note}
              </p>
            )}
            <p className="mt-3 text-xs text-slate-400">
              {l.topics.map((t) => caption[t] || t).join(" · ")} · {l.turnCount}{" "}
              mesaj ·{" "}
              {l.tone.startsWith("Tense")
                ? "Gergin"
                : l.tone.startsWith("Courteous")
                  ? "Nazik"
                  : "Nötr"}{" "}
              üslup
            </p>
          </article>
        ))}
      </div>
    </AdminShell>
  );
}
