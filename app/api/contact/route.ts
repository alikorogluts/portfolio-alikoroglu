import {spam,RateLimitError,readLimitedBody,reserveQuota} from "@/lib/ai/assistant-control";
import { notifyOwner } from "@/lib/notify-owner";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  subject: z.string().trim().max(180).optional(),
  message: z.string().trim().min(10).max(4000),
});

export async function POST(request: NextRequest) {
  const origin=request.headers.get("origin");
  if(origin && origin!==request.nextUrl.origin)return NextResponse.json({success:false},{status:403});
  const raw=await readLimitedBody(request,20000);
  let body;
  try{body=JSON.parse(raw||"null");}catch{body=null;}
  const parsed = contactSchema.safeParse(body);

  if (!parsed.success || body.website || spam([parsed.data.name,parsed.data.subject,parsed.data.message].join(" "))) {
    return NextResponse.json(
      {
        success: false,
        message: "Please fill in the required fields.",
      },
      { status: 400 },
    );
  }

  try {
    await reserveQuota(request.headers,"contact");
    const { prisma, readWithRetry } = await import("@/lib/prisma");
    const settings = await readWithRetry(
      () => prisma.siteSettings.findFirst({ orderBy: { updatedAt: "desc" } }),
      "contact settings lookup",
    );

    if (settings?.maintenanceMode) {
      return NextResponse.json(
        {
          success: false,
          message: "The site is currently under maintenance. Please try again later.",
        },
        { status: 503 },
      );
    }

    if (settings && !settings.contactFormEnabled) {
      return NextResponse.json(
        {
          success: false,
          message: "The contact form is currently disabled.",
        },
        { status: 403 },
      );
    }

    const saved = await prisma.contactMessage.create({
      data: {
        ...parsed.data,
        subject: parsed.data.subject?.trim() || "Portfolio contact",
      },
    });

    await notifyOwner("contact",saved.id,"",parsed.data);
    return NextResponse.json({ success: true, message: "Message sent successfully." });
  } catch (error) {
    if(error instanceof RateLimitError)return NextResponse.json({success:false},{status:429});
    await notifyOwner("storage");
    return NextResponse.json({ success: false, message: "Could not send your message." }, { status: 500 });
  }
}
