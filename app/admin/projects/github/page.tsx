import {adminTr} from "@/app/admin/locale";
import { notifyOwner } from "@/lib/notify-owner";
import {undoImport} from "./actions";
import {ConfirmSubmitButton} from "../../form-controls";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { publicRepositories } from "@/lib/github-projects";
import { AdminShell } from "../../admin-shell";
import { Preview } from "./preview";

export default async function ImportPage({searchParams}:{searchParams:Promise<{error?:string;restored?:string}>}){
 const tr=await adminTr();

  await requireAdmin("github.import");
  const [repos,projects,params]=await Promise.all([publicRepositories().catch(()=>null),
    prisma.portfolioProject.findMany({select:{id:true,slug:true,title:true,githubUrl:true,description:true,stack:true,updatedAt:true,isPublished:true},orderBy:{title:"asc"}}),searchParams]);
  const logs=await prisma.adminAuditLog.findMany({where:{entityType:"PortfolioProject",action:"PROJECT_UPDATED",summary:{startsWith:"GitHub import: "}},orderBy:{createdAt:"desc"},take:30});
  if(!repos) await notifyOwner("github");
  return <AdminShell title={tr ? "GitHub’dan aktar" : "Import from GitHub"} description={tr ? "Herkese açık depoları inceleyip portfolyoda gösterilecekleri seçin." : "Review public repositories and choose what appears in your portfolio."}>
    <div className="mb-5 flex justify-between text-sm text-white/70"><Link href="/admin/projects">{tr ? "← Projeler" : "← Projects"}</Link><a href="/admin/projects/github">{tr ? "GitHub’dan yenile" : "Refresh from GitHub"}</a></div>
    {params.restored&&<p role="status">{tr ? "Proje geri yüklendi." : "Project restored."}</p>}
    {logs.map(log=>{
      const project=projects.find(p=>p.id===log.entityId);
      const after=log.afterJson as {version?:string}|null;
      if(!project||project.updatedAt.toISOString()!==after?.version)return null;
      return <details className="mb-4 rounded-xl border border-white/10 p-4 text-sm" key={log.id}>
        <summary className="cursor-pointer">{tr ? "GitHub güncellemesini geri al ·" : "Undo GitHub update ·"} {project.title}</summary>
        <pre className="my-4 whitespace-pre-wrap break-words">{JSON.stringify(log.beforeJson,null,2)}</pre>
        <form action={undoImport}><input type="hidden" name="log" value={log.id}/>
          <ConfirmSubmitButton title={tr ? "Önceki proje geri yüklensin mi?" : "Restore previous project?"} description={tr ? "Yukarıdaki başlık, açıklama, teknolojiler ve GitHub adresi geri yüklenecek." : "Restore the title, description, stack and GitHub URL shown above."} confirmLabel={tr ? "Geri yükle" : "Restore"}>{tr ? "Önceki değerleri geri yükle" : "Restore previous values"}</ConfirmSubmitButton>
        </form></details>;
    })}
    {params.error&&<p role="alert" className="mb-4 text-amber-200">{tr ? "Kaydedilmedi. Zorunlu alanları, yinelenen bağlantıları ve son değişiklikleri kontrol edin." : "Nothing saved. Check required fields, duplicate links or recent edits and review again."}</p>}
    {repos?.length?<Preview repos={repos} projects={projects.map(p=>({...p,updatedAt:p.updatedAt.toISOString()}))}/>:<p>{tr ? "Uygun depo bulunamadı. Hesabı kontrol edin veya daha sonra tekrar deneyin. Mevcut projeler değişmedi." : "GitHub returned no eligible repositories. Check the owner or try again later. Existing projects are unchanged."}</p>}
  </AdminShell>;
}
