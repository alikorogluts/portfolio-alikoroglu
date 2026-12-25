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

export function projectGuide(question: string, selection: unknown, projects: PublicProject[], tr: boolean) {
  const q = words(question);
  const available = projects.filter(p => p.isPublished !== false && clean(p.name) === p.name && p.name);
  const mentions = available.filter(p => {
    const title = words(p.name);
    return title && [title, title.replaceAll(" ", ""), words(p.slug || "")].some(key =>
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
    const summary = clean(p.description) || clean(p.spotlightDescription);
    const tools = clean(p.stack);
    const tech = tools ? (tr ? "Kullanılan teknolojiler" : "Tech stack") + " · " + tools : "";
    const extra = clean(p.spotlightDescription);
    const facts = named.length > 1 ? [summary, tech] : stack ? [tech] :
      details ? [extra || summary, tech, clean(p.metric)] : [summary || tech];
    return p.name + "\n" + (facts.filter(Boolean).join("\n") ||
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
