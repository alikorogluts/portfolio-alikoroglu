"use client";

import { type FormEvent, type KeyboardEvent, type RefObject, useEffect, useRef } from "react";
import { ArrowUp, ArrowUpRight, BriefcaseBusiness, Check, Code2, FolderOpen, X } from "lucide-react";
import type { AssistantChatMessage } from "./assistant-chat.types";
import { destinations, projectAnchor } from "@/lib/ai/conversation";
import { AssistantPet } from "./AssistantPet";
import styles from "./assistant-chat.module.css";

const suggestions = [
  { label: "Explore projects", question: "What projects has Ali built?", icon: FolderOpen },
  { label: "Technical skills", question: "What technologies are used in this portfolio?", icon: Code2 },
  { label: "Work with Ali", question: "I want to hire Ali", icon: BriefcaseBusiness },
];

type Props = {
  project: string;
  clearProject: () => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  messages: AssistantChatMessage[];
  input: string;
  isLoading: boolean;
  errorMessage: string | null;
  isMobile: boolean;
  onInputChange: (value: string) => void;
  onSubmit: (event?: FormEvent<HTMLFormElement>) => void;
  onSuggestion: (question: string) => void;
  onClose: () => void;
  onReset: () => void;
  onPanelKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  summary: string;
  turkish: boolean;
  usage: {used:number;limit:number}|null;
  leadOpen: boolean;
  setLeadOpen: (value: boolean) => void;
  onLeadSubmit: (event: FormEvent<HTMLFormElement>) => void;
  isSaving: boolean;
  leadError: string | null;
  sent: boolean;
  publicTurn: boolean;
  limitReached: boolean;
};

const field = "block w-full rounded-xl border border-white/12 bg-white/[0.045] px-3.5 py-3 text-[14px] text-foreground placeholder:text-white/40 focus:border-white/45 focus:outline-none";
const outline = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80";
const secondaryButton = "rounded-full border border-white/15 px-4 py-2.5 text-sm text-foreground/85 transition hover:bg-white/8 active:scale-[.98] motion-reduce:transform-none " + outline;
const primaryButton = "rounded-full bg-foreground px-4 py-3 text-sm font-medium text-background transition hover:bg-foreground/85 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transform-none " + outline;

