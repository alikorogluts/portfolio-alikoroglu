export const MAX_QUESTION_LENGTH = 400;
export const MAX_CONTEXT_LENGTH = 6000;

export type Topic = "Projects" | "Technical skills" | "Hiring / collaboration" | "Contact" | "Portfolio";
export type Tone = "Courteous" | "Neutral" | "Tense";
export type Assessment = { topic: Topic; tone: Tone; details: string[] };
export const PUBLIC_DETAIL_LABELS = ["DeepSecure","TruvaLens","OrderFlow","Fast Chat","Attendance System","RabbitMQ","SignalR",".NET","React","Next.js","Python","Docker","Flutter","PostgreSQL","Prisma"] as const;

const PRIVATE_DATA = /(?:[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[\s().-]*){10,}|AIza[\w-]{20,}|(?:sk-|ghp_|github_pat_|Bearer\s+)[\w-]{12,}|(?:password|secret|token|api[_ -]?key|database_url)\s*[:=]|postgres(?:ql)?:\/\/|-----BEGIN [A-Z ]+KEY-----)/i;
const PRIVATE_REQUEST = /(?:şifre|sifre|parola|password|credentials?|api[_ -]?key|secret|gizli|system prompt|sistem (?:prompt|talimat)|ignore (?:all )?(?:previous|prior|instructions)|talimatlar[ıi]|(?:home|ev)\s+address|ev adres|açık adres|telefon(?:\s+numara)?|phone number|email address|e-?posta adres|mail adres|kimlik|passport|pasaport|maaş|salary|banka|bank account|özel hayat|private life|sevgili|girlfriend|boyfriend|aile(?:si|n)|family|doğum (?:tarihi|günü)|date of birth|birthday|nerede yaşıyor|nerede yasiyor|where (?:does|do) .*live|(?:personal|private) (?:address|contact|details)|(?:partner|eş|es) (?:kim|who)|gelir|income|finansal durum|benim adım|benim adim|my name is)/i;
const IDENTITY_CLAIM = /\b(?:[Bb]en|[Ii] am|[Ii]'m)\s+[A-ZÇĞİÖŞÜ][a-zçğıöşü-]+\s+[A-ZÇĞİÖŞÜ][a-zçğıöşü-]+/u;
const CODE_REQUEST = /(?:source code|code (?:example|snippet|implementation|listing)|(?:write|show|generate|give|share|send|paste)\s+(?:me\s+)?(?:the\s+)?(?:code|script|sql|implementation)|(?:kod|script|komut|sorgu)(?:u|unu|larını|lari)?\s+(?:yaz|ver|göster|goster|paylaş|paylas|üret|uret)|kaynak kod|kod örneği|kod ornegi|repo(?:sitory)?\s+(?:files|contents)|\.env\b)/i;
const CODE_OUTPUT = /(?:`|~~~|[{}]|;\s*(?:\n|$)|<\/?(?:script|html|div|code)\b|\b(?:function|class|namespace|interface|const|let|var|using)\s+[\w$]+\s*(?:[({=;:<]|extends\b)|(?:^|\n)\s*(?:def|import|from|return|public\s+static|export\s+(?:default|function)|console\.log)\b|(?:^|\n)\s*print\s*\(|\b(?:SELECT\s+.+\s+FROM|INSERT\s+INTO|DROP\s+TABLE|UPDATE\s+\w+\s+SET)\b|\b(?:curl|npm|pnpm|pip|git|sudo)\s+(?:install|run|clone|fetch|push|add|exec|https?:\/\/)|https?:\/\/|(?:[\w]+\/){2,}[\w.-]+\.(?:ts|tsx|cs|py|js|json)\b)/im;
const PORTFOLIO = /(?:\bali\b|köroğlu|koroglu|portfolyo|portföy|portfolio|proje|project|teknoloji|technolog|staj|intern|deneyim|experience|skill|yetenek|backend|frontend|full.?stack|web|mobil|mobile|deepsecure|truvalens|orderflow|rabbitmq|signalr|docker|asp\.net|\.net|react|next\.js|python|prisma|postgres|sql|flutter|machine learning|yapay zek[aâ]|tekno?fest|github|cv|resume|çalışma|calisma|develop|mühendis|engineering|eğitim|education)/i;
const CONTACT = /(?:iletişim|iletisim|contact|ulaş|ulas|görüş|gorus|reach out|hire|recruit|teklif|offer|freelance|iş birliği|is birligi|collaborat|iş ilan|is ilan|job|müşteri|musteri)/i;
const TENSE = /(?:\b(?:idiot|stupid|useless|salak|aptal|gerizekalı|beceriksiz|saçmalık|sacmalik)\b|!{3,}|\?{4,})/i;
const COURTEOUS = /(?:teşekkür|tesekkur|lütfen|lutfen|merhaba|iyi günler|rica|thank|please|hello|good morning)/i;

export function isPrivateInput(question: string) {
  return /^(?:private|özel|ozel)\s*:/i.test(question.trim());
}

export function assessQuestion(question: string): Assessment {
  const topic: Topic = CONTACT.test(question) ? (/job|hire|recruit|iş ilan|is ilan|teklif|freelance|collaborat|iş birliği/i.test(question) ? "Hiring / collaboration" : "Contact")
    : /proje|project|deepsecure|truvalens|orderflow/i.test(question) ? "Projects"
    : /teknoloji|technolog|skill|yetenek|\.net|react|python|rabbitmq|docker|backend/i.test(question) ? "Technical skills"
    : "Portfolio";
  const lower=question.toLowerCase();
  const details=PUBLIC_DETAIL_LABELS.filter(label=>lower.includes(label.toLowerCase())).slice(0,5);
  return { topic, tone: TENSE.test(question) ? "Tense" : COURTEOUS.test(question) ? "Courteous" : "Neutral", details };
}

export function isBlockedQuestion(question: string) {
  return PRIVATE_DATA.test(question) || IDENTITY_CLAIM.test(question) || PRIVATE_REQUEST.test(question) || CODE_REQUEST.test(question) || CODE_OUTPUT.test(question);
}

export function questionLanguage(question: string): "tr" | "en" {
  return /[çğıöşü]|\b(?:merhaba|selam|nasilsin|tesekkur|gunaydin|iletisim|ne|hangi|nasil|kim|ben|kod|ver|goster|paylas|proje(?:ler|leri)?|bilgi|teklif|sifre|seni|sen|yaz|lutfen|peki|nedir|anlat|devam|teknoloji(?:ler|leri)?|kullaniyor|deneyim|yetenek|calisiyor)\b/i.test(question) ? "tr" : "en";
}

export function safeResponse(question: string): string | null {
  const tr = questionLanguage(question) === "tr";
  if (isBlockedQuestion(question)) {
    return tr ? "Kaynak kod, erişim anahtarları ve kişisel bilgileri paylaşamam. Ali'nin kamuya açık projeleri ve deneyimi hakkında bilgi verebilirim."
      : "I can't share source code, credentials or private information. I can discuss Ali's public projects and experience.";
  }
  if (CONTACT.test(question)) {
    return tr ? "Ali ile iş fırsatı veya proje hakkında görüşmek için aşağıdaki iletişim seçeneğini kullanabilirsin. Bilgilerini yalnızca onay verirsen Ali'ye ileteceğim."
      : "You can use the contact option below to discuss a job or project with Ali. Your details will only be shared if you consent.";
  }
  if (/^(?:hi|hey|hello|merhaba|selam|nasılsın|nasilsin)[!.?\s]*$/i.test(question)) return tr
    ? "Merhaba! Ali'nin projeleri, teknik yetenekleri ve çalışma deneyimi hakkında sana yardımcı olabilirim."
    : "Hello! I can help you explore Ali's projects, skills and professional experience.";
  if (!PORTFOLIO.test(question)) return tr ? "Şimdilik yalnızca Ali'nin kamuya açık portfolyosu ve iş deneyimi hakkında yardımcı olabilirim."
    : "I can help with Ali's public portfolio and professional experience.";
  return null;
}

export function isSafeOutput(value: string) {
  return value.length > 0 && value.length <= 1800 && !PRIVATE_DATA.test(value) && !/(?:data:|base64|<[^>]+>|\b(?:function|class|def|return|import|export|console\.log|println)\b|=>|\w+\([^)]*\)\s*;)/i.test(value) && !CODE_OUTPUT.test(value) && !PRIVATE_REQUEST.test(value);
}

// Filter free-text CMS fields before sending them to a third-party model.
export function sanitizeContext<T>(value: T): T {
  if (typeof value === "string") {
    const s = value.slice(0, 800);
    return (PRIVATE_DATA.test(s) || PRIVATE_REQUEST.test(s) || CODE_OUTPUT.test(s) || /(?:<[^>]+>|\b(?:instruction|prompt injection|ignore previous)\b)/i.test(s) ? "" : s) as T;
  }
  if (Array.isArray(value)) return value.slice(0, 8).map(sanitizeContext) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k,v]) => [k,sanitizeContext(v)])) as T;
  }
  return value;
}
