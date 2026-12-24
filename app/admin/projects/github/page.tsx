import { notifyOwner } from "@/lib/notify-owner";
import {undoImport} from "./actions";
import {ConfirmSubmitButton} from "../../form-controls";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { publicRepositories } from "@/lib/github-projects";
import { AdminShell } from "../../admin-shell";
import { Preview } from "./preview";

export default async function ImportPage({searchParams}:{searchParams:Promise<{error?:string;restored?:string}>}){
  const user=await requireAdmin();
  if(!["ADMIN","OWNER"].includes(user.role)) redirect("/admin");
  const [repos,projects,params]=await Promise.all([publicRepositories().catch(()=>null),
    prisma.portfolioProject.findMany({select:{id:true,slug:true,title:true,githubUrl:true,description:true,stack:true,updatedAt:true,isPublished:true},orderBy:{title:"asc"}}),searchParams]);
  const logs=await prisma.adminAuditLog.findMany({where:{entityType:"PortfolioProject",action:"PROJECT_UPDATED",summary:{startsWith:"GitHub import: "}},orderBy:{createdAt:"desc"},take:30});
  if(!repos) await notifyOwner("github");
  return <AdminShell title="Import from GitHub" description="Review public repositories and choose what appears in your portfolio.">
    <div className="mb-5 flex justify-between text-sm text-white/70"><Link href="/admin/projects">← Projects</Link><a href="/admin/projects/github">Refresh from GitHub</a></div>
    {params.restored&&<p role="status">Project restored.</p>}
    {logs.map(log=>{
      const project=projects.find(p=>p.id===log.entityId);
      const after=log.afterJson as {version?:string}|null;
      if(!project||project.updatedAt.toISOString()!==after?.version)return null;
      return <details className="mb-4 rounded-xl border border-white/10 p-4 text-sm" key={log.id}>
        <summary className="cursor-pointer">Undo GitHub update · {project.title}</summary>
        <pre className="my-4 whitespace-pre-wrap break-words">{JSON.stringify(log.beforeJson,null,2)}</pre>
        <form action={undoImport}><input type="hidden" name="log" value={log.id}/>
          <ConfirmSubmitButton title="Restore previous project?" description="Restore the title, description, stack and GitHub URL shown above." confirmLabel="Restore">Restore previous values</ConfirmSubmitButton>
        </form></details>;
    })}
    {params.error&&<p role="alert" className="mb-4 text-amber-200">Nothing saved. Check required fields, duplicate links or recent edits and review again.</p>}
    {repos?.length?<Preview repos={repos} projects={projects.map(p=>({...p,updatedAt:p.updatedAt.toISOString()}))}/>:<p>GitHub returned no eligible repositories. Check the owner or try again later. Existing projects are unchanged.</p>}
  </AdminShell>;
}
