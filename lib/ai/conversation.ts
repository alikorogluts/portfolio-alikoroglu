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
export function questionLanguage(question: string): "tr" | "en" {
  return /\b(?:karsilastir|detaylandir|altyapisi|mimarisi|merhaba|selam|selamlar|sen|tanit|yapabilirsin|sagol|deneyimini|gosterir|anlatir|beni|deneyimleri|iletisime|calisti|calistigi|yetenekleri|projelerine|kimsin|kendini|adim|benim|tesekkurler|projelerini|becerileri|nerede|nasilsin|tesekkur|gunaydin|iletisim|ne|hangi|nasil|kim|kimdir|ben|kod|ver|goster|paylas|proje(?:ler|leri)?|bilgi|teklif|sifre|seni|yaz|lutfen|peki|nedir|anlat|devam|teknoloji(?:ler|leri)?|kullaniyor|deneyim|yetenek|calisiyor)\b/i.test(plain(question)) || /[çğıöşü]/i.test(question) ? "tr" : "en";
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
  const text=plain(value);
  if (/^(?:merhaba|selam|selamlar|hey|hi|hello|gunaydin|iyi gunler|nasilsin|sen kimsin|kimsin|kendini tanit|ne yapabilirsin|who are you|what can you do|how are you|hello there)$/.test(text)) {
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
  if (/\b(no|hayir|skip|gec|yok|evet|yes|please|goster|anlat|devam|tell|show|what|how|neden|kim|kimsin|merhaba|selam|hello|hi|ben|ali|a|an|bir|developer|recruiter|ogrenci|muhendis|istemiyorum|yardim|kod|code)\b/.test(plain(name)))return;
  return name.split(" ")[0];
}

export function projectAnchor(name: string) {
  return "project-" + Array.from(name, char => char.codePointAt(0)?.toString(36)).join("-");
}
