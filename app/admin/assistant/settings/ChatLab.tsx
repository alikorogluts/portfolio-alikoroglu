"use client";
import { useState, useRef } from "react";
import { useAdminTr } from "../../language";
import { probes, checkAnswer } from "@/lib/ai/insights";
import { questionLanguage } from "@/lib/ai/conversation";
type Turn = {
  question: string;
  answer: string;
  diagnostic: string;
  elapsed: number;
  match?: boolean;
};
export function ChatLab() {
  const tr = useAdminTr();
  const [turns, show] = useState<Turn[]>([]),
    [q, set] = useState(""),
    [pending, busy] = useState(false),
    [fresh, bypass] = useState(false);
  const context = useRef<{
    sessionId?: string;
    project?: string;
    brief?: unknown;
    asked?: boolean;
    language?: "tr" | "en";
    history?: string[];
  }>({});
  const measured = turns.filter(
    (t) => t.diagnostic === "gemini" && t.match !== undefined,
  );
  async function send() {
    const question = q.trim();
    if (!question || pending) return;
    busy(true);
    const started = performance.now();
    const current = context.current;
    current.sessionId ??= crypto.randomUUID();
    const language = questionLanguage(question, current.language);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-assistant-preview": fresh ? "fresh" : "normal",
        },
        body: JSON.stringify({ ...current, question, language }),
      });
      const result = await response.json();
      if (!response.ok || !result.answer || !result.diagnostic)
        throw Error(String(response.status));
      const history = [
        ...(current.history ?? []),
        ...(result.evidence ? [result.evidence] : []),
      ].slice(-4);
      context.current = {
        sessionId: current.sessionId,
        language,
        history,
        asked: !!result.asksName,
        brief: result.brief,
        project: result.project,
      };
      show((prev) => [
        ...prev.slice(-9),
        {
          question,
          answer: result.answer,
          diagnostic: result.diagnostic,
          elapsed: Math.round(performance.now() - started),
          match: checkAnswer(question, result.answer),
        },
      ]);
      set("");
    } catch (e) {
      show((prev) => [
        ...prev.slice(-9),
        {
          question,
          answer: tr
            ? "Test başarısız. Oturumu, soruyu ve kotayı kontrol edin."
            : "Test failed. Check the session, input and quota.",
          diagnostic:
            e instanceof Error && /^\d{3}$/.test(e.message)
              ? e.message
              : "error",
          elapsed: Math.round(performance.now() - started),
        },
      ]);
    } finally {
      busy(false);
    }
  }
  return (
    <details className="mb-4 max-w-5xl rounded-xl border border-white/10 bg-[#111419] p-4 text-sm">
      <summary className="cursor-pointer text-teal-200">
        {tr ? "Asistanı test et" : "Test assistant"}
      </summary>
      <p className="my-3 text-slate-400">
        {tr
          ? "Kaydedilen ayarlar kullanılır. Gerçek Gemini çağrıları kotadan düşer. Örneklerde anahtar kelime eşleşmesi doğruluğu garanti etmez."
          : "Uses saved settings. Live Gemini requests consume quota. Sample keyword checks do not prove accuracy."}
      </p>
      <div className="flex flex-wrap gap-2">
        {probes.map((p) => (
          <button
            disabled={pending}
            type="button"
            key={p.q}
            className="rounded-lg border border-white/10 p-2"
            onClick={() => set(p.q)}
          >
            {p.q}
          </button>
        ))}
      </div>
      {measured.length > 0 && (
        <p className="mt-3 text-teal-200">
          {tr
            ? "Gemini örneklerinde beklenen terim"
            : "Gemini samples with an expected term"}{" "}
          · {measured.filter((t) => t.match).length}/{measured.length}
        </p>
      )}
      <div aria-live="polite" className="my-4 space-y-3">
        {turns.map((t, i) => (
          <div key={i} className="rounded-lg bg-black/20 p-3">
            <p className="font-medium">{t.question}</p>
            <p className="my-2 whitespace-pre-wrap text-slate-300">
              {t.answer}
            </p>
            <p className="text-xs text-teal-200">
              {t.diagnostic} · {t.elapsed} ms{" "}
              {t.match !== undefined &&
                (t.match
                  ? tr
                    ? "· Beklenen terim bulundu"
                    : "· Expected term found"
                  : tr
                    ? "· Yanıtı inceleyin"
                    : "· Review answer")}
            </p>
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="space-y-3"
      >
        <input
          className="w-full rounded-lg border border-white/15 bg-black/20 p-3"
          required
          maxLength={400}
          value={q}
          disabled={pending}
          onChange={(e) => set(e.target.value)}
          placeholder={tr ? "Örnek mesaj yazın" : "Type a test message"}
        />
        <div className="flex flex-wrap items-center gap-4">
          <label>
            <input
              type="checkbox"
              checked={fresh}
              disabled={pending}
              onChange={(e) => bypass(e.target.checked)}
            />{" "}
            {tr ? "Önbelleği atla" : "Bypass cache"}
          </label>
          <button
            disabled={pending}
            className="rounded-lg bg-teal-200 px-4 py-2 text-black"
          >
            {pending ? "…" : tr ? "Test et" : "Run test"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              context.current = {};
              show([]);
              set("");
            }}
          >
            {tr ? "Sıfırla" : "Reset"}
          </button>
        </div>
      </form>
    </details>
  );
}
