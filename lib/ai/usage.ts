import { createHash } from "node:crypto";
import { historySeries } from "./history";
import "server-only";
import { prisma } from "@/lib/prisma";
import { pacificDay } from "./assistant-control";

type Metric =
  | `miss:${string}`
  | "probe-hit"
  | "probe-miss"
  | "custom"
  | "navigation"
  | "sales"
  | "redirect"
  | "greeting"
  | "unconfigured"
  | "minute"
  | "visitor"
  | "day"
  | "other"
  | "filtered"
  | "provider-limit"
  | "cache"
  | "success"
  | "tokens"
  | "failed"
  | "mail-ok"
  | "mail-error"
  | "mail-config"
  | "mail-auth"
  | "mail-from"
  | "mail-limit";
export async function countMetric(name: Metric, n = 1) {
  if (!Number.isSafeInteger(n) || n < 1) return;
  try {
    await prisma.$executeRaw`INSERT INTO "AssistantRateBucket" ("key","count","updatedAt")
      VALUES (${"stats:" + pacificDay() + ":" + name},${n},NOW())
      ON CONFLICT ("key") DO UPDATE SET "count"="AssistantRateBucket"."count"+EXCLUDED."count","updatedAt"=NOW()`;
  } catch {
    console.warn("[assistant] Metric unavailable", name);
  }
}
export async function dailyStats() {
  const day = pacificDay();
  const prefix = "stats:" + day + ":";
  const rows = await prisma.$queryRaw<{ key: string; count: number }[]>`
    SELECT "key","count" FROM "AssistantRateBucket"
    WHERE "key" LIKE ${prefix + "%"} OR "key"=${
      "request:global-day:" + day
    } OR "key"=${"gemini:day:" + day}`;
  const stats: Record<string, number> = {};
  for (const row of rows)
    stats[
      row.key.startsWith(prefix)
        ? row.key.slice(prefix.length)
        : row.key.split(":")[0]
    ] = row.count;
  return stats;
}

export async function usageHistory() {
  const rows = await prisma.$queryRaw<
    { key: string; count: number }[]
  >`SELECT "key","count" FROM "AssistantRateBucket"
 WHERE "updatedAt">NOW()-interval '91 days' AND ("key" LIKE 'stats:%' OR "key" LIKE 'request:global-day:%' OR "key" LIKE 'gemini:day:%')`;
  return historySeries(pacificDay(), rows);
}
export async function pruneUsage(db: Pick<typeof prisma, "$executeRaw">) {
  await db.$executeRaw`DELETE FROM "AssistantRateBucket" WHERE "updatedAt"<NOW()-
 CASE WHEN "key" LIKE 'stats:%' OR "key" LIKE 'request:global-day:%' OR "key" LIKE 'gemini:day:%'
 THEN interval '90 days' WHEN "key" LIKE 'chat:%' THEN interval '30 days' ELSE interval '7 days'  END`;
}

export function analyticsAllowed(h: Headers) {
  return (
    h.get("dnt") !== "1" &&
    h.get("sec-gpc") !== "1" &&
    !/bot|crawler|spider/i.test(h.get("user-agent") || "")
  );
}
export async function trackConversation(session: string, miss?: string) {
  try {
    await prisma.$executeRaw`INSERT INTO "AssistantRateBucket" ("key","count","updatedAt")
 VALUES (${"chat:" + session},1,NOW()) ON CONFLICT DO NOTHING`;
    if (miss) await countMetric(`miss:${miss}`);
  } catch {
    console.warn("[assistant] Conversation counters unavailable");
  }
}
export async function conversions() {
  const [row] = await prisma.$queryRaw<
    { chats: number; leads: number; jobs: number }[]
  >`
 SELECT COUNT(*)::int AS chats, COUNT(l.id)::int AS leads,
 (COUNT(l.id) FILTER (WHERE 'Hiring / collaboration'=ANY(l.topics)))::int AS jobs
 FROM "AssistantRateBucket" b LEFT JOIN "AssistantLead" l ON b.key='chat:'||l."sessionKey" AND l."createdAt">=b."updatedAt"
 WHERE b.key LIKE 'chat:%' AND b."updatedAt">=NOW()-interval '30 days'`;
  return row;
}
export async function countView(visitor: string, project?: string) {
  const day = pacificDay();
  const metric = project ? "project:" + project : "visits";
  const marker = createHash("sha256")
    .update(JSON.stringify([visitor, day, metric]))
    .digest("hex");
  await prisma.$executeRaw`WITH first_view AS (
 INSERT INTO "AssistantRateBucket" ("key","count","updatedAt")
 VALUES (${"view:" + marker},1,NOW()) ON CONFLICT DO NOTHING RETURNING 1)
 INSERT INTO "AssistantRateBucket" ("key","count","updatedAt")
 SELECT ${"stats:" + day + ":" + metric},1,NOW() FROM first_view
 ON CONFLICT ("key") DO UPDATE SET "count"="AssistantRateBucket"."count"+1,"updatedAt"=NOW()`;
}
