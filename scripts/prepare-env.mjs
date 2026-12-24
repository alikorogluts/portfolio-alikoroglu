import { parse } from "dotenv";
import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync, unlinkSync, lstatSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

const merge = process.argv.includes("--merge-local");
const read = path => {
  if (!existsSync(path)) return "";
  if (!lstatSync(path).isFile()) throw new Error("Expected a regular file: " + path);
  return readFileSync(path,"utf8");
};
const keys = text => new Set(Array.from(text.matchAll(/^\s*(?:export\s+)?([\w]+)\s*=/gm), m=>m[1]));
const base=read(".env"), local=read(".env.local"), example=read(".env.example");
if (!example || !existsSync("prisma/schema.prisma")) throw new Error("Run from the portfolio root.");
const present=keys(base+"\n"+local);
const additions=[];
const parsed=parse(base);
const localParsed=parse(local);
const defaults=parse(example);
let repaired=base;
for (const name of ["GEMINI_MODEL","ASSISTANT_PROVIDER","ASSISTANT_DAILY_LIMIT","NEXT_PUBLIC_SITE_URL","PORTFOLIO_GITHUB_OWNER"]) {
  if (Object.hasOwn(parsed,name) && !parsed[name].trim() && !Object.hasOwn(localParsed,name) && defaults[name]) {
    repaired=repaired.replace(new RegExp("^([ \t]*(?:export[ \t]+)?"+name+"[ \t]*=)[^\r\n]*$","m"), "$1"+defaults[name]);
    console.log("Filled empty default:",name);
  }
}
for(const line of example.split(/\r?\n/)){
  const name=line.split("=")[0];
  if(!/^[A-Z][A-Z_0-9]*=/.test(line)||present.has(name))continue;
  additions.push(["ASSISTANT_SIGNING_SECRET","CRON_SECRET"].includes(name)?name+"="+randomBytes(32).toString("hex"):line);
}
const combine=merge && !!local.trim();
if(combine){
  const current=keys(base);
  const duplicates=[...keys(local)].filter(k=>current.has(k));
  if(duplicates.length)throw new Error("Resolve overlapping settings first: "+duplicates.join(", "));
  const dir=join(homedir(),".portfolio-env-backups",Date.now()+"-"+randomBytes(5).toString("hex"));
  mkdirSync(dir,{recursive:true,mode:0o700});
  for(const [file,text] of [[".env",base],[".env.local",local]])writeFileSync(join(dir,file),text,{flag:"wx",mode:0o600});
  console.log("Private backup:",dir);
}
if(combine||additions.length||repaired!==base){
  const temp=".env."+randomBytes(8).toString("hex")+".local";
  const next=[repaired,...(combine?[local]:[]),...additions,""].join("\n");
  writeFileSync(temp,next,{flag:"wx",mode:0o600});
  if(read(".env")!==base||read(".env.local")!==local)throw new Error("Configuration changed. Stopped.");
  renameSync(temp,".env");
  if(combine && read(".env")===next && read(".env.local")===local)unlinkSync(".env.local");
}
console.log("Added "+additions.length+" missing settings. Existing values preserved.");

const env={...parse(read(".env")),...parse(read(".env.local"))};
const warning=(name,why)=>console.warn("[env]",name+": "+why);
for (const name of ["DATABASE_URL","DIRECT_URL"]) {
  if (!env[name]) { if(name==="DIRECT_URL")warning(name,"Set the session/direct connection for migration."); continue; }
  try {
    const url=new URL(env[name]);
    if(!["postgres:","postgresql:"].includes(url.protocol)||!url.hostname)throw new Error();
    if(name==="DIRECT_URL"&&url.port==="6543")warning(name,"Use the session pooler on port 5432.");
  } catch { warning(name,"Invalid PostgreSQL connection URL."); }
}
if (env.ASSISTANT_PROVIDER==="gemini"&&!/^AIza[\w-]{30,}$/.test(env.GEMINI_API_KEY||""))warning("GEMINI_API_KEY","Check the Google AI Studio key; format is unexpected or empty.");
if (env.RESEND_API_KEY&&!/^re_[\w-]{10,}$/.test(env.RESEND_API_KEY))warning("RESEND_API_KEY","Check the Resend API key format.");
if (!env.OWNER_EMAIL_FROM)warning("OWNER_EMAIL_FROM","Set a verified sender before enabling notifications.");
if (env.OWNER_EMAIL_ENABLED==="true"&&(!env.RESEND_API_KEY||!env.OWNER_EMAIL_TO||!env.OWNER_EMAIL_FROM))warning("OWNER_EMAIL_ENABLED","Notifications are missing required configuration.");
if (env.ASSISTANT_PRIVATE_CODE_HASH&&!/^[a-f0-9]{64}$/i.test(env.ASSISTANT_PRIVATE_CODE_HASH))warning("ASSISTANT_PRIVATE_CODE_HASH","Expected a SHA-256 digest (64 hexadecimal characters), not the access code.");
if (env.ASSISTANT_PRIVATE_REPLIES_JSON) {
  try {
    const values=JSON.parse(env.ASSISTANT_PRIVATE_REPLIES_JSON);
    if(!Array.isArray(values)||new Set(values).size<2||!values.every(v=>typeof v==="string"&&v.length>0&&v.length<=500))throw new Error();
  } catch { warning("ASSISTANT_PRIVATE_REPLIES_JSON","Expected at least two distinct strings in a JSON array."); }
}
