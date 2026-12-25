import "server-only";
import {createHash,randomInt} from "node:crypto";
import {introduction} from "./conversation";

// A name is a greeting cue only. Never unlock private replies or grant access.
export function personalGreeting(question:string, last:unknown) {
  const digest=process.env.ASSISTANT_GREETING_HASH?.trim();
  if (!digest || !/^[a-f0-9]{64}$/.test(digest)) return;
  const name=introduction(question);
  if (![name,name.replace(/['’]?(?:im|um)$/,"")].some(v=>createHash("sha256").update(v).digest("hex")===digest))return;
  try {
    const values:unknown=JSON.parse(process.env.ASSISTANT_GREETING_REPLIES_JSON||"[]");
    if (!Array.isArray(values)||values.length>20||!values.every(v=>typeof v==="string"&&v.trim()&&v.length<=500))return;
    const replies=[...new Set<string>(values)];
    if(replies.length<2)return;
    const choices=replies.map((_,i)=>i).filter(i=>i!==last);
    const index=choices[randomInt(choices.length)];
    return aliNote(replies[index],index);
  } catch {return;}
}

export function aliNote(message: string, privateReplyIndex: number) {
  // Older configurations wrapped the author's words in an assistant greeting.
  const note = message.match(/“([^”]+)”/u)?.[1] || message.trim();
  return { answer: "Ali’nin sana bir notu var.", note, private: true, privateReplyIndex };
}
