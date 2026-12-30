"use client";
import {useAdminTr} from "@/app/admin/language";
import {useState} from "react";
import {saveImport} from "./actions";
type Repo={slug:string;url:string;title:string;description:string;language:string;updated:string};
type Project={id:string;title:string;description:string;slug:string|null;githubUrl:string|null;stack:string|null;updatedAt:string;isPublished:boolean};
const field="mt-1 w-full rounded-lg border border-white/15 bg-[#121316] p-3 text-sm text-white focus:border-emerald-300";
export function Preview({repos,projects}:{repos:Repo[];projects:Project[]}){
 const tr=useAdminTr();

  const [slug,pick]=useState(repos[0].slug);
  const repo=repos.find(r=>r.slug===slug)!;
  const match=projects.find(p=>p.githubUrl?.replace(/(?:\.git|\/)$/,"").toLowerCase()===repo.url.toLowerCase()||p.slug===slug|| (slug==="truvalens-web"&&/^(DeepSecure|TruvaLens)$/i.test(p.title)) || (slug==="fast-chat"&&/^(Chat[- ]App|Fast Chat)$/i.test(p.title)) || (slug==="attendance-system"&&/^Attendance (Tracking )?System$/i.test(p.title)));
  return <div className="space-y-5">
    <label className="block text-sm">{tr ? "Herkese açık depo" : "Public repository"}<select className={field} value={slug} onChange={e=>pick(e.target.value)}>{repos.map(r=><option key={r.slug}>{r.slug}</option>)}</select></label>
    <Target key={slug} repo={repo} projects={projects} match={match}/>
  </div>;
}
function Target({repo,projects,match}:{repo:Repo;projects:Project[];match?:Project}){
 const tr=useAdminTr();

  const [id,setId]=useState(match?.id||"");
  const project=projects.find(p=>p.id===id);
  return <>
    <label className="block text-sm">{tr ? "Hedef" : "Destination"}<select className={field} value={id} onChange={e=>setId(e.target.value)}>
      <option value="">{tr ? "Yayımlanmamış taslak oluştur" : "Create unpublished draft"}</option>{projects.map(p=><option key={p.id} value={p.id}>{p.title} · {p.isPublished?(tr ? "Yayında" : "Published"):(tr ? "Taslak" : "Draft")}</option>)}
    </select></label>
    <Editor key={id} repo={repo} project={project}/>
  </>;
}
function Editor({repo,project:p}:{repo:Repo;project?:Project}){
 const tr=useAdminTr();

  const [values,set]=useState({title:p?.title||repo.title,description:p?.description||repo.description,stack:p?p.stack||"":repo.language});
  const [confirmed,confirm]=useState(false);
  const source={title:repo.slug==="truvalens-web"?"TruvaLens":repo.title,description:repo.description,stack:repo.language};
  const change=(key:keyof typeof values,value:string)=>{set({...values,[key]:value});confirm(false);};
  return <form action={saveImport} className="grid items-start gap-6 lg:grid-cols-2">
    <input type="hidden" name="id" value={p?.id||""}/><input type="hidden" name="version" value={p?.updatedAt||""}/><input type="hidden" name="slug" value={repo.slug}/>
    <div className="space-y-5">{(["title","description","stack"] as const).map(key=><div key={key} className="space-y-2">
      <label htmlFor={key} className="text-sm capitalize">{tr?{title:"Başlık",description:"Açıklama",stack:"Teknolojiler"}[key]:key}</label>
      <p className="break-words text-xs leading-5 text-white/60">GitHub · {source[key]||(tr ? "Değer yok" : "No value")}</p>
      {p&&<p className="break-words text-xs leading-5 text-white/60">{tr ? "Mevcut ·" : "Current ·"} {p[key]||(tr ? "Değer yok" : "No value")}</p>}
      <textarea id={key} className={field} name={key} rows={key==="description"?5:2} required={key!=="stack"} value={values[key]} onChange={e=>change(key,e.target.value)}/>
      <div className="flex gap-4 text-xs text-emerald-200"><button type="button" disabled={!source[key]} onClick={()=>change(key,source[key])}>{tr ? "GitHub değerini kullan" : "Use GitHub"} {!tr&&(key==="stack"?"language":key)}</button>{p&&<button type="button" onClick={()=>change(key,p[key]||"")}>{tr ? "Mevcut değeri geri getir" : "Restore current"}</button>}</div>
    </div>)}</div>
    <aside className="space-y-4 rounded-2xl border border-white/10 bg-white/[.035] p-5 lg:sticky lg:top-20">
      <p className="text-xs text-white/55">{tr ? "Canlı önizleme · Son gönderim" : "Live preview · Last push"} {repo.updated}</p>
      <h2 className="break-words text-2xl">{values.title}</h2><p className="whitespace-pre-wrap break-words text-sm leading-6 text-white/75">{values.description}</p>
      <p className="break-words text-sm text-emerald-200">{values.stack}</p>
      {p&&<p className="break-all text-xs text-white/60">{tr ? "Mevcut bağlantı ·" : "Current link ·"} {p.githubUrl||(tr ? "Yok" : "None")}</p>}
      <a className="block break-all text-sm underline" href={repo.url} target="_blank" rel="noreferrer">{repo.url}</a>
      <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" name="confirmed" required checked={confirmed} onChange={e=>confirm(e.target.checked)}/>{p?.isPublished?(tr ? "Yayımdaki projeyi ve GitHub bağlantısını hemen güncelle." : "Update this published project and its GitHub link immediately."):(tr ? "Alanları ve GitHub bağlantısını taslak olarak kaydet." : "Save these fields and GitHub link as a draft.")}</label>
      <button disabled={!confirmed} className="rounded-lg bg-emerald-100 px-4 py-2 text-black disabled:opacity-40">{p?.isPublished?(tr ? "Yayındaki projeyi güncelle" : "Apply to live project"):(tr ? "Taslak kaydet" : "Save draft")}</button>
    </aside>
  </form>;
}
