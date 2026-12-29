"use client";
import { useState } from "react";
import { Plus, Trash2, FlaskConical } from "lucide-react";
import {
  actions,
  policySchema,
  routeQuestion,
  type Policy,
  type Rule,
} from "@/lib/ai/routing";
import { SubmitButton } from "../../form-controls";

const input =
  "mt-1.5 w-full rounded-lg border border-white/15 bg-[#111419] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/70";
const box =
  "rounded-xl border border-white/10 bg-white/[.025] p-4 sm:p-5 space-y-4";
const title = "font-medium text-base text-white";
const hint = "text-sm leading-6 text-slate-400";
const labels = {
  ...actions,
  auto: "Otomatik değerlendirme",
  protected: "Gizlilik veya güvenlik denetimi",
  media: "Medya filtresi",
};
export function PolicyEditor({
  initial,
  children,
}: {
  initial: Policy;
  children: React.ReactNode;
}) {
  const [p, set] = useState(initial);
  const [sample, test] = useState("");
  const patch = (changes: Partial<Policy>) => set({ ...p, ...changes });
  const update = (i: number, change: Partial<Rule>) =>
    patch({
      routes: p.routes.map((r, j) => (j === i ? { ...r, ...change } : r)),
    });
  const valid = policySchema.safeParse(p);
  const preview = valid.success ? routeQuestion(valid.data, sample) : null;
  return (
    <>
      <input name="policy" type="hidden" value={JSON.stringify(p)} />
      <section className={box}>
        <h2 className={title}>Yanıt tercihleri</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <label>
            Kaynak
            <select
              className={input}
              value={p.mode}
              onChange={(e) =>
                patch({ mode: e.target.value as Policy["mode"] })
              }
            >
              <option value="auto">Gemini ve site</option>
              <option value="site">Yalnızca site</option>
            </select>
          </label>
          <label>
            Anlatım
            <select
              className={input}
              value={p.style}
              onChange={(e) =>
                patch({ style: e.target.value as Policy["style"] })
              }
            >
              <option value="normal">Dengeli</option>
              <option value="brief">Kısa</option>
              <option value="technical">Teknik</option>
            </select>
          </label>
          <label>
            Önbellek (dakika)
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
          Önbelleği kapatmak için 0 girin. Ayarları kaydettiğinizde eski
          yanıtlar kullanılmaz.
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
                ? "Teklifleri otomatik tanı"
                : k === "bubble"
                  ? "Açılış balonunu göster"
                  : "Medya üretim isteklerini filtrele"}
            </label>
          ))}
        </div>
      </section>
      <section className={box}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={title}>Özel kurallar · {p.routes.length}/50</h2>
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
            Kural ekle
          </button>
        </div>
        <p className={hint}>
          Önce gizlilik ve engel listesi, ardından tam eşleşmeler, sonra sırayla
          ifade kuralları uygulanır. Eşleşme yoksa otomatik akış devam eder.
          Özel kurallar medya ve teklif tercihlerinden önce gelir.
        </p>
        {p.routes.map((r, i) => (
          <div
            key={i}
            className="space-y-3 rounded-lg border border-white/10 p-3"
          >
            <div className="grid items-end gap-3 md:grid-cols-[1fr_140px_190px_auto]">
              <label>
                İfade
                <input
                  required
                  maxLength={100}
                  className={input}
                  placeholder="Örn. ekibimize katıl"
                  value={r.trigger}
                  onChange={(e) => update(i, { trigger: e.target.value })}
                />
              </label>
              <label>
                Eşleşme
                <select
                  className={input}
                  value={r.match}
                  onChange={(e) =>
                    update(i, { match: e.target.value as Rule["match"] })
                  }
                >
                  <option value="phrase">İçeriyorsa</option>
                  <option value="exact">Tam eşleşme</option>
                </select>
              </label>
              <label>
                İşlem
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
                  {Object.entries(actions).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="rounded-lg p-3 text-rose-300 hover:bg-rose-400/10"
                aria-label={"Kuralı kaldır " + (i + 1)}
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
                  ? "Gemini’ye iletilecek portfolyo sorusu"
                  : "Ziyaretçiye gösterilecek yanıt"}
                <textarea
                  className={input}
                  required
                  maxLength={r.action === "gemini" ? 180 : 500}
                  placeholder={
                    r.action === "gemini"
                      ? "Ali’nin hangi projelerinde React kullanıldı?"
                      : "Yanıtınızı yazın"
                  }
                  value={r.value}
                  onChange={(e) => update(i, { value: e.target.value })}
                />
              </label>
            )}
          </div>
        ))}
        <label className="block">
          Engellenen ifadeler
          <textarea
            className={input}
            rows={3}
            placeholder="Her satıra bir ifade"
            value={p.blocked}
            maxLength={2000}
            onChange={(e) => patch({ blocked: e.target.value })}
          />
        </label>
        <p className={hint}>
          Engel listesi sorularda ve model yanıtlarında sözcük içinde de
          eşleşir. Gemini’ye yalnızca tanımladığınız genel soru ve herkese açık
          portfolyo bilgileri gönderilir.
        </p>
        <div className="rounded-lg bg-teal-300/[.06] p-4">
          <label
            className="flex items-center gap-2 font-medium text-teal-200"
            htmlFor="probe"
          >
            <FlaskConical size={16} />
            Kuralı dene
          </label>
          <input
            id="probe"
            className={input}
            placeholder="Örnek bir ziyaretçi mesajı yazın"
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
                  ? "Site modu açık, Gemini çağrılmaz"
                  : labels[preview.action]) +
                ("trigger" in preview
                  ? " · " + preview.trigger + " " + preview.value
                  : "")
              : "Yalnızca kural eşleşmesi denenir. Kota harcanmaz."}
          </p>
        </div>
      </section>
      <details className={box}>
        <summary className={title + " cursor-pointer"}>
          Karşılama ve yönlendirme metinleri
        </summary>
        <p className={hint}>
          Selamlama ve konu dışı sorular için kullanılır. Boş alanlarda
          varsayılan metin korunur.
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
                ? "Açılış balonu"
                : k.startsWith("greeting")
                  ? "Selamlama"
                  : "Yönlendirme"}{" "}
              · {k.endsWith("Tr") ? "Türkçe" : "İngilizce"}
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
            Kaydedilen değişiklikler bir sonraki mesajda uygulanır.
          </p>
        ) : (
          <p role="alert" className="text-amber-200">
            {valid.error.issues[0].path[0] === "routes"
              ? "Kural " +
                (Number(valid.error.issues[0].path[1]) + 1) +
                " için ifadeyi ve yanıtı kontrol edin."
              : valid.error.issues[0].path.length
                ? "Metin alanlarını ve önbellek süresini kontrol edin."
                : "Aynı türde iki eşleşme var. Tekrarlanan kuralı kaldırın."}
          </p>
        )}
        {valid.success && (
          <SubmitButton pendingLabel="Kaydediliyor…">
            Ayarları kaydet
          </SubmitButton>
        )}
      </div>
    </>
  );
}
