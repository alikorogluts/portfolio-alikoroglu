"use client";

import { FormEvent, KeyboardEvent, RefObject, useEffect, useRef } from "react";
import { ArrowUp, Check, Loader2, MessageCircle, RotateCcw, X } from "lucide-react";
import type { AssistantChatMessage } from "./assistant-chat.types";

const SUGGESTIONS=["Ali hangi projeler üzerinde çalıştı?","Hangi teknolojileri kullanıyor?","Ali ile iş birliği yapmak istiyorum."];
type Props={
  en:boolean;toggle:()=>void;
  inputRef:RefObject<HTMLTextAreaElement|null>;messages:AssistantChatMessage[];input:string;
  isLoading:boolean;errorMessage:string|null;isMobile:boolean;
  onInputChange:(value:string)=>void;
  onSubmit:(event?:FormEvent<HTMLFormElement>)=>void;onSuggestion:(question:string)=>void;
  onClose:()=>void;onReset:()=>void;onPanelKeyDown:(event:KeyboardEvent<HTMLElement>)=>void;
  leadOpen:boolean;setLeadOpen:(value:boolean)=>void;onLeadSubmit:(event:FormEvent<HTMLFormElement>)=>void;
  isSaving:boolean;leadError:string|null;sent:boolean;publicTurn:boolean;limitReached:boolean;
};
const inputClass="w-full rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-emerald-200/60";
export function AssistantChatPanel({inputRef,en,...p}:Props){
  const bottom=useRef<HTMLDivElement>(null);
  useEffect(()=>{bottom.current?.scrollIntoView({block:"nearest",behavior:"instant"});},[p.messages,p.isLoading,p.leadOpen,p.errorMessage]);
  return <section lang={en?"en":"tr"} role="dialog" aria-modal={p.isMobile} aria-labelledby="assistant-chat-title" onKeyDown={p.onPanelKeyDown}
    className={`fixed z-[80] flex flex-col overflow-hidden border border-white/10 bg-[#101214] text-white shadow-2xl shadow-black/50 ${p.isMobile?"inset-0 h-[100dvh] w-screen rounded-none border-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]":"bottom-24 right-6 h-[min(660px,calc(100dvh-8rem))] w-[min(440px,calc(100vw-3rem))] rounded-[24px]"}`}>
    <header className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-200/10 text-emerald-200"><MessageCircle size={20} aria-hidden="true"/></div>
      <div className="min-w-0 flex-1">
        <h2 id="assistant-chat-title" className="text-[15px] font-medium tracking-tight">{en?"Ali’s portfolio assistant":"Ali'nin portfolyo asistanı"}</h2>
        <p className="mt-0.5 text-xs text-white/45">{en?"Projects, experience and collaboration":"Projeler, deneyim ve iş birliği"}</p>
      </div>
      <button type="button" onClick={p.toggle} className="rounded-lg border border-white/15 p-2 text-xs text-emerald-100" aria-label={en?"Türkçe":"English"}>{en?"TR":"EN"}</button>
      <button type="button" className="rounded-xl p-2.5 text-white/55 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-emerald-200" onClick={p.onReset} disabled={p.isLoading||p.isSaving} aria-label={en?"New conversation":"Yeni sohbet"}><RotateCcw size={17}/></button>
      <button type="button" className="rounded-xl p-2.5 text-white/55 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-emerald-200" onClick={p.onClose} aria-label={en?"Close chat":"Sohbeti kapat"}><X size={20}/></button>
    </header>
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
      {!p.messages.length&&!p.leadOpen&&!p.sent?<div className="space-y-5 pt-3">
        <div><h3 className="text-xl font-medium tracking-tight">{en?"Hi, how can I help?":"Merhaba, nasıl yardımcı olabilirim?"}</h3><p className="mt-2 text-sm leading-6 text-white/55">{en?"Ask about Ali’s work, favourite tools or a project you have in mind.":"Ali'nin çalışmaları, kullandığı teknolojiler veya bir proje hakkında konuşabiliriz."}</p></div>
        <div className="grid gap-2">{(en?["What projects has Ali built?","What technologies are used in this portfolio?","I want to hire Ali"]:SUGGESTIONS).map(s=><button key={s} type="button" onClick={()=>p.onSuggestion(s)} disabled={p.isLoading} className="rounded-xl border border-white/10 bg-white/[0.035] px-3.5 py-3 text-left text-sm text-white/75 transition hover:border-emerald-200/30 hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40">{s}</button>)}</div>
      </div>:null}
      <div className="space-y-4" role="log" aria-live="polite">
        {p.messages.map(m=><article key={m.id} className={`flex ${m.role==="user"?"justify-end":"justify-start"}`}>
          <p className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${m.role==="user"?"rounded-br-md bg-emerald-100 text-[#172822]":"rounded-bl-md border border-white/[0.07] bg-white/[0.045] text-white/85"}`}>{m.content}</p>
        </article>)}
        {p.isLoading&&<div className="flex items-center gap-2 text-sm text-white/55"><Loader2 className="h-4 w-4 animate-spin text-emerald-200"/>{en?"Thinking…":"Yanıt hazırlanıyor…"}</div>}
      </div>
      {p.errorMessage&&<p role="alert" className="mt-3 rounded-xl border border-amber-200/15 bg-amber-200/[0.06] p-3 text-sm leading-5 text-amber-100">{p.errorMessage}</p>}
      {!p.leadOpen&&!p.sent&&(p.publicTurn||p.limitReached)&&<button type="button" className="mt-4 rounded-xl border border-emerald-200/20 px-3 py-2.5 text-sm text-emerald-100 hover:bg-emerald-100/10" onClick={()=>p.setLeadOpen(true)}>{en?"Contact Ali":"Ali ile iletişime geç"}</button>}
      {p.leadOpen&&!p.sent&&<form onSubmit={p.onLeadSubmit} className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
        <input name="website" hidden autoComplete="off" tabIndex={-1}/>
        <div className="flex items-center justify-between gap-2"><h3 className="text-base font-medium">{en?"Contact request":"İletişim talebi"}</h3><button type="button" onClick={()=>p.setLeadOpen(false)} aria-label={en?"Close form":"Formu kapat"} className="p-1 text-white/60"><X size={16}/></button></div>
        <label className="block space-y-1 text-xs text-white/65">{en?"Full name":"Ad soyad"}<input name="name" autoComplete="name" required minLength={2} maxLength={100} className={inputClass}/></label>
        <label className="block space-y-1 text-xs text-white/65">{en?"Email":"E-posta"}<input name="email" autoComplete="email" required type="email" maxLength={180} className={inputClass}/></label>
        <label className="block space-y-1 text-xs text-white/65">{en?"Topic (optional)":"Görüşme konusu (isteğe bağlı)"}<textarea name="note" rows={3} maxLength={1000} className={inputClass} placeholder={en?"Leave out confidential information.":"Gizli bilgi eklemeyin."}/></label>
        <label className="flex items-start gap-2 text-xs leading-5 text-white/70"><input type="checkbox" name="consent" required className="mt-1 accent-emerald-200"/>{en?"I agree to send Ali my name, email, note and conversation topic and tone labels. The full chat is never stored.":"Adım, e-postam, notum ve sohbetin konu/üslup etiketlerinin Ali'ye iletilmesini kabul ediyorum. Tam sohbet kaydedilmez."}</label>
        {p.leadError&&<p role="alert" className="text-xs text-amber-200">{p.leadError}</p>}
        <button type="submit" disabled={p.isSaving||p.isLoading} className="w-full rounded-xl bg-emerald-100 px-4 py-2.5 text-sm font-medium text-[#162820] transition hover:bg-emerald-200 disabled:opacity-40">{en?(p.isSaving?"Sending…":"End chat and send request"):p.isSaving?"Gönderiliyor…":"Sohbeti bitir ve talebi gönder"}</button>
      </form>}
      {p.sent&&<div role="status" className="mt-4 flex gap-2 rounded-xl border border-emerald-200/15 bg-emerald-200/[0.05] p-3 text-sm text-emerald-100"><Check size={18} className="shrink-0"/>{en?"Your request has been sent. Thank you!":"İletişim talebin iletildi. Teşekkür ederim!"}</div>}
      <div ref={bottom}/>
    </div>
    {!p.sent&&!p.leadOpen&&<form onSubmit={p.onSubmit} className="shrink-0 border-t border-white/10 p-3.5">
      <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-white/[0.035] p-2 focus-within:border-emerald-200/35">
        <textarea ref={inputRef} value={p.input} rows={1} maxLength={400} onChange={e=>p.onInputChange(e.target.value)}
          onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();p.onSubmit();}}}
          className="min-h-10 max-h-28 flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-6 text-white placeholder:text-white/40 focus:outline-none"
          placeholder={en?"Ask about the portfolio…":"Portfolyo hakkında sor…"} aria-label={en?"Message":"Mesaj"} disabled={p.isLoading}/>
        <button type="submit" disabled={p.isLoading||!p.input.trim()} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[#172820] transition hover:bg-emerald-200 disabled:opacity-30" aria-label={en?"Send message":"Mesajı gönder"}><ArrowUp size={19}/></button>
      </div>
      <p className="mt-2 text-center text-xs leading-5 text-white/55">{en?"AI responses can be inaccurate. Avoid sharing private details.":"Yapay zekâ destekli yanıtlar hata içerebilir. Özel bilgi paylaşma."}</p>
    </form>}
  </section>;
}
