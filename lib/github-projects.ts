import "server-only";
import { z } from "zod";

const schema = z.array(z.object({
  name:z.string().regex(/^[\w.-]+$/), private:z.boolean(), archived:z.boolean(),
  fork:z.boolean(), description:z.string().nullable(), language:z.string().nullable(),
  pushed_at:z.string().nullable(), disabled:z.boolean(),
}));
export async function publicRepositories(){
  const owner = process.env.PORTFOLIO_GITHUB_OWNER?.trim() || "alikorogluts";
  if(!/^[a-z0-9-]{1,39}$/i.test(owner)) throw new Error("Invalid owner");
  const response=await fetch("https://api.github.com/users/"+owner+"/repos?type=owner&sort=pushed&per_page=100",{
    headers:{Accept:"application/vnd.github+json"},cache:"no-store",signal:AbortSignal.timeout(8000),redirect:"error"
  });
  if(!response.ok) throw new Error("GitHub unavailable");
  return schema.parse(await response.json()).filter(r=>!r.private&&!r.archived&&!r.fork&&!r.disabled&&r.name.toLowerCase()!==owner.toLowerCase())
    .map(r=>({slug:r.name,url:"https://github.com/"+owner+"/"+r.name,
      title:r.name.split("-").map(w=>w.slice(0,1).toUpperCase()+w.slice(1)).join(" "),
      description:r.description||"",language:r.language||"",updated:r.pushed_at?.slice(0,10)||""}));
}
