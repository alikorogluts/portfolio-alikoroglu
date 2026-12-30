"use client";
import { useAdminTr } from "@/app/admin/language";
import { useState } from "react";
import { Plus, Trash2, FlaskConical } from "lucide-react";
import {
  actions,
  normalize,
  policySchema,
  routeQuestion,
  type Policy,
  type Rule,
} from "@/lib/ai/routing";
import { catalog, approvedQuestion } from "@/lib/ai/approved-questions";
import { SubmitButton } from "../../form-controls";

const input =
  "mt-1.5 w-full rounded-lg border border-white/15 bg-[#111419] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/70";
const box =
  "rounded-xl border border-white/10 bg-white/[.025] p-4 sm:p-5 space-y-4";
const title = "font-medium text-base text-white";
const hint = "text-sm leading-6 text-slate-400";
export function PolicyEditor({
  initial,
  suggested,
  children,
}: {
  initial: Policy;
  suggested: string;
  children: React.ReactNode;
}) {
  const tr = useAdminTr();

  const labels = {
    ...(tr
      ? actions
      : {
          gemini: "Ask Gemini",
          offer: "Start a proposal",
          reply: "Reply directly",
          block: "Block topic",
        }),
    auto: tr ? "Otomatik değerlendirme" : "Automatic routing",
    protected: tr
      ? "Gizlilik veya güvenlik denetimi"
      : "Privacy or security check",
    media: tr ? "Medya filtresi" : "Media filter",
  };
  const [p, set] = useState(initial);
  const [sample, test] = useState(suggested);
  const patch = (changes: Partial<Policy>) => set({ ...p, ...changes });
  const update = (i: number, change: Partial<Rule>) =>
    patch({
      routes: p.routes.map((r, j) => (j === i ? { ...r, ...change } : r)),
    });
  const [search, filter] = useState("");
  function editQuestion(q: string, index: number) {
    const target = index < 0 ? p.routes.length : index;
    if (index < 0)
      patch({
        routes: [
          ...p.routes,
          { trigger: q, match: "exact", action: "gemini", value: q },
        ],
      });
    test(q);
    requestAnimationFrame(
      () => document.getElementById("rule-" + target)?.focus(),
    );
  }
  const valid = policySchema.safeParse(p);
  const preview = valid.success ? routeQuestion(valid.data, sample) : null;
  return (
    <>
      <input name="policy" type="hidden" value={JSON.stringify(p)} />
      {suggested && (
        <div className={box}>
          <p>
            {tr
              ? "Yanıtsız konu için örnek ifade"
              : "Suggested phrase for unanswered topic"}{" "}
            · {suggested}
          </p>
          <button
            type="button"
            className="rounded-lg bg-teal-200 px-3 py-2 text-black"
            onClick={() => {
              let i = p.routes.findIndex(
                (r) =>
                  r.match === "phrase" &&
                  normalize(r.trigger) === normalize(suggested),
              );
              if (i < 0) {
                if (p.routes.length >= 50) return;
                i = p.routes.length;
                patch({
                  routes: [
                    ...p.routes,
                    {
                      trigger: suggested,
                      match: "phrase",
                      action: "offer",
                      value: "",
                    },
                  ],
                });
              }
              requestAnimationFrame(
                () => document.getElementById("rule-" + i)?.focus(),
              );
            }}
          >
            {tr ? "Kuralı hazırla" : "Prepare rule"}
          </button>
        </div>
      )}
      <section className={box}>
        <h2 className={title}>
          {tr ? "Yanıt tercihleri" : "Response preferences"}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <label>
            {tr ? "Kaynak" : "Source"}
            <select
              className={input}
              value={p.mode}
              onChange={(e) =>
                patch({ mode: e.target.value as Policy["mode"] })
              }
            >
              <option value="auto">
                {tr ? "Gemini ve site" : "Gemini and site"}
              </option>
              <option value="site">{tr ? "Yalnızca site" : "Site only"}</option>
            </select>
          </label>
          <label>
            {tr ? "Anlatım" : "Style"}
            <select
              className={input}
              value={p.style}
              onChange={(e) =>
                patch({ style: e.target.value as Policy["style"] })
              }
            >
              <option value="normal">{tr ? "Dengeli" : "Balanced"}</option>
              <option value="brief">{tr ? "Kısa" : "Brief"}</option>
              <option value="technical">{tr ? "Teknik" : "Technical"}</option>
            </select>
          </label>
          <label>
            {tr ? "Önbellek (dakika)" : "Cache duration (minutes)"}
            <input
              className={input}
              type="number"
              required
              min={0}
              max={1440}
              value={p.cacheMinutes}
              onChange={(e) => patch({ cacheMinutes: Number(e.target.value) })}
            />
          </label>
        </div>
        <p className={hint}>
          {tr
            ? "Önbelleği kapatmak için 0 girin. Ayarları kaydettiğinizde eski yanıtlar kullanılmaz."
            : "Enter 0 to disable caching. Saving settings invalidates previous answers."}
        </p>
        <div className="flex flex-wrap gap-5">
          {(["sales", "media", "bubble"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-teal-300"
                checked={p[k]}
                onChange={(e) => patch({ [k]: e.target.checked })}
              />
              {k === "sales"
                ? tr
                  ? "Teklifleri otomatik tanı"
                  : "Detect proposals automatically"
                : k === "bubble"
                  ? tr
                    ? "Açılış balonunu göster"
                    : "Show welcome bubble"
                  : tr
                    ? "Medya üretim isteklerini filtrele"
                    : "Filter media generation requests"}
            </label>
          ))}
        </div>
      </section>
      <section className={box}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={title}>
            {tr ? "Özel kurallar ·" : "Custom rules ·"} {p.routes.length}/50
          </h2>
          <button
            type="button"
            disabled={p.routes.length >= 50}
            onClick={() =>
              patch({
                routes: [
                  ...p.routes,
                  { match: "phrase", trigger: "", action: "gemini", value: "" },
                ],
              })
            }
            className="flex items-center gap-2 rounded-lg bg-teal-300/10 px-3 py-2 text-teal-200"
          >
            <Plus size={16} />
            {tr ? "Kural ekle" : "Add rule"}
          </button>
        </div>
        <p className={hint}>
          {tr
            ? "Önce gizlilik ve engel listesi, ardından tam eşleşmeler, sonra sırayla ifade kuralları uygulanır. Eşleşme yoksa otomatik akış devam eder. Özel kurallar medya ve teklif tercihlerinden önce gelir."
            : "Privacy checks and blocked phrases take priority. Exact matches run before phrase rules in list order. Custom rules override media and proposal preferences. Otherwise, automatic routing applies."}
        </p>
        <details className="rounded-lg border border-white/10 p-3">
          <summary className="cursor-pointer font-medium text-teal-200">
            {tr ? "Yerleşik soruları düzenle" : "Edit built-in questions"} ·{" "}
            {catalog.length}
          </summary>
          <p className={hint}>
            {tr
              ? "Düzenle ile tam eşleşme ekleyin. Varsayılana dönmek için ilgili kuralı kaldırıp kaydedin."
              : "Edit creates an exact match. Remove the override and save to restore the default."}
          </p>
          <input
            type="search"
            className={input}
            placeholder={tr ? "Soru ara" : "Search questions"}
            value={search}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
            onChange={(e) => filter(e.target.value)}
          />
          <ul className="max-h-72 divide-y divide-white/10 overflow-y-auto">
            {catalog
              .filter((q) => normalize(q).includes(normalize(search)))
              .map((q) => {
                const index = p.routes.findIndex(
                  (r) =>
                    r.match === "exact" &&
                    normalize(r.trigger) === normalize(q),
                );
                return (
                  <li
                    key={q}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <span>{q}</span>
                    <button
                      type="button"
                      className="shrink-0 rounded-md bg-teal-200/10 px-3 py-2 text-teal-200 disabled:opacity-40"
                      disabled={index < 0 && p.routes.length >= 50}
                      onClick={() => editQuestion(q, index)}
                    >
                      {index < 0
                        ? tr
                          ? "Düzenle"
                          : "Edit"
                        : tr
                          ? "Kuralı aç"
                          : "Open rule"}
                    </button>
                  </li>
                );
              })}
          </ul>
        </details>
        {p.routes.map((r, i) => (
          <div
            key={i}
            className="space-y-3 rounded-lg border border-white/10 p-3"
          >
            <div className="grid items-end gap-3 md:grid-cols-[1fr_140px_190px_auto]">
              <label>
                {tr ? "İfade" : "Phrase"}
                <input
                  required
                  id={"rule-" + i}
                  maxLength={100}
                  className={input}
                  placeholder={
                    tr ? "Örn. ekibimize katıl" : "e.g. join our team"
                  }
                  value={r.trigger}
                  onChange={(e) => update(i, { trigger: e.target.value })}
                />
              </label>
              <label>
                {tr ? "Eşleşme" : "Match type"}
                <select
                  className={input}
                  value={r.match}
                  onChange={(e) =>
                    update(i, { match: e.target.value as Rule["match"] })
                  }
                >
                  <option value="phrase">
                    {tr ? "İçeriyorsa" : "Contains phrase"}
                  </option>
                  <option value="exact">
                    {tr ? "Tam eşleşme" : "Exact match"}
                  </option>
                </select>
              </label>
              <label>
                {tr ? "İşlem" : "Action"}
                <select
                  className={input}
                  value={r.action}
                  onChange={(e) =>
                    update(i, {
                      action: e.target.value as Rule["action"],
                      value: "",
                    })
                  }
                >
                  {Object.keys(actions).map((k) => (
                    <option key={k} value={k}>
                      {labels[k as keyof typeof actions]}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="rounded-lg p-3 text-rose-300 hover:bg-rose-400/10"
                aria-label={(tr ? "Kuralı kaldır" : "Remove rule") + (i + 1)}
                onClick={() =>
                  patch({ routes: p.routes.filter((_, j) => i !== j) })
                }
              >
                <Trash2 size={16} />
              </button>
            </div>
            {(r.action === "gemini" || r.action === "reply") && (
              <label className="block">
                {r.action === "gemini"
                  ? tr
                    ? "Gemini’ye iletilecek portfolyo sorusu"
                    : "Public portfolio question for Gemini"
                  : tr
                    ? "Ziyaretçiye gösterilecek yanıt"
                    : "Reply shown to the visitor"}
                <textarea
                  className={input}
                  required
                  maxLength={r.action === "gemini" ? 180 : 500}
                  placeholder={
                    r.action === "gemini"
                      ? tr
                        ? "Ali’nin hangi projelerinde React kullanıldı?"
                        : "Which projects did Ali build with React?"
                      : tr
                        ? "Yanıtınızı yazın"
                        : "Enter your reply"
                  }
                  value={r.value}
                  onChange={(e) => update(i, { value: e.target.value })}
                />
              </label>
            )}
          </div>
        ))}
        <label className="block">
          {tr ? "Engellenen ifadeler" : "Blocked phrases"}
          <textarea
            className={input}
            rows={3}
            placeholder={tr ? "Her satıra bir ifade" : "One phrase per line"}
            value={p.blocked}
            maxLength={2000}
            onChange={(e) => patch({ blocked: e.target.value })}
          />
        </label>
        <p className={hint}>
          {tr
            ? "Engel listesi sorularda ve model yanıtlarında sözcük içinde de eşleşir. Gemini’ye yalnızca tanımladığınız genel soru ve herkese açık portfolyo bilgileri gönderilir."
            : "Blocked terms also match parts of words in questions and answers. Gemini receives only the approved question and public portfolio facts."}
        </p>
        <div className="rounded-lg bg-teal-300/[.06] p-4">
          <label
            className="flex items-center gap-2 font-medium text-teal-200"
            htmlFor="probe"
          >
            <FlaskConical size={16} />
            {tr ? "Kuralı dene" : "Test a rule"}
          </label>
          <input
            id="probe"
            className={input}
            placeholder={
              tr
                ? "Örnek bir ziyaretçi mesajı yazın"
                : "Enter a sample visitor message"
            }
            maxLength={400}
            value={sample}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
            onChange={(e) => test(e.target.value)}
          />
          <p className="mt-2 text-sm text-slate-300" aria-live="polite">
            {sample.trim() && preview
              ? (preview.action === "gemini" && p.mode === "site"
                  ? tr
                    ? "Site modu açık, Gemini çağrılmaz"
                    : "Site mode is on. Gemini will not be called."
                  : preview.action === "auto" && approvedQuestion(sample)
                    ? labels.auto + " · " + approvedQuestion(sample)
                    : labels[preview.action]) +
                ("trigger" in preview
                  ? " · " + preview.trigger + " " + preview.value
                  : "")
              : tr
                ? "Yalnızca kural eşleşmesi denenir. Kota harcanmaz."
                : "Preview checks rule matches without spending quota."}
          </p>
        </div>
      </section>
      <details className={box}>
        <summary className={title + " cursor-pointer"}>
          {tr
            ? "Karşılama ve yönlendirme metinleri"
            : "Greetings and redirects"}
        </summary>
        <p className={hint}>
          {tr
            ? "Selamlama ve konu dışı sorular için kullanılır. Boş alanlarda varsayılan metin korunur."
            : "Customize greetings and replies to unrelated questions. Leave a field blank to keep the default."}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              "introTr",
              "introEn",
              "greetingTr",
              "greetingEn",
              "redirectTr",
              "redirectEn",
            ] as const
          ).map((k) => (
            <label key={k}>
              {k.startsWith("intro")
                ? tr
                  ? "Açılış balonu"
                  : "Welcome bubble"
                : k.startsWith("greeting")
                  ? tr
                    ? "Selamlama"
                    : "Greeting"
                  : tr
                    ? "Yönlendirme"
                    : "Redirect"}{" "}
              ·{" "}
              {k.endsWith("Tr")
                ? tr
                  ? "Türkçe"
                  : "Turkish"
                : tr
                  ? "İngilizce"
                  : "English"}
              <textarea
                className={input}
                rows={3}
                maxLength={350}
                value={p[k]}
                onChange={(e) => patch({ [k]: e.target.value })}
              />
            </label>
          ))}
        </div>
      </details>
      {children}
      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0b0e12] py-4">
        {valid.success ? (
          <p className={hint}>
            {tr
              ? "Kaydedilen değişiklikler bir sonraki mesajda uygulanır."
              : "Saved changes apply to the next message."}
          </p>
        ) : (
          <p role="alert" className="text-amber-200">
            {valid.error.issues[0].path[0] === "routes"
              ? (tr ? "Kural " : "Rule ") +
                (Number(valid.error.issues[0].path[1]) + 1) +
                (tr
                  ? " için ifadeyi ve yanıtı kontrol edin."
                  : " needs a valid phrase and reply.")
              : valid.error.issues[0].path.length
                ? tr
                  ? "Metin alanlarını ve önbellek süresini kontrol edin."
                  : "Check the text fields and cache duration."
                : tr
                  ? "Aynı türde iki eşleşme var. Tekrarlanan kuralı kaldırın."
                  : "Two rules have the same match. Remove the duplicate."}
          </p>
        )}
        <SubmitButton
          disabled={!valid.success}
          pendingLabel={tr ? "Kaydediliyor…" : "Saving…"}
        >
          {tr ? "Ayarları kaydet" : "Save settings"}
        </SubmitButton>
      </div>
    </>
  );
}
