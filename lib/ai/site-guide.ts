import "server-only";
import {getPortfolioExperience,getPortfolioProjects,getPortfolioSkills,getPortfolioProfile} from "@/lib/portfolio-data";
import {isSafeOutput, sanitizeContext} from "./assistant-policy";
import type {Destination} from "./conversation";

export async function guide(section:Destination,tr:boolean) {
  const list=(items:string[])=>items.map(item=>sanitizeContext(item)).filter(v=>v&&isSafeOutput(v)).slice(0,5).join(", ");
  let facts="";
  switch(section){
    case "projects": facts=list((await getPortfolioProjects()).map(p=>p.name));break;
    case "experience": facts=list((await getPortfolioExperience()).map(e=>[e.company||e.title,e.role].filter(Boolean).join(" · ")));break;
    case "skills": facts=list((await getPortfolioSkills()).flatMap(g=>g.items));break;
    case "profile": facts=list([(await getPortfolioProfile()).role]);break;
    case "contact": return tr?"Ali’ye bir şey mi iletmek istiyorsunuz? Aşağıdaki bağlantı sizi doğrudan iletişim bölümüne götürür.":"Have an opportunity in mind? You can reach Ali through the contact section below.";
  }
  if (!facts) return tr?"İlgili bölümü aşağıdaki bağlantıdan açabilirsiniz.":"You can open that section below.";
  const copy={
    projects:["Here are a few of Ali’s projects","Ali’nin projelerinden bazıları"],
    skills:["Here are some tools Ali works with","Ali’nin kullandığı teknolojilerden bazıları"],
    experience:["Here’s a look at Ali’s experience","Ali’nin deneyimlerinden birkaçını paylaşayım"],
    profile:["Here’s how Ali describes his work","Ali’nin profilindeki uzmanlık alanı"],
  };
  return copy[section][tr?1:0]+": "+facts+".";
}
