import {type NextRequest} from "next/server";
import {createHmac} from "node:crypto";
import {weekStart} from "@/lib/weekly";
import {clientIdentity} from "@/lib/ai/assistant-control";
import {getSiteSettings} from "@/lib/portfolio-data";
import {prisma} from "@/lib/prisma";
export async function POST(request:NextRequest){
  const h=request.headers;
  if(process.env.VERCEL==="1" && h.get("x-vercel-forwarded-for") && h.get("origin")===request.nextUrl.origin
    && h.get("dnt")!=="1" && h.get("sec-gpc")!=="1" && !/bot|crawler|spider/i.test(h.get("user-agent")||"")
    && (await getSiteSettings()).analyticsEnabled){
    const key=createHmac("sha256",clientIdentity(h)).update(weekStart().toISOString()).digest("hex");
    await prisma.$executeRaw`INSERT INTO "PortfolioVisit" (key) VALUES (${key}) ON CONFLICT DO NOTHING`;
  }
  return new Response(null,{status:204});
}
