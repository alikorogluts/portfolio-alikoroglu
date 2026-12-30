import {findEntityCandidates,projectIdentity} from "./normalize-user-query";
import type { PublicProject } from "@/lib/portfolio-data";
import { isSafeOutput, sanitizeContext } from "./assistant-policy";
import { plain } from "./conversation";

function words(value: string) {
  return plain(value).replace(/[^\p{L}\p{N}+#]+/gu, " ").trim();
}
function clean(value?: string) {
  const text = sanitizeContext(value?.trim() || "");
  return isSafeOutput(text) ? text : "";
}

// Only localize facts present in the published card. Unknown cards can still show their stack.
function turkishSummary(value: string) {
  if (/[çğıöşü]|\b(?:icin|olarak|ile|uygulama|sistemi)\b/i.test(value)) return value;
  const descriptions: [RegExp,string][] = [
    [/deepfake detection/i,"Görsellerde deepfake ve manipülasyon izlerini tespit etmek için geliştirilen bir platform."],
    [/image analysis platform/i,"Görselleri analiz eden bir platform."],
    [/messaging and file sharing/i,"Mesajlaşmayı ve dosya paylaşımını destekleyen bir uygulama."],
    [/habit tracking/i,"Günlük alışkanlıkları takip etmeye yarayan bir uygulama."],
    [/rockfall early warning/i,"Kaya düşmesi riskini takip eden bir erken uyarı sistemi."],
    [/attendance (?:tracking )?system/i,"Yoklama takibi için geliştirilen bir sistem."],
    [/bilingual.*corporate website/i,"İki dilde hizmet veren kurumsal bir web sitesi."],
  ];
  return descriptions.find(([pattern])=>pattern.test(value))?.[1] || "";
}

export function projectGuide(question: string, selection: unknown, projects: PublicProject[], tr: boolean) {
  const q = words(question);
  const available = projects.filter(p => p.isPublished !== false && clean(p.name) === p.name && p.name);
  const aliases=findEntityCandidates(q).filter(e=>e.category==="project").map(e=>e.canonical);
  const mentions = available.filter(p => {
    const title = words(p.name);
    return aliases.includes(projectIdentity(p))||title && [title, title.replaceAll(" ", ""), words(p.slug || "")].some(key =>
      key && (" " + q + " ").includes(" " + key + " "));
  }).sort((a,b) => b.name.length - a.name.length);
  const named = mentions.filter(p => !mentions.some(other =>
    other !== p && (" " + words(other.name) + " ").includes(" " + words(p.name) + " ")));
  const stack = /\b(stack|tech|technologies|tools|teknoloji\w*|araclar|altyapi\w*)\b/.test(q);
  const details = /\b(how|work|details|more|nasil|detay\w*|devam|mimari\w*)\b/.test(q);
  const links = /\b(github|demo|repo|link|denemek)\b/.test(q);
  const relevant = /^(?:(?:peki|ya|and) )?(?:bu proje\w*|bunu|ne ise|nasil calis|hangi arac|hangi dil|which tech|what is it|anlat|bana anlat|detay|devam|hangi teknoloji|teknoloji|altyapi|mimari|stack|tech|what stack|which technologies|what technologies|what does it|how does it|tell me more|more details|github|demo|repo|link|it |this project)/.test(q);
  const split = (p: PublicProject) => clean(p.stack).split(/[,|•]/).map(s => s.trim()).filter(Boolean);
  if (!named.length && /hangi proje|which project|what project/.test(q)) {
    const tools = [...new Set(available.flatMap(split))].filter(tool =>
      words(tool) && (" " + q + " ").includes(" " + words(tool) + " "));
    if (tools.length) {
      const answer = tools.slice(0, 4).map(tool => {
        const matches = available.filter(p => split(p).includes(tool));
        return tool + " · " + matches.map(p => p.name).join(", ");
      }).join("\n");
      return {answer: (tr ? "Proje kartlarında şu eşleşmeleri buldum" : "Here’s what I found in the project cards") + "\n" + answer};
    }
  }
  const selected = named[0] || (relevant && available.find(p => p.name === selection));
  const describe = (p: PublicProject) => {
    const description = clean(p.description) || clean(p.spotlightDescription);
    const summary = tr ? turkishSummary(description) : description;
    const tools = clean(p.stack);
    const tech = tools ? (tr ? "Kullanılan teknolojiler" : "Tech stack") + " · " + tools : "";
    const extra = tr ? turkishSummary(clean(p.spotlightDescription)) : clean(p.spotlightDescription);
    const facts = named.length > 1 ? [summary, tech] : stack ? [tech] :
      details ? [extra || summary, tech, tr ? "" : clean(p.metric)] : [summary || tech];
    const display=projectIdentity(p)===p.name?p.name:projectIdentity(p)+" ("+p.name+")";
    return display + "\n" + (facts.filter(Boolean).join("\n") ||
      (tr ? "Bu bilgi proje kartında henüz yer almıyor." : "This detail isn’t listed on the project card yet."));
  };
  if (named.length > 1) {
    const [a,b] = named;
    const common = split(a).filter(item => split(b).some(t => plain(t) === plain(item)));
    return { answer: [describe(a), describe(b), common.length && (tr ? "Ortak teknolojiler" : "Shared tools") + " · " + common.join(", ")].filter(Boolean).join("\n\n") };
  }
  if (!selected) return;
  if (links && !selected.githubUrl && !selected.demoUrl) {
    return {answer: tr ? "Bu proje için henüz bir bağlantı paylaşılmamış." :
      "There isn’t a published link for this project yet.", project: selected.name};
  }
  const answer = links ? (tr ? "Yayımlanan bağlantıları aşağıdaki proje kartında bulabilirsiniz." :
    "Open the project card below to see the published links.") : describe(selected);
  return { answer, project: selected.name };
}
