import { plain } from "./conversation";
import { isBlockedQuestion, isPrivateInput } from "./assistant-policy";

export const stages = {
  new: ["New", "Yeni"],
  contacted: ["In discussion", "Görüşülüyor"],
  won: ["Agreed", "Anlaşıldı"],
  lost: ["Declined", "Reddedildi"],
};
export type Stage = keyof typeof stages;
export function stageOf(value: unknown): Stage {
  return typeof value === "string" && Object.hasOwn(stages, value)
    ? (value as Stage)
    : "new";
}
// Never use visitor text as a key, label, example or URL parameter.
export const subjects = {
  booking: ["Reservations", "Rezervasyon", "rezervasyon", "reservation"],
  shop: ["E-commerce", "E-ticaret", "e-ticaret", "online store"],
  hiring: ["Job offers", "İş teklifleri", "iş teklifi", "job offer"],
  pricing: ["Budget and timing", "Bütçe ve süre", "bütçe", "budget"],
  mobile: ["Mobile apps", "Mobil uygulamalar", "mobil uygulama", "mobile app"],
  website: ["Websites", "Web siteleri", "web sitesi", "website"],
  projects: ["Portfolio", "Portfolyo", "projeler", "projects"],
  other: ["Unclassified", "Diğer", "", ""],
};
export function missedTopic(question: string) {
  if (isPrivateInput(question) || isBlockedQuestion(question)) return;
  const s = plain(question);
  if (/rezerv|randevu|booking|reservation/.test(s)) return "booking";
  if (/ticaret|magaza|shop|commerce|online store/.test(s)) return "shop";
  if (/teklif|ise alim|hiring|is ilan|job|hire/.test(s)) return "hiring";
  if (/butce|ucret|sure|fiyat|price|budget|deadline/.test(s)) return "pricing";
  if (/mobil|android|ios/.test(s)) return "mobile";
  if (/web|site/.test(s)) return "website";
  if (/proje|project|portfolio/.test(s)) return "projects";
  return "other";
}
export const probes = [
  {
    q: "Ali kimdir?",
    terms: ["yazilim", "muhendis", "gelistirici", "backend"],
  },
  {
    q: "TruvaLens ne işe yarıyor?",
    terms: ["deepfake", "sahte", "manipulasyon"],
  },
  {
    q: "Ziraat’te ne yaptı?",
    terms: ["signalr", "react", "mesaj", "typescript"],
  },
  {
    q: "What technologies are used in this portfolio?",
    terms: ["next.js", "nextjs", "react", "typescript"],
  },
  {
    q: "İş yapmak istiyorum Aliyle ben",
    terms: ["teklif", "proje", "sektor", "ihtiyac", "is birligi"],
  },
];
export function checkAnswer(q: string, answer: string) {
  const probe = probes.find((p) => p.q === q);
  return probe?.terms.some((term) => plain(answer).includes(term));
}
