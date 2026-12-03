// Temporary one-time migration helper. Emits only public npm package metadata.
import {existsSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
if(!existsSync("package-lock.json")){
 const temp=mkdtempSync(join(tmpdir(),"hanbom-lock-"));
 try{
  writeFileSync(join(temp,"package.json"),readFileSync("package.json"));
  const npm=process.env.npm_execpath;
  if(!npm)throw Error("Run via npm run check");
  const r=spawnSync(process.execPath,[npm,"install","--package-lock-only","--package-lock=true","--ignore-scripts","--no-audit","--no-fund","--registry=https://registry.npmjs.org"],{cwd:temp,stdio:"inherit",env:{...process.env,npm_config_package_lock:"true"}});
  if(r.status!==0)throw Error("npm lockfile generation failed");
  const lock=JSON.parse(readFileSync(join(temp,"package-lock.json"),"utf8"));
  if(lock.lockfileVersion!==3||!lock.packages?.["node_modules/next"])throw Error("Unexpected npm lock");
  for(const [key,v] of Object.entries(lock.packages)){if(v.resolved&&!v.resolved.startsWith("https://registry.npmjs.org/"))throw Error("Non-public registry entry: "+key);}
  const bytes=Buffer.from(JSON.stringify(lock,null,2)+"\n");
  const data=bytes.toString("base64"),parts=data.match(/.{1,3000}/g);
  console.log("HANBOM_LOCK_META:"+JSON.stringify({parts:parts.length,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")}));
  parts.forEach((s,i)=>console.log("HANBOM_LOCK_"+String(i).padStart(5,"0")+":"+s));
  console.log("HANBOM_LOCK_END");
  writeFileSync("package-lock.json",bytes);
 }finally{rmSync(temp,{recursive:true,force:true});}
}
