import {weeklyReport} from "@/lib/weekly";
import {notifyOwner} from "@/lib/notify-owner";
import {prisma} from "@/lib/prisma";
export async function GET(request:Request){
  const secret=process.env.CRON_SECRET;
  if(!secret||secret.length<24||request.headers.get("authorization")!=="Bearer "+secret)
    return new Response(null,{status:401});
  await prisma.$executeRaw`DELETE FROM "PortfolioVisit" WHERE "seenAt"<NOW()-interval '21 days'`;
  await prisma.$executeRaw`DELETE FROM "AssistantCache" WHERE expires<NOW()`;
  await prisma.$executeRaw`DELETE FROM "AssistantLead" WHERE "createdAt"<NOW()-interval '30 days'`;
  await prisma.$executeRaw`DELETE FROM "AssistantRateBucket" WHERE "updatedAt"<NOW()-interval '7 days'`;
  const report=await weeklyReport();
  const sent=await notifyOwner("weekly",report.key,report.text);
  return Response.json({sent:!!sent},{status:sent||process.env.OWNER_EMAIL_ENABLED!=="true"?200:503});
}
