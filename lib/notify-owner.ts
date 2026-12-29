import "server-only";
import {ownerMessage,type Inquiry} from "./owner-message";
import { countMetric } from "./ai/usage";
const events = {
  weekly:["Haftalık portfolyo raporu","assistant"],
  contact:["Yeni iletişim mesajı","messages"],
  lead:["Yeni asistan iletişim talebi","assistant"],
  password:["Yönetici parolası değiştirildi","security"],
  email:["Yönetici e-postası değiştirildi","security"],
  assistant:["Asistan servisi hata verdi","assistant"],
  quota:["Gemini kullanım sınırına ulaşıldı","assistant"],
  storage:["Bir iletişim talebi kaydedilemedi","messages"],
  github:["GitHub proje listesi alınamadı","projects/github"],
} as const;
type EventName=keyof typeof events;
const last=new Map<EventName,number>();

export function mailStatus() {
  if (process.env.OWNER_EMAIL_ENABLED?.trim()!=="true") return "disabled";
  const from=process.env.OWNER_EMAIL_FROM?.trim();
  const to=process.env.OWNER_EMAIL_TO?.trim();
  if (!from || !to || /[\r\n]/.test(from+to)) return "missing-address";
  if (!process.env.RESEND_API_KEY?.trim().startsWith("re_")) return "invalid-resend-key";
  return "resend";
}

// Only submitted form fields may enter an owner notification. Never log message content.
export async function notifyOwner(event:EventName,recordId?:string,summary="",inquiry?:Inquiry){
  const status=mailStatus();
  if(status==="disabled") return;
  const hour=Math.floor(Date.now()/3600000);
  if(!recordId && last.get(event)===hour)return;
  const [subject,path]=events[event];
  if(status!=="resend"){
    console.warn("[mail]",status);
    await countMetric("mail-config");
    return;
  }
  const key=process.env.RESEND_API_KEY!.trim();
  const from=process.env.OWNER_EMAIL_FROM!.trim();
  const to=process.env.OWNER_EMAIL_TO!.trim();
  try{
    const site=new URL(process.env.NEXT_PUBLIC_SITE_URL||"https://alikoroglu.vercel.app");
    if(site.protocol!=="https:")throw new Error();
    const link=site.origin+"/admin/"+path+(event==="lead"&&recordId?"#lead-"+encodeURIComponent(recordId):"");
    const body=JSON.stringify({from,to:[to],...ownerMessage(event,subject,link,summary,inquiry)});
    for(let attempt=0;attempt<2;attempt++){
      const response=await fetch("https://api.resend.com/emails",{
        method:"POST",redirect:"error",signal:AbortSignal.timeout(6000),
        headers:{Authorization:"Bearer "+key,"Content-Type":"application/json",
          "Idempotency-Key":"portfolio-"+event+"-"+(recordId||hour)},body
      }).catch(()=>null);
      if(response?.ok){
        if(!recordId)last.set(event,hour);
        await countMetric("mail-ok");
        return true;
      }
      const code=response?.status ?? 0;
      if(!attempt && (!code || code>=500))continue;
      const reason=await response?.json().then(x=>x?.name).catch(()=>null);
      const metric=code===429?"mail-limit":code===401||reason==="invalid_api_key"||reason==="restricted_api_key"?"mail-auth":
        [400,403,422].includes(code)?"mail-from":"mail-error";
      console.warn("[mail]",event,metric,code);
      await countMetric(metric);
      return;
    }
  }catch{console.warn("[mail] Delivery failed",event);await countMetric("mail-error");}
}
