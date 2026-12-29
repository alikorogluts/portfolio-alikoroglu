import "server-only";
import { prisma } from "@/lib/prisma";
import { pacificDay } from "./assistant-control";

type Metric = "custom" | "navigation" | "sales" | "redirect" | "greeting" | "unconfigured" | "minute" | "visitor" | "day" | "other" | "filtered" | "provider-limit" | "cache" | "success" | "tokens" | "failed" | "mail-ok" | "mail-error" | "mail-config" | "mail-auth" | "mail-from" | "mail-limit";
export async function countMetric(name: Metric, n = 1) {
  if (!Number.isSafeInteger(n) || n < 1) return;
  try {
    await prisma.$executeRaw`INSERT INTO "AssistantRateBucket" ("key","count","updatedAt")
      VALUES (${"stats:"+pacificDay()+":"+name},${n},NOW())
      ON CONFLICT ("key") DO UPDATE SET "count"="AssistantRateBucket"."count"+EXCLUDED."count","updatedAt"=NOW()`;
  } catch { console.warn("[assistant] Metric unavailable",name); }
}
export async function dailyStats() {
  const day = pacificDay();
  const prefix = "stats:"+day+":";
  const rows = await prisma.$queryRaw<{key:string;count:number}[]>`
    SELECT "key","count" FROM "AssistantRateBucket"
    WHERE "key" LIKE ${prefix+"%"} OR "key"=${"request:global-day:"+day} OR "key"=${"gemini:day:"+day}`;
  const stats: Record<string,number> = {};
  for (const row of rows) stats[row.key.startsWith(prefix)?row.key.slice(prefix.length):row.key.split(":")[0]]=row.count;
  return stats;
}
