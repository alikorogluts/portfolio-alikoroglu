import { analyticsAllowed, countView } from "@/lib/ai/usage";
import { readLimitedBody } from "@/lib/ai/assistant-control";
import { type NextRequest } from "next/server";
import { createHmac } from "node:crypto";
import { weekStart } from "@/lib/weekly";
import { clientIdentity } from "@/lib/ai/assistant-control";
import { getSiteSettings, getPortfolioProjects } from "@/lib/portfolio-data";
import { prisma } from "@/lib/prisma";
export async function POST(request: NextRequest) {
  const h = request.headers;
  if (
    process.env.VERCEL === "1" &&
    h.get("x-vercel-forwarded-for") &&
    h.get("origin") === request.nextUrl.origin &&
    analyticsAllowed(h) &&
    (await getSiteSettings()).analyticsEnabled
  ) {
    if (h.get("content-type")?.startsWith("text/plain")) {
      const name = await readLimitedBody(request, 600);
      if (
        name &&
        name.length <= 140 &&
        (await getPortfolioProjects()).some(
          (p) => p.name === name && p.isPublished !== false,
        )
      )
        await countView(clientIdentity(h), name);
      return new Response(null, { status: 204 });
    }
    await countView(clientIdentity(h));
    const key = createHmac("sha256", clientIdentity(h))
      .update(weekStart().toISOString())
      .digest("hex");
    await prisma.$executeRaw`INSERT INTO "PortfolioVisit" (key) VALUES (${key}) ON CONFLICT DO NOTHING`;
  }
  return new Response(null, { status: 204 });
}
