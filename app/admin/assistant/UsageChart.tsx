"use client";
import { useState } from "react";
import type { UsageDay } from "@/lib/ai/history";
import { useAdminTr } from "../language";
export function UsageChart({ days }: { days: UsageDay[] }) {
  const tr = useAdminTr();
  const labels = {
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
    </section>
  );
}
