import { notifyOwner } from "@/lib/notify-owner";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { publicRepositories } from "@/lib/github-projects";
import { AdminShell } from "../../admin-shell";
import { Preview } from "./preview";

export default async function ImportPage({searchParams}:{searchParams:Promise<{error?:string}>}){
  const user=await requireAdmin();
  if(!["ADMIN","OWNER"].includes(user.role)) redirect("/admin");
  const [repos,projects,params]=await Promise.all([publicRepositories().catch(()=>null),
    prisma.portfolioProject.findMany({select:{id:true,slug:true,title:true,githubUrl:true,description:true,stack:true,updatedAt:true,isPublished:true},orderBy:{title:"asc"}}),searchParams]);
  if(!repos) await notifyOwner("github");
  return <AdminShell title="Import from GitHub" description="Review public repositories and choose what appears in your portfolio.">
    <div className="mb-5 flex justify-between text-sm text-white/70"><Link href="/admin/projects">← Projects</Link><a href="/admin/projects/github">Refresh from GitHub</a></div>
    {params.error&&<p role="alert" className="mb-4 text-amber-200">Nothing saved. Check required fields, duplicate links or recent edits and review again.</p>}
    {repos?.length?<Preview repos={repos} projects={projects.map(p=>({...p,updatedAt:p.updatedAt.toISOString()}))}/>:<p>GitHub returned no eligible repositories. Check the owner or try again later. Existing projects are unchanged.</p>}
  </AdminShell>;
}