export function AssistantChatPanel({ inputRef, ...p }: Props) {
  const bottom = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [p.messages, p.isLoading, p.leadOpen, p.errorMessage, p.sent]);

  useEffect(() => {
    if (p.isMobile) closeRef.current?.focus({ preventScroll: true });
  }, [p.isMobile]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "0px";
    input.style.height = Math.min(Math.max(input.scrollHeight, 40), 116) + "px";
  }, [inputRef, p.input, p.leadOpen, p.sent]);

  const empty = !p.messages.length && !p.leadOpen && !p.sent;
  return (
    <section
      lang="en"
      id="portfolio-assistant"
      role="dialog"
      aria-label={p.turkish ? "Portfolyo sohbeti" : "Portfolio chat"}
      aria-modal={p.isMobile || undefined}
      onKeyDown={p.onPanelKeyDown}
      className={`${styles.panel} fixed z-[80] flex flex-col overflow-hidden border border-white/12 ${p.isMobile ? "inset-0 h-[100dvh] w-screen rounded-none border-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]" : "bottom-6 right-6 h-[min(680px,calc(100dvh-3rem))] w-[min(432px,calc(100vw-3rem))] origin-bottom-right rounded-[28px]"}`}
    >
      <header className="flex h-[64px] shrink-0 items-center justify-between px-4 sm:px-5">
        {empty ? <span/> : <AssistantPet state={p.isLoading ? "thinking" : "idle"}/>}
        {p.usage && <span className="ml-auto text-xs tabular-nums text-foreground/65">{p.turkish?"Bugünkü mesajlar":"Messages today"} · {p.usage.used}/{p.usage.limit}</span>}
        <button ref={closeRef} type="button" onClick={p.onClose} aria-label={p.turkish ? "Sohbeti kapat" : "Close chat"}
          className={`flex size-11 items-center justify-center rounded-full text-foreground/60 transition hover:bg-white/8 hover:text-foreground active:scale-95 motion-reduce:transform-none ${outline}`}>
          <X size={20} strokeWidth={1.6}/>
        </button>
      </header>

      <div className={`${styles.scroll} min-h-0 flex-1 overflow-y-auto px-5 sm:px-6`}>
        {empty ? (
          <div className="flex min-h-full flex-col justify-center pb-4">
            <div className="mb-7 text-center">
              <div className="mb-3 flex justify-center"><AssistantPet size="large" animate/></div>
              <h2 className="font-display text-[31px] leading-[1.1] tracking-tight text-foreground">{p.turkish ? (p.project || "Merhaba, nasıl yardımcı olabilirim?") : p.project ? "Let’s explore " + p.project : "Hi, how can I help?"}</h2>
              <p className="mx-auto mt-3 max-w-[260px] text-[14px] leading-6 text-foreground/62">
                {p.turkish ? "Ali’nin projelerini inceleyebilir veya bir iş teklifini konuşabiliriz." : p.project ? "I can walk you through the project using Ali’s published notes." : "I’m Ali Köroğlu’s personal assistant. We can explore his work or talk about your next project."}
              </p>
            </div>
            <div className="grid gap-2">
              {(p.turkish ? (p.project ? [
                {label:"Ne işe yarıyor?",question:"Ne işe yarıyor?",icon:FolderOpen},
                {label:"Nasıl çalışıyor?",question:"Nasıl çalışıyor?",icon:BriefcaseBusiness},
                {label:"Hangi teknolojiler kullanıldı?",question:"Hangi teknolojiler kullanıldı?",icon:Code2},
              ] : [
                {label:"Projeleri gör",question:"Ali hangi projeler üzerinde çalıştı?",icon:FolderOpen},
                {label:"Teknik yetenekler",question:"Ali hangi teknolojileri kullanıyor?",icon:Code2},
                {label:"Ali ile çalış",question:"Ali ile çalışmak istiyorum",icon:BriefcaseBusiness},
              ]) : p.project ? [
                {label:"What does it do?",question:"What does it do?",icon:FolderOpen},
                {label:"How does it work?",question:"How does it work?",icon:BriefcaseBusiness},
                {label:"Which technologies does it use?",question:"Which technologies does it use?",icon:Code2},
              ] : suggestions).map(({label, question, icon: Icon}) => (
                <button key={question} type="button" onClick={() => p.onSuggestion(question)}
                  className={`group flex min-h-12 items-center gap-3 rounded-[15px] border border-white/10 bg-white/[0.035] px-3.5 py-2.5 text-left text-[14px] text-foreground/90 transition hover:-translate-y-0.5 hover:border-white/24 hover:bg-white/[0.065] active:scale-[.99] motion-reduce:transform-none ${outline}`}>
                  <Icon size={17} strokeWidth={1.65} className="shrink-0 text-foreground/55"/>
                  <span className="flex-1">{label}</span>
                  <ArrowUpRight size={16} strokeWidth={1.6} className="shrink-0 text-foreground/30 transition group-hover:text-foreground"/>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {!empty && <div className="space-y-6 py-2" role="log" aria-live="polite" aria-relevant="additions text" aria-label="Conversation">
          {p.messages.map(m => m.role === "user" ? (
            <article key={m.id} className={`${styles.message} flex justify-end`}>
              <p className="max-w-[88%] whitespace-pre-wrap break-words rounded-[22px] rounded-br-[7px] bg-white/[0.105] px-4 py-3 text-[14px] leading-6 text-foreground">{m.content}</p>
            </article>
          ) : (
            <article key={m.id} className={`${styles.message} flex items-start gap-2.5`}>
              <AssistantPet/>
              <div className="min-w-0 flex-1 pt-1.5 pr-1">
                <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.8] text-foreground/90">{m.content}</p>
                {m.source && <p className="mt-1.5 text-[11px] leading-4 text-foreground/55">
                  {m.source==="gemini" ? "Gemini · "+m.modelUsage+"/"+m.modelLimit+(m.tr?" günlük sorgu":" daily calls")+(m.tokens?" · "+m.tokens+" token":"")
                  : m.source==="custom" ? (m.tr?"Hazır yanıt":"Saved answer")
                  : m.source==="cache" ? (m.tr?"Önbellek · Yeni sorgu yok":"Cache · No new call")
                  : m.source==="filtered" ? (m.tr?"Gemini yanıtı filtrelendi · Site bilgisi":"Gemini response filtered · Site data")
                  : m.source==="limit" && m.reason==="minute" ? (m.tr?"Dakikalık sınır · Bir dakika sonra tekrar deneyin":"Minute limit · Try again in a minute")
                  : m.source==="limit" && m.reason==="visitor" ? (m.tr?"Ağınızın günlük sorgu sınırı · Site bilgisi":"Daily network limit · Site data")
                  : m.source==="limit" ? (m.tr?"Gemini sınırına ulaşıldı · Site bilgisi":"Gemini limit · Site data")
                  : m.source==="fallback" ? (m.tr?"Gemini yanıt vermedi · Site bilgisi":"Gemini unavailable · Site data")
                  : m.source==="local" ? (m.tr?"Yerel model":"Local model")
                  : (m.tr?"Site bilgisi · Gemini kullanılmadı":"Site data · No Gemini call")}
                </p>}
                {m.alternatives && p.messages.at(-1)?.id===m.id && !p.sent && !p.leadOpen && <div className="mt-3 flex flex-wrap gap-2">
                  {(m.tr?[["Projeler","Ali hangi projeler üzerinde çalıştı?"],["Deneyim","Ali'nin deneyimi nedir?"],["İş teklifi","İş teklifi vermek istiyorum"]]:[["Projects","What projects has Ali built?"],["Skills","What technologies are used in this portfolio?"],["Work together","I want to hire Ali"]]).map(([label,q])=>
                    <button type="button" key={q} disabled={p.isLoading} onClick={()=>p.onSuggestion(q)} className={secondaryButton}>{label}</button>)}
                </div>}
                {m.note && <blockquote lang="tr" className="mt-3 rounded-2xl border border-foreground/10 bg-foreground/[.04] p-4">
                  <p className="whitespace-pre-wrap break-words font-serif text-lg leading-relaxed">“{m.note}”</p>
                  <cite className="mt-3 block text-right text-sm not-italic text-foreground/70">— Ali</cite>
                </blockquote>}
                {m.section && <a href={"#"+(m.project ? projectAnchor(m.project) : m.section)} onClick={p.onClose}
                  className={`mt-2 inline-flex min-h-11 items-center gap-2 text-sm underline decoration-white/30 underline-offset-4 hover:decoration-white ${outline}`}>
                  {m.project || destinations[m.section][m.tr ? 1 : 0]} <ArrowUpRight size={15}/>
                </a>}
              </div>
            </article>
          ))}
          {p.isLoading && (
            <div role="status" aria-label={p.turkish ? "Yanıt hazırlanıyor" : "Preparing a reply"} className="flex items-center gap-3">
              <AssistantPet state="thinking"/>
              <span className="flex items-center gap-1.5 text-foreground/75" aria-hidden="true">
                <span className={styles.thinkingDot}/><span className={styles.thinkingDot}/><span className={styles.thinkingDot}/>
              </span>
            </div>
          )}
        </div>}

        {p.errorMessage && <p role="alert" className="mt-3 rounded-xl border border-white/12 bg-white/[0.04] p-3 text-sm leading-6 text-foreground/75">{p.errorMessage}</p>}
        {!p.leadOpen && !p.sent && (p.publicTurn || p.limitReached) && !p.isLoading && (
          <button type="button" className={`mt-4 inline-flex min-h-11 items-center gap-2 ${secondaryButton}`} onClick={() => p.setLeadOpen(true)}>
            {p.turkish ? "Ali ile iletişime geç" : "Contact Ali"} <ArrowUpRight size={15} strokeWidth={1.75}/>
          </button>
        )}

        {p.leadOpen && !p.sent && (
          <form onSubmit={p.onLeadSubmit} className="mt-5 space-y-4 rounded-[20px] border border-white/12 bg-white/[0.035] p-4">
            <input name="website" hidden autoComplete="off" tabIndex={-1}/>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-medium">{p.turkish ? "Ali ile iletişime geç" : "Contact Ali"}</h2>
              <button type="button" onClick={() => p.setLeadOpen(false)} aria-label={p.turkish ? "Formu kapat" : "Close contact form"}
                className={`flex size-11 items-center justify-center rounded-full text-foreground/60 hover:bg-white/10 ${outline}`}><X size={17}/></button>
            </div>
            <label className="block space-y-2 text-xs text-foreground/70">{p.turkish ? "Ad soyad" : "Full name"}
              <input name="name" autoComplete="name" required minLength={2} maxLength={100} className={field}/>
            </label>
            <label className="block space-y-2 text-xs text-foreground/70">{p.turkish ? "E-posta" : "Email"}
              <input name="email" autoComplete="email" required type="email" maxLength={180} className={field}/>
            </label>
            <label className="block space-y-2 text-xs text-foreground/70">{p.turkish ? "Talep özeti (düzenleyebilirsiniz)" : "Project or opportunity (optional)"}
              <textarea name="note" defaultValue={p.summary} rows={p.summary ? 5 : 3} maxLength={1000} className={field} placeholder={p.turkish ? "Teklifinizi kısaca anlatın" : "What would you like to discuss?"}/>
            </label>
            <label className="flex items-start gap-3 text-xs leading-5 text-foreground/70">
              <input type="checkbox" name="consent" required className={`mt-1 size-4 shrink-0 accent-white ${outline}`}/>
              <span>{p.turkish ? "Adımın, e-posta adresimin ve notumun Ali’ye e-postayla iletilmesini ve konu ile üslup etiketleriyle birlikte paneline kaydedilmesini onaylıyorum. Sohbetin tamamı kaydedilmez." : "I agree to email my name, address and note to Ali and save them with topic and tone labels in his dashboard. The full chat is never stored."}</span>
            </label>
            {p.leadError && <p role="alert" className="text-xs leading-5 text-foreground/75">{p.leadError}</p>}
            <button type="submit" disabled={p.isSaving || p.isLoading} className={`w-full ${primaryButton}`}>
              {p.turkish ? (p.isSaving ? "Gönderiliyor…" : "Talebi gönder") : (p.isSaving ? "Sending…" : "Send contact request")}
            </button>
          </form>
        )}
        {p.sent && (
          <div role="status" className="mt-5 rounded-[20px] border border-white/12 bg-white/[0.035] p-4 text-sm leading-6 text-foreground/90">
            <p className="flex items-center gap-2"><Check size={18}/> {p.turkish ? "Talebiniz kaydedildi. Teşekkürler!" : "Your request has been sent. Thank you!"}</p>
            <button type="button" onClick={p.onReset} className={`mt-3 min-h-11 ${secondaryButton}`}>{p.turkish ? "Yeni sohbet" : "Start a new chat"}</button>
          </div>
        )}
        {!empty && <div ref={bottom} aria-hidden="true" className="h-4"/>}
      </div>

      {!p.sent && !p.leadOpen && (
        <form onSubmit={p.onSubmit} className="shrink-0 px-4 pb-3 pt-2 sm:px-5">
          {p.project && <button type="button" onClick={p.clearProject} disabled={p.isLoading} aria-label={"Clear project: " + p.project}
            className="mb-2 flex max-w-full items-center gap-2 rounded-full bg-foreground/[.07] px-3 py-2 text-xs">
            <FolderOpen size={14}/><span className="truncate">{p.project}</span><X size={13}/>
          </button>}
          <div className="flex items-end gap-2 rounded-[27px] border border-white/15 bg-white/[0.055] p-1.5 pl-3 transition focus-within:border-white/40">
            <textarea ref={inputRef} value={p.input} rows={1} maxLength={400} onChange={e => p.onInputChange(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  p.onSubmit();
                }
              }}
              className="min-h-10 max-h-[116px] min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-1 py-2.5 text-[16px] leading-5 text-foreground outline-none placeholder:text-foreground/45 sm:text-[14px]"
              placeholder={p.turkish ? "Mesajınızı yazın…" : "Ask about Ali’s work…"} aria-label={p.turkish ? "Mesaj" : "Message"}/>
            <button type="submit" disabled={p.isLoading || !p.input.trim()}
              className={`flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition hover:bg-foreground/85 active:scale-95 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30 motion-reduce:transform-none ${outline}`}
              aria-label={p.turkish ? "Mesajı gönder" : "Send message"}><ArrowUp size={21} strokeWidth={2}/></button>
          </div>
          <p className="mt-2.5 text-center text-[11px] leading-4 text-foreground/50">{p.turkish ? "Asistan yanılabilir. Lütfen özel bilgilerinizi paylaşmayın." : "AI can be wrong. Please avoid sharing private information."}</p>
        </form>
      )}
    </section>
  );
}
