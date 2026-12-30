// Only explicitly reviewed questions can spend model quota. Never forward visitor text.
export const catalog = [
  ["Ali hangi projeler üzerinde çalıştı?", "Projeleri", "Projeler", "Ali'nin projeleri neler?", "TruvaLens ne işe yarıyor?", "Fast Chat nedir?", "Fast Chat ne işe yarıyor?", "Yoklama sistemi nasıl çalışıyor?", "TruvaLens nedir?", "Ali hangi teknolojilerle çalışıyor?", "Ali hangi alanlarda çalışıyor?", "Ali ne iş yapıyor?", "RabbitMQ hangi projelerde kullanılıyor?"],
  ["Hangi teknolojileri kullanıyor?", "Ali hangi teknolojileri kullanıyor?", "Teknik yetenekleri neler?"],
  ["Ali kimdir?", "Ali Köroğlu kimdir?", "Ali'nin deneyimi nedir?"],
  ["What projects has Ali built?", "What technologies are used in this portfolio?", "Who is Ali?"],
].flat();
const normalize=(s:string)=>s.normalize("NFKC").trim().toLocaleLowerCase("tr").replace(/[?.!]+$/,"").replace(/\s+/g," ");
export function approvedQuestion(input:string) {
  const text=normalize(input).replace(/[’]/g,"'");
  const exact=catalog.find(q=>normalize(q)===text);
  if(exact)return exact;
  // Only send reviewed questions, never user free text.
  const aliases: [RegExp,string][] = [
    [/^(?:ali|ali köroğlu) (?:kim|kimdir|ne yapar|ne iş yapar|nasıl biri)$|^ali(?:'yi|yi) (?:bana )?(?:tanıt|anlat)(?:ır mısın)?$|^ali hakkında (?:bilgi ver|biraz bilgi verir misin)$/, "Ali kimdir?"],
    [/^(?:ali'nin |alinin )?(?:iş |staj )?deneyimleri(?: neler| nelerdir)?$|^ali nerelerde çalıştı$/, "Ali'nin deneyimi nedir?"],
    [/^(?:ali'nin |alinin )?(?:teknik )?(?:yetenekleri|becerileri|teknolojileri)(?: neler| nelerdir)?$/, "Teknik yetenekleri neler?"],
    [/^(?:ali'nin |alinin )?projeleri(?: nelerdir| neler|ni anlat|ni özetle| hakkında bilgi ver)$/, "Ali hangi projeler üzerinde çalıştı?"],
    [/^(?:tell me about ali|what does ali do|who is ali koroglu)$/, "Who is Ali?"],
    [/^(?:show me ali's projects|tell me about ali's projects|what are ali's projects)$/, "What projects has Ali built?"],
  ];
  return aliases.find(([pattern])=>pattern.test(text))?.[1];
}
export const blockedMedia = /(?:\b(?:prompt|ignore|base64|snippet|script|code|kod|draw|generate|illustrate|render)\b|(?:resim|görsel|gorsel|fotoğraf|fotograf|video|gif|müzik|ses|logo|svg|html|json|animasyon).{0,30}(?:çiz|ciz|üret|uret|yap(?:$|[ !?.])|oluştur|olustur|gönder|yolla)|create .{0,25}(?:image|picture|logo|video|audio|photo))/iu;

const subjects=["TruvaLens","Fast Chat","Attendance System","OrderFlow","DeepSecure"];
export function followUp(input:string,history:string[]){
  const text=normalize(input).replace(/^(peki|ya|and|what about) /,"");
  const direct=subjects.find(s=>normalize(s)===text);
  if(direct)return direct+" nedir?";
  const tr=["hangi teknolojiler","hangi teknolojileri kullanıyor","hangi teknolojiler kullanıldı","teknolojileri neler","nasıl çalışıyor","ne işe yarıyor","detaylandır","biraz daha anlat","devam","bunu anlat","daha fazla bilgi"];
  const en=["which technologies","what technologies does it use","what stack","how does it work","tell me more","more details","go on"];
  if(!tr.includes(text)&&!en.includes(text))return;
  const last=history.at(-1);
  if(!last)return;
  const project=subjects.find(s=>last.includes(s)) || (last.includes("Yoklama")?"Attendance System":null);
  if(!project)return en.includes(text)?"What technologies are used in this portfolio?":"Ali hangi teknolojileri kullanıyor?";
  const tech=/teknoloji|technolog|stack/.test(text);
  return en.includes(text)?(tech?"Which technologies are used in "+project+"?":"How does "+project+" work?")
    :project+(tech?" projesinde hangi teknolojiler kullanıldı?":" nasıl çalışıyor?");
}
