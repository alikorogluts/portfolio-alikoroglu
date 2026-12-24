"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { publicRepositories } from "@/lib/github-projects";

const path="/admin/projects/github";
const input=z.object({
  slug:z.string().min(1).max(100), id:z.string().max(100), version:z.string().max(40),
  title:z.string().trim().min(1).max(180), description:z.string().trim().min(1).max(4000),
  stack:z.string().trim().max(1000), confirmed:z.literal("on"),
});
export async function saveImport(form:FormData){
  const user=await requireAdmin();
  if(!["OWNER","ADMIN"].includes(user.role)) redirect("/admin");
  const parsed=input.safeParse(Object.fromEntries(form));
  if(!parsed.success) redirect(path+"?error=invalid");
  const {slug,id,version,title,description,stack}=parsed.data;
  const repos=await publicRepositories().catch(()=>[]);
  const repo=repos.find(r=>r.slug===slug);
  if(!repo) redirect(path+"?error=unavailable");
  let projectId:string;
  try{
    projectId=await prisma.$transaction(async tx=>{
      const duplicate=await tx.portfolioProject.findFirst({where:{OR:[{githubUrl:{equals:repo.url,mode:"insensitive"}},{slug:{equals:slug,mode:"insensitive"}}],...(id?{id:{not:id}}:{})}});
      if(duplicate) throw new Error("Duplicate");
      const data={title,description,stack:stack||null,githubUrl:repo.url};
      const existing=id?await tx.portfolioProject.findUnique({where:{id}}):null;
      if(id&&(!existing||existing.updatedAt.toISOString()!==version)) throw new Error("Stale");
      const project=existing ? await tx.portfolioProject.update({where:{id,updatedAt:existing.updatedAt},data})
        : await tx.portfolioProject.create({data:{...data,slug,isPublished:false}});
      await tx.adminAuditLog.create({data:{userId:user.id,entityType:"PortfolioProject",entityId:project.id,
        action:existing?"PROJECT_UPDATED":"PROJECT_CREATED",summary:"GitHub import: "+slug,
        beforeJson:existing?{title:existing.title,description:existing.description,stack:existing.stack,githubUrl:existing.githubUrl}:undefined,
        afterJson:{...data,version:project.updatedAt.toISOString()}}});
      return project.id;
    },{isolationLevel:"Serializable"});
  }catch{redirect(path+"?error=conflict");}
  revalidatePath("/");revalidatePath("/admin/projects");
  redirect("/admin/projects/"+projectId+"/edit");
}

const snapshot=z.object({title:z.string(),description:z.string(),stack:z.string().nullable(),githubUrl:z.string().nullable()});
export async function undoImport(form:FormData){
  const user=await requireAdmin();
  if(!["OWNER","ADMIN"].includes(user.role))redirect("/admin");
  try{
    await prisma.$transaction(async tx=>{
      const log=await tx.adminAuditLog.findFirstOrThrow({where:{id:String(form.get("log")),entityType:"PortfolioProject",
        action:"PROJECT_UPDATED",summary:{startsWith:"GitHub import: "}}});
      const id=log.entityId;
      if(!id)throw new Error("Missing project");
      const data=snapshot.parse(log.beforeJson);
      const {version,...expected}=snapshot.extend({version:z.string()}).parse(log.afterJson);
      const current=await tx.portfolioProject.findUniqueOrThrow({where:{id}});
      if(current.updatedAt.toISOString()!==version||JSON.stringify(snapshot.parse(current))!==JSON.stringify(expected))throw new Error("Stale");
      if(data.githubUrl && await tx.portfolioProject.findFirst({where:{id:{not:id},githubUrl:{equals:data.githubUrl,mode:"insensitive"}}}))throw new Error("Duplicate");
      await tx.portfolioProject.update({where:{id,updatedAt:current.updatedAt},data});
      await tx.adminAuditLog.create({data:{userId:user.id,entityId:id,entityType:"PortfolioProject",action:"PROJECT_UPDATED",
        summary:"Reverted GitHub update "+log.id,beforeJson:expected,afterJson:data}});
    },{isolationLevel:"Serializable"});
  }catch{redirect(path+"?error=conflict");}
  for(const p of ["/","/admin/projects",path])revalidatePath(p);
  redirect(path+"?restored=1");
}
