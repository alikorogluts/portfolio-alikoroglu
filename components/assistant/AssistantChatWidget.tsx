"use client";

import { FormEvent, KeyboardEvent, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MessageCircle } from "lucide-react";
import { AssistantChatPanel } from "./AssistantChatPanel";
import type { AssistantChatMessage } from "./assistant-chat.types";

const subscribe=(change:()=>void)=>{window.addEventListener("languagechange",change);return ()=>window.removeEventListener("languagechange",change);};
const offlineTR = "Asistan şu anda kullanılamıyor. Lütfen tekrar dene.";
const isPrivate = (value:string) => /^(?:private|özel|ozel)\s*:/i.test(value.trim());

function createMessage(role:AssistantChatMessage["role"],content:string):AssistantChatMessage {
  return {id:crypto.randomUUID(),role,content};
}
export function AssistantChatWidget() {
  const autoEn=useSyncExternalStore(subscribe,()=>!navigator.language.toLowerCase().startsWith("tr"),()=>false);
  const [override,setOverride]=useState<boolean|null>(null);
  const en=override??autoEn;
  const OFFLINE=en?"Assistant unavailable. Please try again later.":offlineTR;
  const inputRef=useRef<HTMLTextAreaElement>(null);
  const session=useRef("");
  const previousPrivateIndex=useRef<number|null>(null);
  const evidence=useRef<string[]>([]);
  const inFlight=useRef(false);
  const [isOpen,setIsOpen]=useState(false);
  const [isMobile,setIsMobile]=useState(false);
  const [input,setInput]=useState("");
  const [messages,setMessages]=useState<AssistantChatMessage[]>([]);
  const [isLoading,setIsLoading]=useState(false);
  const [errorMessage,setErrorMessage]=useState<string|null>(null);
  const [leadOpen,setLeadOpen]=useState(false);
  const [isSaving,setIsSaving]=useState(false);
  const [sent,setSent]=useState(false);
  const [leadError,setLeadError]=useState<string|null>(null);
  const [publicTurn,setPublicTurn]=useState(false);
  const [remaining,setRemaining]=useState(false);

  useEffect(()=>{
    const query=window.matchMedia("(max-width:640px)");
    const update=()=>setIsMobile(query.matches);
    update();query.addEventListener("change",update);
    return ()=>query.removeEventListener("change",update);
  },[]);
  useEffect(()=>{
    if (!isOpen) return;
    const before=document.body.style.overflow;
    if(isMobile) document.body.style.overflow="hidden";
    inputRef.current?.focus();
    return ()=>{document.body.style.overflow=before;};
  },[isOpen,isMobile]);
  const close=useCallback(()=>{setIsOpen(false);},[]);
  const getSession=()=>session.current || (session.current=crypto.randomUUID());
  const reset=()=>{
    if(inFlight.current||isSaving)return;
    session.current="";evidence.current=[];previousPrivateIndex.current=null;
    setMessages([]);setInput("");setErrorMessage(null);setLeadError(null);setLeadOpen(false);setSent(false);setPublicTurn(false);setRemaining(false);
  };
  const submitQuestion=async(question:string)=>{
    const value=question.trim(),privateTurn=isPrivate(value);
    if(!value||inFlight.current||sent)return;
    inFlight.current=true;setIsLoading(true);setErrorMessage(null);setInput("");
    setMessages(current=>[...current,createMessage("user",privateTurn?(en?"Private message":"Özel mesaj"):value)]);
    try {
      const response=await fetch("/api/assistant",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({question:value,language:en?"en":"tr",history:privateTurn?[]:evidence.current.slice(-4),sessionId:getSession(),previousPrivateIndex:previousPrivateIndex.current})
      });
      const data=await response.json().catch(()=>null);
      if(!response.ok||typeof data?.answer!=="string"){
        if(response.status===429)setRemaining(true);
        setErrorMessage(en?(response.status===429?"Usage limit reached. Try again later or use the contact form.":response.status===400?"I can’t answer that request.":OFFLINE):typeof data?.message==="string"?data.message:OFFLINE);
        return;
      }
      if(data.private===true){
        previousPrivateIndex.current=typeof data.privateReplyIndex==="number"?data.privateReplyIndex:null;
      }else if(!privateTurn){
        if(typeof data.evidence==="string"){
          evidence.current=[...evidence.current,data.evidence].slice(-20);
          setPublicTurn(true);
        }
      }
      setMessages(current=>[...current,createMessage("assistant",data.answer)]);
    }catch{setErrorMessage(OFFLINE);}
    finally {inFlight.current=false;setIsLoading(false);window.setTimeout(()=>inputRef.current?.focus(),0);}
  };
  const submitLead=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    if(isSaving||sent||inFlight.current)return;
    const fields=new FormData(event.currentTarget);
    setIsSaving(true);setLeadError(null);
    try {
      const response=await fetch("/api/assistant/lead",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({sessionId:getSession(),website:fields.get("website"),name:fields.get("name"),email:fields.get("email"),note:fields.get("note"),consent:fields.get("consent")==="on",evidence:evidence.current})
      });
      const data=await response.json().catch(()=>null);
      if(!response.ok||data?.success!==true){setLeadError(en?"Could not send. Check your details or try again later.":typeof data?.message==="string"?data.message:"Talep kaydedilemedi.");return;}
      setSent(true);setLeadOpen(false);evidence.current=[];
    }catch{setLeadError(en?"Connection failed. Please try again.":"Bağlantı kurulamadı. Lütfen tekrar dene.");}
    finally {setIsSaving(false);}
  };
  const onPanelKeyDown=(event:KeyboardEvent<HTMLElement>)=>{
    if(event.key==="Escape"){event.preventDefault();close();}
    if(event.key!=="Tab"||!isMobile)return;
    const nodes=event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href]');
    const first=nodes[0],last=nodes[nodes.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  };
  return <>
    {isOpen&&<AssistantChatPanel en={en} toggle={()=>{setOverride(!en);setErrorMessage(null);setLeadError(null);}}
      inputRef={inputRef} messages={messages} input={input} isLoading={isLoading}
      errorMessage={errorMessage} isMobile={isMobile}
      onInputChange={setInput}
      onSubmit={event=>{event?.preventDefault();void submitQuestion(input);}}
      onSuggestion={question=>{void submitQuestion(question);}} onClose={close} onReset={reset}
      onPanelKeyDown={onPanelKeyDown} leadOpen={leadOpen} setLeadOpen={setLeadOpen}
      onLeadSubmit={submitLead} isSaving={isSaving} leadError={leadError} sent={sent}
      publicTurn={publicTurn} limitReached={remaining}
    />}
    {!isOpen&&<button type="button"
      className="group fixed bottom-5 right-5 z-[79] flex h-14 items-center gap-2 rounded-full border border-white/15 bg-[#14171a] px-4 text-white/90 shadow-lg shadow-black/30 transition hover:-translate-y-0.5 hover:border-emerald-300/30 hover:bg-[#1a2020] focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300 motion-reduce:transform-none sm:bottom-6 sm:right-6"
      onClick={()=>setIsOpen(true)} aria-label={en?"Open portfolio assistant":"Portfolyo asistanını aç"} aria-expanded={isOpen}>
      <MessageCircle className="h-5 w-5 text-emerald-200" aria-hidden="true"/>
      <span className="text-sm font-medium">{en?"Assistant":"Asistan"}</span>
    </button>}
  </>;
}
