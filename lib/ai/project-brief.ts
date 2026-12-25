import { z } from "zod";
import { isBlockedQuestion, isPrivateInput, isSafeOutput } from "./assistant-policy";
import { blockedMedia } from "./approved-questions";

const field = z
  .string()
  .trim()
  .min(1)
  .max(190)
  .refine(
    (s) =>
      !isBlockedQuestion(s) &&
      !isPrivateInput(s) &&
      !blockedMedia.test(s) &&
      isSafeOutput(s) &&
      !/[\r\n]|(?:private|özel|ozel)\s*:/iu.test(s),
  );
const schema = z
  .object({
    language: z.enum(["tr", "en"]),
    sector: field.optional(),
    need: field.optional(),
    budget: field.optional(),
    deadline: field.optional(),
    done: z.boolean().optional(),
  })
  .strict();
type Brief = z.infer<typeof schema>;
type Project = {
  name: string;
  isPublished?: boolean;
  description?: string | null;
  stack?: string | null;
  label?: string | null;
};
const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/g, "i");
const intent =
  /is ?birligi|birlikte calis|proje ortak|ortakli|ortak ol|proje yapmak|proje gelistir|projemiz var|proje yaptir|bir projem|yaptir|teklif|projem var|proje fikr|proje hakkinda gorus|freelance|hire ali|work with ali|collaborat|partnership|project idea|quote|proje baslat/;
const service =
  /web ?site|web sitesi|site yaptir|dijital menu|digital menu|online rezervasyon|site kur|mobil uygulama|mobile app|web app|yazilim|online shop|e-?ticaret|e-?commerce|rezervasyon|booking|randevu|crm|panel|otomasyon|chatbot|mesajlasma|\bapi\b/;
const sector =
  /\b(kafe|cafe|restoran|restaurant|otel|hotel|klinik|clinic|saglik|healthcare|egitim|education|emlak|real estate|perakende|retail|lojistik|logistics|turizm|tourism|magaza|okul|kuafor|salon|mimarlik|insaat|hukuk|fintech|fitness)\w*/;
const skip =
  /^(?:gec|atla|yok|belirsiz|bilmiyorum|sonra|skip|unknown|not sure|undecided|no|hayir|istemiyorum|belirlemedim)[.! ]*$/;
const price =
  /fiyat|kac (?:tl|lira|gun)|ne kadar|ne zamana|surede|price|how much|how long|cost|teslim suresi/;
const categories = [
  /rezervasyon|randevu|booking|appointment|reservation/,
  /menu|kafe|cafe|restaurant|restoran/,
  /e-?ticaret|e-?commerce|siparis|order|shop|magaza|store/,
  /chat|mesaj|messag|signalr/,
  /yoklama|attendance|\bqr\b/,
  /yapay zeka|machine learning|deepfake|\bai\b/,
  /mobil|flutter|android|ios\b/,
  /backend|\bapi\b|\.net/,
  /web|next\.js|react|site/,
];

function reference(brief: Brief, projects: Project[]) {
  const target = normalize([brief.need, brief.sector].join(" "));
  const matches = categories.filter((r) => r.test(target));
  let best = "",
    score = 0;
  for (const p of projects) {
    if (p.isPublished === false || !isSafeOutput(p.name) || p.name.length > 80) continue;
    const source = normalize([p.name, p.description, p.stack, p.label].join(" "));
    const rank = matches.reduce(
      (n, r) => n + Number(r.test(source)) + 2 * Number(r.test(normalize(p.name))),
      0,
    );
    if (rank > score) {
      best = p.name;
      score = rank;
    }
  }
  return best;
}

export function summarize(b: Brief) {
  const labels =
    b.language === "tr"
      ? ["Sektör", "İhtiyaç", "Bütçe", "Hedef tarih"]
      : ["Industry", "Goal", "Budget", "Target date"];
  return [b.sector, b.need, b.budget, b.deadline]
    .map((v, i) => (v ? labels[i] + ": " + v : ""))
    .filter(Boolean)
    .join("\n");
}

