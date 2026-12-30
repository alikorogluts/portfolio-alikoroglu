"use client";
import Link from "next/link";
import { subjects } from "@/lib/ai/insights";
import { useState } from "react";
import type { UsageDay } from "@/lib/ai/history";
import { useAdminTr } from "../language";
export function UsageChart({
  days,
  owner,
}: {
  days: UsageDay[];
  owner: boolean;
}) {
  const tr = useAdminTr();
  const labels = {
    visits: tr ? "Ziyaretçi ağları" : "Visitor networks",
    views: tr ? "Proje görüntülemeleri" : "Project views",
    unanswered: tr ? "Yanıtsız ve yedek yanıtlar" : "Unanswered & fallback",
    request: tr ? "Mesajlar" : "Messages",
    gemini: tr ? "Gemini istekleri" : "Gemini requests",
    tokens: tr ? "Token" : "Tokens",
    failed: tr ? "Model hataları" : "Model errors",
    cache: tr ? "Önbellek" : "Cache hits",
  };
  const [metric, setMetric] = useState<keyof typeof labels>("gemini");
  const [period, setPeriod] = useState(7);
  const [active, select] = useState("");
  const series = days.slice(-period);
  function totals(key: "projects" | "missed") {
    const result = new Map<string, number>();
    for (const d of series)
      for (const [name, count] of Object.entries(d[key]))
        result.set(name, (result.get(name) ?? 0) + count);
    return Array.from(result).sort((a, b) => b[1] - a[1]);
  }
  const projects = totals("projects"),
    missed = totals("missed");
  const selected =
    series.find((d) => d.day === active) ?? series[series.length - 1];
  const max = Math.max(1, ...series.map((d) => d[metric]));
  const fmt = new Intl.NumberFormat(tr ? "tr-TR" : "en-US");
  const date = (d: UsageDay) =>
    new Date(d.day + "T12:00:00Z").toLocaleDateString(tr ? "tr-TR" : "en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  const detail = (d: UsageDay) => date(d) + " · " + fmt.format(d[metric]);
  return (
    <section className="mt-5 border-t border-white/10 pt-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-medium">
          {tr ? "Kullanım geçmişi" : "Usage history"}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={tr ? "Ölçüm" : "Metric"}
            className="rounded-lg border border-white/10 bg-[#111419] p-2"
            value={metric}
            onChange={(e) => setMetric(e.target.value as keyof typeof labels)}
          >
            {Object.entries(labels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          {[7, 30, 90].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={period === n}
              className="rounded-md px-2 py-2 text-slate-400 aria-pressed:bg-teal-300/10 aria-pressed:text-teal-200"
              onClick={() => {
                setPeriod(n);
                select("");
              }}
            >
              {n}
              {tr ? " gün" : "d"}
            </button>
          ))}
        </div>
      </div>
      <div className="my-4 flex justify-between text-slate-400">
        <span>
          {tr ? "Toplam" : "Total"} ·{" "}
          {fmt.format(series.reduce((sum, d) => sum + d[metric], 0))}
        </span>
        <output className="text-teal-200">{detail(selected)}</output>
      </div>
      <div className="flex h-32 items-end gap-px border-y border-white/10 bg-white/[.015]">
        {series.map((d) => (
          <button
            type="button"
            key={d.day}
            title={detail(d)}
            aria-label={detail(d)}
            onPointerEnter={() => select(d.day)}
            onFocus={() => select(d.day)}
            onClick={() => select(d.day)}
            className="flex h-full min-w-0 flex-1 items-end justify-center hover:bg-white/5"
          >
            <span
              className={
                "w-full max-w-12 rounded-t-sm " +
                (d.day === selected.day ? "bg-teal-200" : "bg-teal-500/70")
              }
              style={{
                height: (d[metric] / max) * 100 + "%",
                minHeight: d[metric] ? 3 : 0,
              }}
            />
          </button>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-slate-400">
        <span>{date(series[0])}</span>
        <span>{tr ? "Pasifik saati" : "Pacific time"}</span>
        <span>{date(series[series.length - 1])}</span>
      </div>
      <p className="mt-2 text-xs text-slate-400">
        {tr
          ? "Kayıt bulunmayan günler sıfır gösterilir."
          : "Days without recorded data appear as zero."}
      </p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <h3>
            {tr ? "Proje görüntülemeleri" : "Project views"} · {period}
            {tr ? " gün" : "d"}
          </h3>
          <p className="my-2 text-xs text-slate-400">
            {tr
              ? "Proje başına her ağ günde bir kez sayılır."
              : "Each network counts once per project per day."}
          </p>
          {!projects.length && (
            <p className="text-slate-400">
              {tr ? "Henüz veri yok" : "No data yet"}
            </p>
          )}
          {projects.map(([name, n]) => (
            <button
              type="button"
              key={name}
              className="block w-full py-1 text-left"
              onClick={() => setMetric("views")}
            >
              <span className="flex justify-between gap-2">
                {name}
                <span>{n}</span>
              </span>
              <span
                className="my-1 block h-1.5 rounded bg-teal-300/70"
                style={{ width: (n / projects[0][1]) * 100 + "%" }}
              />
            </button>
          ))}
        </div>
        <div>
          <h3>
            {tr ? "Yanıtsız ve yedek yanıtlar" : "Unanswered & fallback"} ·{" "}
            {period}
            {tr ? " gün" : "d"}
          </h3>
          <p className="my-2 text-xs text-slate-400">
            {tr
              ? "Konu ve neden sayılır. Mesaj metni kaydedilmez."
              : "Counts by topic and cause. No message text stored."}
          </p>
          {!missed.length && (
            <p className="text-slate-400">{tr ? "Kayıt yok" : "No records"}</p>
          )}
          {missed.map(([key, n]) => {
            const [topic, reason] = key.split(":");
            const item =
              subjects[topic as keyof typeof subjects] ?? subjects.other;
            const cause =
              reason === "error"
                ? tr
                  ? "Model hatası"
                  : "Model error"
                : reason === "limit"
                  ? tr
                    ? "Kota"
                    : "Limit"
                  : reason === "filtered"
                    ? tr
                      ? "Filtre"
                      : "Filtered"
                    : tr
                      ? "Eşleşmedi"
                      : "No match";
            return (
              <div
                key={key}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 py-2"
              >
                <span>
                  {item[tr ? 1 : 0]} · {cause} · {n}
                </span>
                {owner && item[2] && (
                  <Link
                    href={
                      "/admin/assistant/settings?topic=" +
                      encodeURIComponent(topic)
                    }
                    className="text-teal-200"
                  >
                    {tr ? "Kural ekle" : "Add rule"} →
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
