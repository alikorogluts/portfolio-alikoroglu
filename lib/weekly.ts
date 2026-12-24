import "server-only";
import {prisma} from "@/lib/prisma";

export function weekStart(now=new Date()){
  const date=new Date(now);
  date.setUTCHours(0,0,0,0);
  date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);
  return date;
}
export async function weeklyReport(){
  const end=weekStart(), start=new Date(end.getTime()-7*86400000);
  const [row]=await prisma.$queryRaw<{visits:number;leads:number;jobs:number;messages:number}[]>`
    SELECT (SELECT COUNT(*)::int FROM "PortfolioVisit" WHERE "seenAt">=${start} AND "seenAt"<${end}) visits,
      (SELECT COUNT(*)::int FROM "ContactMessage" WHERE "createdAt">=${start} AND "createdAt"<${end}) messages,
      COUNT(*)::int leads, (COUNT(*) FILTER (WHERE 'Hiring / collaboration'=ANY(topics)))::int jobs
      FROM "AssistantLead" WHERE "createdAt">=${start} AND "createdAt"<${end}`;
  const key=start.toISOString().slice(0,10);
  return {key,...row,text:[key+" ile başlayan hafta (UTC)",
    "Tahmini ziyaretçi ağı: "+row.visits,"İletişim formu: "+row.messages,
    "Asistan talepleri: "+row.leads,"Bunlardan olası iş birliği: "+row.jobs].join("\n")};
}
