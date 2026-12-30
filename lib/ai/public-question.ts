import { findEntityCandidates,projectIdentity } from "./normalize-user-query";
import { plain, sectionFor } from "./conversation";
import { isSafeOutput } from "./assistant-policy";
import type { PublicProject } from "@/lib/portfolio-data";

// Compose reviewed questions from public names and topics only. No visitor text in prompts, cache or evidence.
const tools = ["ASP.NET Core","ASP.NET","React Native","Next.js","TypeScript","JavaScript","Python","Flutter","PostgreSQL","SQL Server","RabbitMQ","SignalR","Docker","Prisma","Entity Framework","C#","SwinV2","React",".NET","SQL","Redis","Java","Azure","Git","REST API","API","MVC","PHP","Node.js","Angular","Vue","Kubernetes","Clean Architecture"];
const key=(s:string)=>plain(s).replace(/[^\p{L}\p{N}+#]+/gu," ").trim();
export function publicQuestion(input:string, projects:PublicProject[], selected:unknown, last?:string) {
  const q=key(input);
  const has=(s:string)=>!!key(s) && (" "+q+" ").includes(" "+key(s)+" ");
  const published=projects.filter(p=>p.isPublished!==false && p.name.length<=65 && isSafeOutput(p.name));
  const entities=findEntityCandidates(q);
  const aliases=entities.filter(e=>e.category==="project").map(e=>key(e.canonical));
  const named=published.filter(p=>aliases.includes(key(projectIdentity(p)))||has(p.name)||has(key(p.name).replaceAll(" ",""))||(p.slug&&has(p.slug)))
    .sort((a,b)=>b.name.length-a.name.length).slice(0,2);
  const follow=/^(?:(?:peki|ya|and|what about) )?(?:orada|burada|bunda|bunu|bu proj\w*|bu uygulama\w*|bunun|neden|nasil|ne ise|hangi|daha|ayrinti\w*|detay\w*|devam|mimari\w*|teknoloji\w*|how|why|which|what|tell me more|more details|it|its|this project)\b/.test(q);
  const active=published.find(p=>p.name===selected);
  const area=sectionFor(input);
  if(!named.length && active && follow && !/staj|deneyim|ali\b|projeler|projects|internship|experience/.test(q)) named.push(active);
  const titles=named.map(p=>projectIdentity(p)===p.name?p.name:projectIdentity(p)+" ("+p.name+")");
  const stack=[...new Set([...tools.filter(has),...entities.filter(e=>e.category!=="project").map(e=>e.canonical)])].filter(t=>!tools.some(longer=>longer!==t&&has(longer)&&key(longer).includes(key(t)))).slice(0,3);
  const topics=[
    [/backend|back end/,"backend"],[/frontend|front end/,"frontend"],[/full stack|fullstack/,"full-stack"],
    [/yapay zeka|makine ogren|deepfake|gorsel analiz|machine learning|deep learning|\bai\b/,"yapay zeka"],
    [/mobil/,"mobil"],[/veritabani|veri tabani|database/,"veritabanı"],[/gercek zaman|real time/,"gerçek zamanlı"],
    [/teknofest|kaya dus|rockfall/,"TEKNOFEST"],[/web site|web geli|web develop/,"web"],
    [/guvenlik|security/,"güvenlik"],[/testler|testing/,"test"]
  ] as const;
  const focus=[...stack,...topics.filter(([pattern])=>pattern.test(q)).map(([,t])=>t)].slice(0,4).join(", ");
  const employer=/ziraat/.test(q)?"Ziraat":/halk ?bank/.test(q)?"Halkbank":/artvin/.test(q)?"Artvin Çoruh Üniversitesi":"";
  const availability=/is ariyor|is firsat|isler\w* acik|hangi (?:is|pozisyon|rol)|musait|available|availability|remote|uzaktan|acik mi|looking for work|open to|job opportunities/.test(q);
  const spoken=/ingilizce|yabanci dil|speak english|english level|spoken language/.test(q);
  const prior=follow && last && !named.length && !employer && !focus && (!area || area==="skills") && !/egitim|mezun|universite/.test(q)
    ? last.split(" — ")[0] : "";
  const detail=/neden|why|sebep|avantaj/.test(q)?"Seçim gerekçesi belgelenmiş mi? Gerekçe uydurma."
    :/mimari|architecture|nasil calis|how does|altyapi|isleyis/.test(q)?"Bileşenlerin birlikte nasıl çalıştığını açıkla."
    :/basari|derece|sonuc|result|award|odul|accuracy/.test(q)?"Belgelenen sonuç veya derece nedir?"
    :/rol|katki|contribut|gorev|sorumlu|ne yapti/.test(q)?"Ali hangi işleri üstlendi?"
    :/biliyor|bilgisi|tecrube|familiar|proficient|does ali know/.test(q)?"Bu beceriye dair hangi kanıt var? Yetkinlik seviyesi uydurma."
    :/teknoloji|technolog|stack|hangi dil|kullan|tools|framework/.test(q)?"Hangi teknolojiler hangi amaçla kullanıldı?"
    :/ne zaman|kac yil|tarih|when|how long|sure/.test(q)?"Yayımlanan tarih ve süre bilgilerini belirt."
    :/detay|ayrinti|daha|more|devam/.test(q)?"Somut bir örnekle detaylandır.":"Amacı ve somut örnekleri açıkla.";
  const subject=titles.length>1?titles.join(" ve ")+" projelerini karşılaştır"
    :titles.length?titles[0]+" projesini anlat"
    :employer||area==="experience"||/tecrube|nerelerde calis|work experience/.test(q)? "Ali'nin "+employer+" iş ve staj deneyimini anlat"
    :spoken?"Ali'nin yabancı dil ve İngilizce seviyesi belirtilmiş mi? Bilgi yoksa iletişim seçeneğine yönlendir"
    :/portfolyo|portfolio|bu site/.test(q)&&/teknoloji|stack|hangi dil|built with|technolog/.test(q)?"Bu portfolyo sitesinin teknolojileri neler? Diğer projelerin araçlarını bu siteye atfetme"
    :availability?"Ali hangi iş fırsatlarına açık? Yalnızca profilindeki beyanı aktar"
    :/mezun|egitim|universite|okudu|graduat|education|degree|school/.test(q)?"Ali'nin eğitim geçmişini anlat"
    :/neden.*(?:ise al|tercih|sec)|hire ali|uygun|strongest|guclu yon|one cik|en iyi|best project/.test(q)?"Ali'nin güçlü yanlarını ilgili proje ve deneyimleriyle değerlendir"
    :prior || (area==="projects"||focus||/calismalari|neler yap|urunler|proje|projct/.test(q)?"Ali'nin ilgili projelerini ve teknik deneyimini açıkla"
    :area==="skills"||/beceri|uzman|biliyor|bildigi|programlama|yazilim dili|hangi dil/.test(q)?"Ali'nin teknik yeteneklerini ve kullandığı araçları anlat"
    :area==="profile"||/\bali(?:nin|yi)?\b.*(?:yapar|tanit|anlat|developer|yazilim|hakkinda|bilgi|kariyer|calis|kim|does|about|background)/.test(q)?"Ali'nin profesyonel profilini anlat":"");
  if(!subject)return;
  if(!spoken&&!availability&&!titles.length&&!focus&&!employer&&!prior&&!area&&!/ali|tecrube|mezun|egitim|universite|okudu|graduat|education|degree|school|programlama|hangi dil|beceri|uzman|yazilim|is ariyor|work experience|projct/.test(q))return;
  return {question:[subject,focus,detail].filter(Boolean).join(" — "),project:titles.length===1?named[0].name:undefined};
}
