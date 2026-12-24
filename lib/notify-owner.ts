import "server-only";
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

// No visitor text, credentials or exception details leave the application.
export async function notifyOwner(event:EventName,recordId?:string,summary=""){
  if(process.env.OWNER_EMAIL_ENABLED!=="true") return;
  const {RESEND_API_KEY:key,OWNER_EMAIL_FROM:from,OWNER_EMAIL_TO:to}=process.env;
  if(!key||!from||!to){console.warn("[mail] Missing configuration");return;}
  const hour=Math.floor(Date.now()/3600000);
  if(!recordId&&last.get(event)===hour)return;
  const [subject,path]=events[event];
  try{
    const site=new URL(process.env.NEXT_PUBLIC_SITE_URL||"https://alikoroglu.vercel.app");
    if(site.protocol!=="https:")throw new Error();
    const response=await fetch("https://api.resend.com/emails",{
      method:"POST",redirect:"error",signal:AbortSignal.timeout(5000),
      headers:{Authorization:"Bearer "+key,"Content-Type":"application/json",
        "Idempotency-Key":"portfolio-"+event+"-"+(recordId||hour)},
      body:JSON.stringify({from,to:[to],subject:"Portfolyo · "+subject,
        text:(summary||subject)+".\n\nYönetim panelinde incele\n"+site.origin+"/admin/"+path}),
    });
    if(!response.ok)throw new Error();
    if(!recordId)last.set(event,hour);
    return true;
  }catch{console.warn("[mail] Delivery failed",event);}
}
