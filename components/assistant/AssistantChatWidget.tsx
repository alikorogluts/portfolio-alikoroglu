"use client";

import { type FormEvent, type KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { destinations, questionLanguage, type Destination } from "@/lib/ai/conversation";
import { useProjectFocus } from "./useProjectFocus";
import { X } from "lucide-react";
import { AssistantChatPanel } from "./AssistantChatPanel";
import { AssistantPet } from "./AssistantPet";
import type { AssistantChatMessage } from "./assistant-chat.types";

const OFFLINE = "Assistant unavailable. Please try again later.";
const isPrivate = (value: string) => /^(?:private|özel|ozel)\s*:/i.test(value.trim());

// getRandomValues also works when testing from a local network address over HTTP.
function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
}
function createMessage(role: AssistantChatMessage["role"], content: string, privateTurn = false): AssistantChatMessage {
  return { id: randomId(), role, content, private: privateTurn };
}

export function AssistantChatWidget({bubble=true,introTr,introEn}:{bubble?:boolean;introTr?:string;introEn?:string}) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const session = useRef("");
  const previousPrivateIndex = useRef<number | null>(null);
  const evidence = useRef<string[]>([]);
  const inFlight = useRef(false);
  const conversationLanguage = useRef<"tr" | "en" | undefined>(undefined);
  const asked = useRef<"en" | "tr" | null>(null);
  const known = useRef(false);
  const privateEpoch = useRef(0);
  const [isOpen, setIsOpen] = useState(false);
  const [project, setProject] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const hint = useProjectFocus(!isOpen && !dismissed);
  const [isMobile, setIsMobile] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const greeting = useRef<string | null>(null);
  const brief = useRef<unknown>(null);
  const [summary, setSummary] = useState("");
  const [turkish, setTurkish] = useState(true);
  const [usage,setUsage]=useState<{used:number;limit:number}|null>(null);
  const [welcome,setWelcome]=useState(false);
  useEffect(()=>{
    const tr=navigator.language.toLowerCase().startsWith("tr");
    setTurkish(tr);
    conversationLanguage.current=tr?"tr":"en";
    if(!bubble)return;
    try { if(sessionStorage.getItem("assistant-greeted"))return; } catch {}
    const timer=window.setTimeout(()=>{
      setWelcome(true);
      try { sessionStorage.setItem("assistant-greeted","1"); } catch {}
    },900);
    return ()=>window.clearTimeout(timer);
  },[bubble]);
  const [leadOpen, setLeadOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [publicTurn, setPublicTurn] = useState(false);
  const [remaining, setRemaining] = useState(false);

  const openProject = useCallback((name: string) => {
    if (inFlight.current || isSaving || leadOpen || sent) {
      setIsOpen(true);
      return;
    }
    setDismissed(true);
    setProject(name);
    setIsOpen(true);
  }, [isSaving, leadOpen, sent]);

  useEffect(() => {
    const ask = (event: Event) => {
      if (event instanceof CustomEvent && typeof event.detail === "string") openProject(event.detail);
    };
    window.addEventListener("portfolio:ask", ask);
    return () => window.removeEventListener("portfolio:ask", ask);
  }, [openProject]);

  useEffect(() => {
    const query = window.matchMedia("(max-width:640px)");
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!isOpen) return;
    const before = document.body.style.overflow;
    if (isMobile) document.body.style.overflow = "hidden";
    else inputRef.current?.focus({ preventScroll: true });
    return () => { document.body.style.overflow = before; };
  }, [isOpen, isMobile]);

  const close = useCallback(() => {
    privateEpoch.current += 1;
    greeting.current = null;
    asked.current = null;
    known.current = false;
    setMessages(current => current.filter(message => !message.private));
    setInput(current => isPrivate(current) ? "" : current);
    setIsOpen(false);
    requestAnimationFrame(() => launcherRef.current?.focus({ preventScroll: true }));
  }, []);
  const getSession = () => session.current || (session.current = randomId());
  const reset = () => {
    if (inFlight.current || isSaving) return;
    greeting.current = null;
    asked.current = null;
    known.current = false;
    setProject("");
    session.current = "";
    brief.current = null;
    setSummary("");
    conversationLanguage.current = undefined;
    setTurkish(navigator.language.toLowerCase().startsWith("tr"));
    evidence.current = [];
    previousPrivateIndex.current = null;
    setMessages([]);
    setInput("");
    setErrorMessage(null);
    setLeadError(null);
    setLeadOpen(false);
    setSent(false);
    setPublicTurn(false);
    setRemaining(false);
    if (!isMobile) requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  };
  const submitQuestion = async (question: string) => {
    const value = question.trim(), privateTurn = isPrivate(value);
    if (!value || value.length > 400 || inFlight.current || sent || leadOpen) return;
    const epoch = privateEpoch.current;
    inFlight.current = true;
    setIsLoading(true);
    setErrorMessage(null);
    setInput("");
    const user = createMessage("user", privateTurn ? "Private message" : value, privateTurn);
    setMessages(current => [...current, user]);
    const language = privateTurn ? conversationLanguage.current ?? "tr" : questionLanguage(value, conversationLanguage.current);
    conversationLanguage.current = language;
    const tr = language === "tr";
    setTurkish(tr);
    const offline = tr ? "Asistana ulaşılamıyor. Lütfen daha sonra tekrar deneyin." : OFFLINE;
    try {
      const response = await fetch("/api/assistant", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: value, greeting: privateTurn ? undefined : greeting.current, brief: privateTurn ? undefined : brief.current, project: privateTurn ? undefined : project, known: known.current, asked: !!asked.current, language, history: privateTurn ? [] : evidence.current.slice(-4), sessionId: getSession(), previousPrivateIndex: previousPrivateIndex.current }),
      });
      const data = await response.json().catch(() => null);
      if ((privateTurn || data?.private === true) && epoch !== privateEpoch.current) {
        setMessages(current => current.filter(m => m.id !== user.id));
        return;
      }
      if (!response.ok || typeof data?.answer !== "string") {
        if (response.status === 429) setRemaining(true);
        setErrorMessage(tr ? (response.status === 429 ? "Kullanım sınırına ulaşıldı. İletişim formunu kullanabilirsiniz."
          : response.status === 400 ? "Bu isteği yanıtlayamıyorum." : offline) : response.status === 429 ? "Usage limit reached. Try again later or use the contact form."
          : response.status === 400 ? "I can’t answer that request." : OFFLINE);
        return;
      }
      setRemaining(false);
      if(Number.isInteger(data.usage?.used) && Number.isInteger(data.usage?.limit))setUsage(data.usage);
      if (data.note || data.greeting) {
        conversationLanguage.current = "tr";
        setTurkish(true);
      }
      greeting.current = data.greeting ?? null;
      asked.current = data.asksName ? language : null;
      if(data.introduced || data.private) known.current = true;
      if (data.private === true) {
        setMessages(current => current.map(m => m.id === user.id ? {...m,private:true} : m));
        if(typeof data.privateReplyIndex === "number") previousPrivateIndex.current = data.privateReplyIndex;
      } else if (!privateTurn && typeof data.evidence === "string") {
        if ("brief" in data) {
          setProject("");
          brief.current = data.brief;
          setSummary(data.summary ?? "");

        }
        evidence.current = [...evidence.current, data.evidence].slice(-20);
        setPublicTurn(true);
      }
      const answer = createMessage("assistant", data.answer, privateTurn || data.private === true);
      answer.tr = tr;
      if (!answer.private) {
        answer.source=data.source;
        answer.reason=data.reason;
        answer.alternatives=data.alternatives;
        answer.tokens=data.tokens;
        answer.modelUsage=data.modelUsage;
        answer.modelLimit=data.modelLimit;
      }
      if (data.private && typeof data.note === "string") answer.note = data.note;
      if (typeof data.project === "string") {
        answer.project = data.project;
        setProject(data.project);
      } else if (data.section) setProject("");
      if (typeof data.section === "string" && Object.hasOwn(destinations,data.section)) {
        answer.section = data.section as Destination;
        answer.tr = language === "tr";
      }
      setMessages(current => [...current, answer]);
    } catch { if (!privateTurn || epoch === privateEpoch.current) setErrorMessage(offline); }
    finally {
      inFlight.current = false;
      setIsLoading(false);
      // Do not open the mobile keyboard after tapping a suggestion.
      if (!isMobile) requestAnimationFrame(() => {
        if (document.activeElement === document.body) inputRef.current?.focus({ preventScroll: true });
      });
    }
  };
  const submitLead = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving || sent || inFlight.current) return;
    const fields = new FormData(event.currentTarget);
    setIsSaving(true);
    setLeadError(null);
    try {
      const response = await fetch("/api/assistant/lead", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: getSession(), website: fields.get("website"), name: fields.get("name"), email: fields.get("email"), note: fields.get("note"), consent: fields.get("consent") === "on", evidence: evidence.current }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.success !== true) {
        setLeadError(turkish ? "Gönderilemedi. Bilgilerinizi kontrol edip tekrar deneyin." : "Could not send. Check your details or try again later.");
        return;
      }
      brief.current = null;
      setSummary("");
      setSent(true);
      setLeadOpen(false);
      evidence.current = [];
    } catch { setLeadError(turkish ? "Bağlantı kurulamadı. Lütfen tekrar deneyin." : "Connection failed. Please try again."); }
    finally { setIsSaving(false); }
  };
  const onPanelKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") { event.preventDefault(); close(); }
    if (event.key !== "Tab" || !isMobile) return;
    const nodes = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]):not([hidden]), textarea:not([disabled]), a[href]',
    )).filter(node => node.getClientRects().length > 0);
    const first = nodes[0], last = nodes.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };

  return <>
    {isOpen && <AssistantChatPanel
      project={project} clearProject={() => setProject("")}
      inputRef={inputRef} messages={messages} input={input} isLoading={isLoading}
      errorMessage={errorMessage} isMobile={isMobile}
      onInputChange={setInput}
      onSubmit={event => { event?.preventDefault(); void submitQuestion(input); }}
      onSuggestion={question => { void submitQuestion(question); }} onClose={close} onReset={reset}
      onPanelKeyDown={onPanelKeyDown} leadOpen={leadOpen} setLeadOpen={setLeadOpen}
      onLeadSubmit={submitLead} isSaving={isSaving} leadError={leadError} sent={sent}
      usage={usage} summary={summary} turkish={turkish} publicTurn={publicTurn} limitReached={remaining}
    />}
    {welcome && !hint && !dismissed && !isOpen && <div className="fixed bottom-24 right-5 z-[79] flex w-[min(310px,calc(100vw-2.5rem))] items-start rounded-2xl border border-foreground/15 bg-card p-2 text-foreground shadow-xl sm:right-6">
      <button type="button" className="flex-1 p-2 text-left text-sm leading-5" onClick={()=>openProject("")}>
        <strong className="mb-1 block font-medium">{turkish?"Merhaba, ben Ali’nin asistanıyım.":"Hi, I’m Ali’s assistant."}</strong>
        <span className="text-foreground/70">{turkish?introTr||"Projeleri incelemek veya bir iş teklifini konuşmak ister misiniz?":introEn||"Would you like to explore projects or discuss an opportunity?"}</span>
      </button>
      <button type="button" aria-label={turkish?"Karşılamayı kapat":"Dismiss greeting"} className="p-2" onClick={()=>setWelcome(false)}><X size={16}/></button>
    </div>}
    {hint && <div className="fixed bottom-24 right-5 z-[79] flex max-w-[calc(100vw-2.5rem)] items-center rounded-2xl border border-foreground/15 bg-card px-2 text-foreground shadow-xl sm:right-6">
      <button type="button" className="min-w-0 truncate px-2 py-3 text-sm" onClick={() => openProject(hint)}>
        {turkish ? hint+" hakkında konuşalım mı?" : "Curious about "+hint+"?"}
      </button>
      <button type="button" aria-label="Dismiss project suggestion" className="shrink-0 rounded-full p-3 hover:bg-foreground/10" onClick={() => setDismissed(true)}><X size={15}/></button>
    </div>}
    {!isOpen && <button type="button" ref={launcherRef}
      className="group fixed bottom-5 right-5 z-[79] flex h-[56px] items-center gap-2 rounded-full border border-white/15 bg-card pl-2 pr-4 text-foreground shadow-[0_8px_30px_-6px_rgba(0,0,0,.65)] transition hover:-translate-y-0.5 hover:border-white/35 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/80 motion-reduce:transform-none sm:bottom-6 sm:right-6"
      onClick={() => openProject(hint || project)} aria-label="Open chat" aria-haspopup="dialog" aria-expanded={isOpen}>
      <AssistantPet/>
      <span className="text-[14px] font-medium tracking-tight">{turkish?"Sohbet":"Chat"}</span>
    </button>}
  </>;
}
