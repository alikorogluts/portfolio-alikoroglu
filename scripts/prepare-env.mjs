import { existsSync,readFileSync,appendFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

const read=path=>existsSync(path)?readFileSync(path,"utf8"):"";
const present=new Set([... (read(".env")+"\n"+read(".env.local")).matchAll(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=/gm)].map(m=>m[1]));
const additions=[];
for(const line of read(".env.example").split(/\r?\n/)){
  const name=line.split("=")[0];
  if(!/^(?:ASSISTANT_|GEMINI_|OWNER_EMAIL_|RESEND_|PORTFOLIO_GITHUB_|NEXT_PUBLIC_SITE_URL$)/.test(name)||present.has(name))continue;
  additions.push(name==="ASSISTANT_SIGNING_SECRET"?name+"="+randomBytes(32).toString("hex"):line);
}
if(additions.length)appendFileSync(".env.local","\n"+additions.join("\n")+"\n",{mode:0o600});
console.log("Added "+additions.length+" missing settings. Existing values preserved.");
