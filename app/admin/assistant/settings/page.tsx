import {redirect} from "next/navigation";
import {requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {options,readReplies} from "@/lib/ai/options";
import {dailyLimit} from "@/lib/ai/assistant-control";
import {encryptTwoFactorSecret} from "@/lib/two-factor";
import {AdminShell} from "../../admin-shell";
import {z} from "zod";

const path="/admin/assistant/settings";
async function owner(){
  if((await requireAdmin()).role!=="OWNER")redirect("/admin");
}
async function save(form:FormData){
  "use server";
  await owner();
  const validated=z.object({
    revision:z.coerce.number().int().nonnegative(),
    daily:z.coerce.number().int().min(1).max(dailyLimit()),
    rpm:z.coerce.number().int().min(1).max(10),
    visitor:z.coerce.number().int().min(1).max(40),
    rules:z.string().trim().max(2000),
    messages:z.string().trim().max(11000),
  }).safeParse(Object.fromEntries(form));
  if(!validated.success)redirect(path+"?state=invalid");
  const {daily,rpm,visitor,revision,rules,messages}=validated.data;
  const lines=[...new Set(messages.split("\n").map(s=>s.trim()).filter(Boolean))];
  if(lines.length===1||lines.length>20||lines.some(s=>s.length>500))redirect(path+"?state=invalid");
  const replies=lines.length?encryptTwoFactorSecret("assistant:"+JSON.stringify(lines)):null;
  const changed=revision===0
    ?await prisma.$executeRaw`INSERT INTO "AssistantOptions" (id,revision,daily,rpm,visitor,rules,replies)
      VALUES (1,1,${daily},${rpm},${visitor},${rules},${replies}) ON CONFLICT DO NOTHING`
    :await prisma.$executeRaw`UPDATE "AssistantOptions" SET revision=revision+1,daily=${daily},rpm=${rpm},
      visitor=${visitor},rules=${rules},replies=${replies} WHERE id=1 AND revision=${revision}`;
  redirect(path+(changed?"?state=saved":"?state=conflict"));
}
const field="mt-2 block w-full rounded-xl border border-white/15 bg-black/20 p-3";
export default async function Settings({searchParams}:{searchParams:Promise<{state?:string}>}){
  await owner();
  const config=await options();
  const messages:string[]=JSON.parse(readReplies(config.replies)??"[]");
  const {state}=await searchParams;
  return <AdminShell title="Assistant settings" description="Owner only · Changes apply to new requests.">
    <form action={save} className="max-w-3xl space-y-6 text-sm text-white/80">
      <input type="hidden" name="revision" value={config.revision}/>
      {state&&<p role="status" className="rounded-xl bg-white/10 p-4">{state==="saved"?"Saved.":state==="conflict"?"Settings changed elsewhere. Review the latest values.":"Check the limits and use 2–20 distinct replies of up to 500 characters each."}</p>}
      <fieldset className="grid gap-4 sm:grid-cols-3"><legend className="mb-3 font-medium">Gemini request limits</legend>
        {([["daily","Per day",dailyLimit()],["rpm","Per minute",10],["visitor","Per visitor per day",40]] as const).map(([name,label,max])=>
          <label key={name}>{label} (1–{max})<input className={field} required type="number" name={name} min={1} max={max} defaultValue={config[name]}/></label>)}
      </fieldset>
      <label className="block">Additional blocked phrases · One per line, checked in questions and public model answers. Built-in restrictions always apply.
        <textarea name="rules" rows={5} className={field} maxLength={2000} defaultValue={config.rules}/></label>
      <label className="block">Private replies · One per line, 2–20 distinct messages, up to 500 characters each. Clear to use server defaults. The access code stays on the server.
        <textarea name="messages" autoComplete="off" rows={6} className={field} maxLength={11000} defaultValue={messages.join("\n")}/></label>
      <button className="rounded-xl bg-emerald-100 px-5 py-3 font-medium text-black">Save settings</button>
    </form>
  </AdminShell>;
}
