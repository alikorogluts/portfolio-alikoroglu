import { notifyOwner } from "@/lib/notify-owner";
import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/portfolio-data";
import { spam, assistantEnabled, RateLimitError, readLimitedBody, reserveQuota, sessionIdentity, verifyEvidence } from "@/lib/ai/assistant-control";

export const runtime = "nodejs";

const schema = z.object({
  website:z.literal("").nullish(),
  sessionId: z.string().regex(/^[a-zA-Z0-9-]{16,64}$/),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(180),
  note: z.string().trim().max(1000),
  consent: z.literal(true),
  evidence: z.array(z.string().max(1024)).max(20),
});
export async function POST(request: NextRequest) {
  const error = (message:string,status:number)=>NextResponse.json({message},{status});
  if (!assistantEnabled()) return error("Not found",404);
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) return error("Invalid origin",403);
  const raw = await readLimitedBody(request,25000);
  if (!raw || raw.length > 25000) return error("Geçersiz istek.",400);
  let data: unknown;
  try { data=JSON.parse(raw); } catch { return error("Geçersiz istek.",400); }
  const validated=schema.safeParse(data);
  if (!validated.success) return error("Bilgileri ve paylaşım onayını kontrol et.",400);
  const {sessionId,name,email,note,evidence}=validated.data;
  if(spam(name+" "+note))return error("Geçersiz talep.",400);
  if (/(?:private|özel|ozel)\s*:|AIza[\w-]{20,}|postgres(?:ql)?:\/\/|(?:password|secret|token|api[_ -]?key)\s*[:=]/i.test(note)) return error("Lütfen not alanında gizli bilgi paylaşma.",400);
  try {
    const settings=await getSiteSettings();
    if (settings.maintenanceMode || !settings.contactFormEnabled) return error("İletişim şu anda kullanılamıyor.",503);
    await reserveQuota(request.headers,"lead");
    const session=sessionIdentity(request.headers,sessionId);
    const claims=[...new Set(evidence)].map(token=>verifyEvidence(session,token)).filter(v=>v!==null);
    const topics=[...new Set(claims.flatMap(v=>[v.topic,...v.details]))].slice(0,15);
    const tone=claims.some(v=>v.tone==="Tense") ? "Tense language observed" : claims.some(v=>v.tone==="Courteous") ? "Courteous language observed" : "Neutral / insufficient context";
    // No chat transcript, private replies, API key, prompt or raw IP is persisted.
    // Retire expired opt-in leads and stale quota buckets; all timestamps remain server-side.
    const leadId=randomUUID();
    const inserted=await prisma.$transaction(async tx=>{
      await tx.$executeRaw`DELETE FROM "AssistantLead" WHERE "createdAt" < NOW() - INTERVAL '30 days'`;
      await tx.$executeRaw`DELETE FROM "AssistantRateBucket" WHERE "updatedAt" < NOW() - INTERVAL '7 days'`;
      return tx.$executeRaw`
        INSERT INTO "AssistantLead" ("id","sessionKey","name","email","note","topics","tone","turnCount","consentedAt","createdAt")
        VALUES (${leadId},${session},${name},${email},${note},ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(topics)}::jsonb)),${tone},${claims.length},NOW(),NOW())
        ON CONFLICT ("sessionKey") DO NOTHING`;
    });
    if(inserted) await notifyOwner("lead",leadId,"",{name,email,message:note,job:topics.includes("Hiring / collaboration")});
    return NextResponse.json({success:true,message:"İletişim talebin Ali'ye iletildi."});
  } catch(error) {
    if (error instanceof RateLimitError) return errorResponse();
    await notifyOwner("storage");
    return NextResponse.json({message:"İletişim talebi kaydedilemedi. Daha sonra tekrar dene."},{status:503});
  }
}
function errorResponse() {
  return NextResponse.json({message:"İletişim talebi sınırına ulaşıldı."},{status:429});
}
