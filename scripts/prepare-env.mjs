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
if(combine||additions.length){
  const temp=".env."+randomBytes(8).toString("hex")+".local";
  const next=[base,...(combine?[local]:[]),...additions,""].join("\n");
  writeFileSync(temp,next,{flag:"wx",mode:0o600});
  if(read(".env")!==base||read(".env.local")!==local)throw new Error("Configuration changed. Stopped.");
  renameSync(temp,".env");
  if(combine && read(".env")===next && read(".env.local")===local)unlinkSync(".env.local");
}
console.log("Added "+additions.length+" missing settings. Existing values preserved.");
