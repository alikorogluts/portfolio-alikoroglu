export const destinations = {
  projects: ["Explore projects", "Projeleri gör"],
  skills: ["See technical skills", "Yetenekleri gör"],
  experience: ["View experience", "Deneyimleri gör"],
  profile: ["About Ali", "Ali hakkında"],
  contact: ["Go to contact", "İletişime git"],
} as const;
export type Destination = keyof typeof destinations;

export function plain(value: string) {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu,"").replace(/ı/g,"i")
    .trim().replace(/[.!?]+$/,"").replace(/\s+/g," ");
}
type Language = "tr" | "en";

// Correct only standalone greetings. Never rewrite a name, project or private message.
function greetingText(value: string) {
  const text = plain(value).replace(/[ 👋😊🙂!?.]+$/gu, "");
  if (/^(?:merahaba|merhba|merhaba+|meraba+|merhabalar|mrb|slm|selam+|selamlar|sa|merhab|merhbaa|mehaba)$/.test(text))
    return "merhaba";
  return text;
}

export function languageRequest(value: string): Language | undefined {
  const text = plain(value);
  if (/^(?:please )?(?:english|in english|switch to english|reply in english|ingilizce)(?: please| devam| konusalim)?$/.test(text)) return "en";
  if (/^(?:lutfen )?(?:turkce|turkish|in turkish|switch to turkish)(?: lutfen| devam| devam edelim| konusalim| cevap ver| yaz)?$/.test(text)) return "tr";
}

export function questionLanguage(question: string, previous?: Language): Language {
  const request = languageRequest(question);
  if (request) return request;
  const text = greetingText(question);
  if (/^(?:hi|hey|hello|hello there|thanks|thank you|how are you|who are you)$/.test(text)) return "en";
  if (/^(?:merhaba|gunaydin|iyi gunler|iyi aksamlar|nasilsin|sag ol|tesekkurler)$/.test(text)) return "tr";
  if (/\b(?:teklifi|teklifim|yapalim|almak|calisalim|istiyorum|istiyom|istiyoruz|yaptir\w*|calismak|aliyle|varmi|neler|olur|evet|hayir|tamam|atla|is teklifi|butce|uzaktan|gorusmek|yardim|baska|yapmak|anlatir|teslim|pozisyon|ariyoruz|kafe|fiyat|isbirligi|is birligi|ortaklik|birlikte|is yapmak|yazilim|lazim|hafta)\b/.test(text)) return "tr";
  if (/^(?:who |what |how |which |can you |could you |i want |i need |we (?:want|need|are|have) |tell me |show me |my name is |i am |i'm )/.test(text)) return "en";
  if (/\b(?:staj\w*|acik|musait|isler\w*|is ariyor|ingilizce|yapti|yaptigi|okudu|mezun|calismis|biliyor|kullanmis|var|mi|mu|tecrube\w*|hakkinda|karsilastir|detaylandir|altyapisi|mimarisi|merhaba|selam|selamlar|sen|tanit|yapabilirsin|sagol|deneyimini|gosterir|anlatir|beni|deneyimleri|iletisime|calisti|calistigi|yetenekleri|projelerine|kimsin|kendini|adim|benim|tesekkurler|projelerini|becerileri|nerede|nasilsin|tesekkur|gunaydin|iletisim|ne|hangi|nasil|kim|kimdir|ben|kod|ver|goster|paylas|proje(?:ler|leri)?|bilgi|teklif|sifre|seni|yaz|lutfen|peki|nedir|anlat|devam|teknoloji(?:ler|leri)?|kullaniyor|deneyim|yetenek|calisiyor)\b/i.test(text)) return "tr";
  if (/\b(?:hiring|job offer|join our team|looking for|i would like|interested in|job opening)\b/.test(text)) return "en";
  if (/[çğıöşü]/i.test(question)) return "tr";
  if (previous) return previous;
  return /[çğıöşü]/i.test(question) ? "tr" : "en";
}

export function introduction(value: string) {
  const text = plain(value).replace(/^(?:merhaba|selam|hello|hi)[,!]? /,"");
  return text.replace(/^(?:benim adim|adim|ben|my name is|i am|i['’]m) /,"");
}
export function sectionFor(value: string): Destination | undefined {
  const text = plain(value);
  if (/contact|iletisim|ulas|hire|job|collaborat|is birligi|teklif|freelance|reach out/.test(text)) return "contact";
  if (/experience|internship|deneyim|staj|calisti[gğ]i (?:yer|firma)|nerede calisti|work history/.test(text)) return "experience";
  if (/proje|project|truvalens|fast chat|orderflow|yoklama|attendance|deepsecure/.test(text)) return "projects";
  if (/skill|teknoloji|technolog|yetenek|tech stack|tools/.test(text)) return "skills";
  if (/who is ali|about ali|ali (?:koroglu )?kim|hakkinda|profil|ne is yapiyor/.test(text)) return "profile";
}
export function welcome(value:string, tr:boolean, known:boolean) {
  const text=greetingText(value);
  if (languageRequest(value)) return {answer: tr ? "Tabii, Türkçe devam edelim." : "Sure, let’s continue in English."};
  if (/^(?:merhaba|selam|selamlar|hey|hi|hello|gunaydin|iyi gunler|iyi aksamlar|nasilsin|sen kimsin|kimsin|kendini tanit|ne yapabilirsin|who are you|what can you do|how are you|hello there)$/.test(text)) {
    const greeting=tr ? "Merhaba! Ben Ali Köroğlu’nun kişisel asistanıyım. Size nasıl yardımcı olabilirim?" : "Hi! I’m Ali Köroğlu’s personal assistant. How can I help you today?";
    return {answer:greeting+(known?"":tr?" İsterseniz önce tanışalım. Size nasıl hitap edeyim?":" If you’d like, tell me what to call you."), asksName:!known};
  }
  if (/^(?:tesekkurler|tesekkur ederim|sag ol|sagol|thanks|thank you)$/.test(text)) {
    return {answer:tr?"Rica ederim! Ali’nin projelerinden birini birlikte incelemek ister misiniz?":"You’re very welcome! Would you like to explore one of Ali’s projects?",section:"projects"};
  }
}
export function visitorName(value:string, asked:boolean) {
  const text=value.trim().replace(/[.!]+$/,"");
  const name=text.replace(/^(?:merhaba|selam|hello|hi)[,!]?\s+/i,"")
    .replace(/^(?:benim ad[ıi]m|ad[ıi]m|ben|my name is|i am|i['’]m)\s+/i,"");
  if (!asked && !/^(?:(?:merhaba|selam|hello|hi)[,!]?\s+)?(?:benim ad[ıi]m|ad[ıi]m|ben|my name is|i am|i['’]m)\s+/i.test(text))return;
  if (!/^\p{L}[\p{L}’'-]{1,28}(?: \p{L}[\p{L}’'-]{1,28}){0,2}$/u.test(name))return;
  if (plain(name)==="ali") return "Ali";
  if (/\b(no|hayir|tamam|peki|olur|ok|atla|evet|var|ne|nasil|neden|is|proje|backend|remote|meraba|skip|gec|yok|evet|yes|please|goster|anlat|devam|tell|show|what|how|neden|kim|kimsin|merhaba|selam|hello|hi|ben|ali|a|an|bir|developer|recruiter|ogrenci|muhendis|istemiyorum|yardim|kod|code)\b/.test(plain(name)))return;
  return name.split(" ")[0];
}

export function projectAnchor(name: string) {
  return "project-" + Array.from(name, char => char.codePointAt(0)?.toString(36)).join("-");
}