// The browser holds only editable brief fields. Never put them in evidence or model prompts.
export async function consult(question: string, previous: unknown, getProjects: () => Promise<Project[]>) {
  const q = normalize(question).replace(/[.!?]+$/, "");
  const parsed = schema.safeParse(previous);
  const active = parsed.success && !parsed.data.done;
  const selling =
    intent.test(q) ||
    (service.test(q) &&
      /istiyor|ihtiyac|lazim|need|want|looking|build|yapabilir|ariyor|price|fiyat|cost|ne kadar/.test(q));
  if (!active && !selling) {
    if (parsed.success && /^(iptal|cancel)$/.test(q))
      return {
        brief: null,
        answer: parsed.data.language === "tr" ? "Taslağı sildim." : "I cleared the draft.",
      };
    return;
  }
  if (
    active &&
    !selling &&
    /^(?:ali |projeler|projects|what projects|who is |hangi proje|fast chat|truvalens|orderflow|yoklama sistemi|teknolojiler)/.test(
      q,
    )
  )
    return;
  const b: Brief = active
    ? { ...parsed.data }
    : {
        language:
          /\b(i|we|my|our|hire|want|need|looking|quote|build|how|can|collaborate|partnership|website|project|work)\b/.test(
            q,
          ) && !/istiyor|yaptir|ihtiyac|lazim|teklif/.test(q)
            ? "en"
            : "tr",
      };
  if (active && /[çğıöşü]|\b(istiyorum|atla|kafe|butce|hafta|teslim|sektor)\b/i.test(question))
    b.language = "tr";
  const tr = b.language === "tr";
  if (/^(iptal|vazgectim|cancel|stop|birak)[.! ]*$/.test(q))
    return { brief: null, answer: tr ? "Taslağı sildim." : "I cleared the draft." };
  const reply = (answer: string) => ({ brief: b, answer });
  const clean = question.replace(/\s+/g, " ").trim();
  if (!field.safeParse(clean).success)
    return reply(
      tr
        ? "Lütfen kişisel bilgi eklemeden 190 karakter içinde kısaca anlatın."
        : "Please use up to 190 characters and omit personal details.",
    );
  const found = sector.exec(q);
  const industry = found && clean.slice(found.index, found.index + found[1].length);
  const amount = clean
    .match(
      /(?:[₺$€£]\s*\d[\d., ]*|\d[\d., ]*\s*(?:bin|k\b|thousand)?\s*(?:tl|try|usd|eur|₺|\$|€|lira|dollars?))/iu,
    )?.[0]
    ?.trim();
  const date = clean.match(
    /\b(?:\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d+\s*(?:gün|hafta|ay|days?|weeks?|months?)|\d{1,2}\s+(?:ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)(?:\s+\d{4})?)/iu,
  )?.[0];
  if (amount) b.budget = amount;
  if (date) b.deadline = date;
  const skipped = skip.test(q);
  const asking = price.test(q);
  const handoff = /^(?:ozetle|ilet|gonder|iletisime gec|contact ali|summarize|send)[.! ]*$/.test(q);
  if (!b.sector && industry) b.sector = industry;
  if (service.test(q) && (!asking || !b.need)) {
    const need = clean
      .replace(amount || "", "")
      .replace(date || "", "")
      .replace(/[, .]*(?:bütçe|bütçem|budget|teslim|deadline|by)?[: ,.-]*$/iu, "")
      .trim();
    if (need) b.need = need;
  }
  if (active && !asking && !handoff && !amount && !date) {
    if (!parsed.data.sector && !b.sector && !service.test(q))
      b.sector = skipped ? (tr ? "Belirtilmedi" : "Unspecified") : clean;
    else if (parsed.data.sector && !b.need && !skipped) b.need = clean;
    else if (parsed.data.need && parsed.data.sector && !service.test(q)) {
      if (skipped) b.done = true;
      else if (
        /tarih|teslim|deadline|by |sonu|next |ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik|january|february|march|april|june|july|august|september|october|november|december/.test(
          q,
        )
      )
        b.deadline = clean;
      else if (/\d|butce|budget/.test(q)) b.budget = clean;
      else if (/^(evet|yes|tamam|olur|iletin|lutfen iletin)$/.test(q)) b.done = true;
    }
  }
  const caution = tr
    ? "Fiyat ve teslim süresini Ali kapsamı inceledikten sonra değerlendirebilir."
    : "Ali can assess cost and timing after reviewing the scope.";
  const prefix = asking ? caution + " " : "";
  if (!handoff && !b.sector)
    return reply(
      prefix +
        (tr
          ? "Ali ile projenizi birlikte değerlendirebiliriz. Hangi sektörde çalışıyorsunuz?"
          : "Let’s explore how Ali could help. What industry are you in?"),
    );
  if (!handoff && !b.need) {
    const cafe = /kafe|cafe|restoran|restaurant/.test(normalize(b.sector || ""));
    return reply(
      prefix +
        (cafe
          ? tr
            ? "Dijital menüyle fiyatları anında güncelleyebilir, online rezervasyonla telefon trafiğini azaltabilirsiniz. Hangisi önceliğiniz?"
            : "A digital menu simplifies price changes and online bookings can reduce calls. Which matters most?"
          : tr
            ? "İlk olarak hangi sorunu çözmek istiyorsunuz?"
            : "What problem would you like to solve first?"),
    );
  }
  const example =
    b.need &&
    !b.done &&
    !handoff &&
    !(parsed.success && parsed.data.need === b.need && parsed.data.sector === b.sector)
      ? reference(b, await getProjects())
      : "";
  const benefit =
    !parsed.data?.sector || !parsed.data?.need
      ? /kafe|cafe|restoran|restaurant/.test(normalize(b.sector || "")) &&
        /web|site/.test(normalize(b.need || ""))
        ? tr
          ? "Menünüzü kolayca güncelleyebileceğiniz ve masa taleplerini tek yerde toplayabileceğiniz bir siteyle başlayabiliriz. "
          : "A menu you can update yourself and a single place for booking requests could be a good start. "
        : ""
      : "";
  const ref = example
    ? (tr ? "Portfolyodan ilgili bir örnek: " : "A related portfolio project: ") + example + ". "
    : "";
  if (!handoff && !b.done && !(b.budget && b.deadline)) {
    const missing = [
      !b.budget && (tr ? "bütçe aralığı" : "budget range"),
      !b.deadline && (tr ? "hedef tarih" : "target date"),
    ]
      .filter(Boolean)
      .join(tr ? " ve " : " and ");
    return reply(
      prefix +
        benefit +
        ref +
        (tr
          ? "Dilerseniz şu bilgileri de ekleyelim: " + missing + ". İsteğe bağlı, “atla” yazabilirsiniz."
          : "Do you have a " + missing + " in mind? This is optional. Type “skip” to continue."),
    );
  }
  b.done = true;
  return reply(
    [
      benefit.trim(),
      ref.trim(),
      summarize(b),
      caution,
      tr
        ? "Dilerseniz Ali’nin sizinle iletişime geçmesi için “Ali ile iletişime geç” düğmesine dokunup özeti onaylayabilirsiniz."
        : "Select “Contact Ali” to edit and approve this summary if you’d like Ali to get in touch.",
    ]
      .filter(Boolean)
      .join("\n\n"),
  );
}
