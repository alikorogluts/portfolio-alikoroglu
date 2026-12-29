import "server-only";
import { createHash, createHmac, timingSafeEqual, randomInt } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { PUBLIC_DETAIL_LABELS, type Assessment } from "./assistant-policy";

export function assistantEnabled() {
  const flag = process.env.ASSISTANT_ENABLED?.trim();
  if (flag !== undefined) return flag === "true";
  if (process.env.NODE_ENV === "development") return true;
  const signingKey = process.env.ASSISTANT_SIGNING_SECRET || process.env.AUTH_SECRET;
  return process.env.VERCEL_ENV === "production" && !!process.env.DATABASE_URL && (signingKey?.length ?? 0) >= 24;
}

export function spam(text:string){
  return (text.match(/https?:\/\/|www\./gi)?.length??0)>2 || /(.)\1{15,}/u.test(text);
}
export class RateLimitError extends Error {
  constructor(readonly scope: "minute"|"visitor"|"day"|"other"="other") { super("Assistant quota reached"); }
}

function secret() {
  const value = process.env.ASSISTANT_SIGNING_SECRET || process.env.AUTH_SECRET;
  if (!value || value.length < 24) throw new Error("Assistant signing secret is not configured");
  return value;
}
function sign(value: string) { return createHmac("sha256", secret()).update(value).digest("hex"); }
function safeEqual(a: string, b: string) {
  const x = Buffer.from(a); const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x,y);
}
export function clientIdentity(headers: Headers) {
  // Only trust Vercel's platform-managed forwarding header in that environment.
  // Else share one bucket (fail closed rather than trusting spoofable IP headers).
  const ip = process.env.VERCEL === "1" ? headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() : undefined;
  return sign("visitor:" + (ip || "shared"));
}
export function sessionIdentity(headers: Headers, session: string) {
  return sign("session:" + clientIdentity(headers) + ":" + session);
}
export function dailyLimit() {
  const value = Number(process.env.ASSISTANT_DAILY_LIMIT || 15);
  return Number.isSafeInteger(value) && value >= 1 && value <= 100 ? value : 15;
}
export function pacificDay() {
  return new Intl.DateTimeFormat("en-CA", {year:"numeric",month:"2-digit",day:"2-digit",timeZone:"America/Los_Angeles"}).format(new Date());
}
type Bucket = [string, number];

export async function reserveQuota(headers: Headers, kind: "request" | "gemini" | "private" | "lead" | "contact", limits={daily:dailyLimit(),rpm:3,visitor:6}) {
  const minute = Math.floor(Date.now() / 60000);
  const day = pacificDay();
  const visitor = clientIdentity(headers);
  const buckets: Bucket[] = kind === "gemini" ? [
    ["gemini:day:" + day, Math.min(limits.daily,dailyLimit())], ["gemini:minute:" + minute, limits.rpm],
    ["gemini:visitor:" + day + ":" + visitor, limits.visitor],
  ] : kind === "private" ? [["private:day:" + day + ":" + visitor, 5]]
    : kind === "contact" ? [["contact:day:"+day+":"+visitor, 5],["contact:global:"+day,60]]
    : kind === "lead" ? [["lead:global:" + day, 30], ["lead:day:" + day + ":" + visitor, 3]]
    : [["request:global-minute:" + minute, 20], ["request:global-day:" + day, 300], ["request:minute:" + minute + ":" + visitor, 8], ["request:day:" + day + ":" + visitor, 40]];
  // Atomic conditional increments; if any bucket is exhausted, roll back all increments.
  return prisma.$transaction(async tx => {
    let visitorUsage = 0;
    for (const [key, limit] of buckets.sort((a,b) => a[0].localeCompare(b[0]))) {
      const rows = await tx.$queryRaw<Array<{count:number}>>`
        INSERT INTO "AssistantRateBucket" ("key","count","updatedAt") VALUES (${key},1,NOW())
        ON CONFLICT ("key") DO UPDATE SET "count" = "AssistantRateBucket"."count" + 1, "updatedAt" = NOW()
        WHERE "AssistantRateBucket"."count" < ${limit}
        RETURNING "count"`;
      if (rows.length !== 1) throw new RateLimitError(kind==="gemini" ? key.startsWith("gemini:minute:")?"minute":key.startsWith("gemini:visitor:")?"visitor":"day" : "other");
      if (key.startsWith("request:day:") || key.startsWith("gemini:visitor:")) visitorUsage = rows[0].count;
    }
    return visitorUsage;
  });
}
type Evidence = Assessment & { canonical?:string; session: string; exp: number };
export function createEvidence(session: string, assessment: Assessment,canonical?:string) {
  const payload = Buffer.from(JSON.stringify({...assessment,canonical,session,exp:Date.now()+30*60*1000})).toString("base64url");
  return payload + "." + sign("evidence:" + payload);
}
export function verifyEvidence(session: string, token: string): Evidence | null {
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra || !safeEqual(sign("evidence:" + payload),signature)) return null;
  try {
    const claim: Evidence = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (claim.session !== session || claim.exp < Date.now() || !["Projects","Technical skills","Hiring / collaboration","Contact","Portfolio"].includes(claim.topic) || !["Courteous","Neutral","Tense"].includes(claim.tone)) return null;
    if (!Array.isArray(claim.details) || claim.details.length > 5 || claim.details.some(d=>!PUBLIC_DETAIL_LABELS.some(v=>v===d))) return null;
    return claim;
  } catch { return null; }
}
export function privateReply(question: string, previousIndex: unknown, override?:string) {
  const hash = process.env.ASSISTANT_PRIVATE_CODE_HASH?.trim().toLowerCase();
  const raw = override ?? process.env.ASSISTANT_PRIVATE_REPLIES_JSON;
  const code = question.slice(question.indexOf(":")+1).trim();
  if (!hash || !raw || !/^[a-f0-9]{64}$/.test(hash) || code.length < 16 || !safeEqual(createHash("sha256").update(code).digest("hex"),hash)) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(v => typeof v === "string" && v.length > 0 && v.length <= 500)) return null;
    const replies = [...new Set(parsed as string[])];
    if (replies.length < 2) return null;
    const choices = replies.map((_,i)=>i).filter(i=>i !== previousIndex);
    const index = choices[randomInt(choices.length)];
    return { answer: replies[index], privateReplyIndex:index };
  } catch { return null; }
}

// Read no more than the accepted maximum even with a streamed or falsified Content-Length.
export async function readLimitedBody(request: Request, maxBytes: number): Promise<string | null> {
  if (Number(request.headers.get("content-length") || 0) > maxBytes || !request.body) return null;
  const reader=request.body.getReader();
  const decoder=new TextDecoder();
  let size=0, result="";
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if (done) break;
      size+=value.byteLength;
      if (size>maxBytes) { await reader.cancel(); return null; }
      result+=decoder.decode(value,{stream:true});
    }
    return result+decoder.decode();
  } catch { return null; }
  finally { reader.releaseLock(); }
}
