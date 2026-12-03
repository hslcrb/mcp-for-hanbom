// One-time dependency audit experiment: never change the checked-out manifest/lock.
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
const temp=mkdtempSync(join(tmpdir(),"hanbom-audit-"));
const npm=process.env.npm_execpath;
if(!npm)throw Error("Run via npm");
try{
 for(const file of ["package.json","package-lock.json"])writeFileSync(join(temp,file),readFileSync(file));
 const run=args=>spawnSync(process.execPath,[npm,...args],{cwd:temp,encoding:"utf8",maxBuffer:16*1024*1024,env:{...process.env,npm_config_package_lock:"true"}});
 function audit(stage){
  const r=run(["audit","--json","--registry=https://registry.npmjs.org"]);
  if(![0,1].includes(r.status))throw Error("npm audit command failed: "+r.status);
  const j=JSON.parse(r.stdout);
  if(j.error||!j.metadata?.vulnerabilities)throw Error("Audit result unavailable");
  const items=Object.values(j.vulnerabilities||{}).map(x=>({name:x.name,severity:x.severity,isDirect:x.isDirect,range:x.range,fixAvailable:x.fixAvailable,via:x.via.map(y=>typeof y==="string"?y:{source:y.source,title:y.title,url:y.url,severity:y.severity,range:y.range}),effects:x.effects,nodes:x.nodes}));
  console.log("HANBOM_AUDIT_"+stage+":"+JSON.stringify({counts:j.metadata.vulnerabilities,items}));
  return j.metadata.vulnerabilities.total;
 }
 const before=audit("BEFORE");
 if(before){
  const manifestPath=join(temp,"package.json");
  const candidate=JSON.parse(readFileSync(manifestPath,"utf8"));
  candidate.overrides={...candidate.overrides,"@node-minify/terser":{terser:"5.51.3"},miniflare:{ws:"8.23.0"}};
  writeFileSync(manifestPath,JSON.stringify(candidate,null,2)+"\n");
  const r=run(["install","--package-lock-only","--ignore-scripts","--no-fund","--registry=https://registry.npmjs.org","--json"]);
  if(r.status!==0)throw Error("Targeted override lock generation failed: "+r.status+" "+r.stderr.slice(0,350));
  console.log("HANBOM_AUDIT_FIX_EXIT:"+r.status);
  const after=audit("AFTER");
  if(after===0){
   const lock=JSON.parse(readFileSync(join(temp,"package-lock.json"),"utf8"));
   for(const [key,v] of Object.entries(lock.packages))if(v.resolved&&!v.resolved.startsWith("https://registry.npmjs.org/"))throw Error("Non-public package: "+key);
   const bytes=Buffer.from(JSON.stringify(lock,null,2)+"\n"),parts=bytes.toString("base64").match(/.{1,3000}/g);
   const manifest=JSON.parse(readFileSync(join(temp,"package.json"),"utf8"));
   console.log("HANBOM_AUDIT_MANIFEST:"+JSON.stringify({dependencies:manifest.dependencies,devDependencies:manifest.devDependencies,overrides:manifest.overrides||null}));
   console.log("HANBOM_AUDIT_LOCK_META:"+JSON.stringify({parts:parts.length,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")}));
   parts.forEach((s,i)=>console.log("HANBOM_AUDIT_LOCK_"+String(i).padStart(5,"0")+":"+s));
   console.log("HANBOM_AUDIT_LOCK_END");
  }else{console.log("HANBOM_AUDIT_CANDIDATE_REJECTED remaining="+after);}
 }
}finally{rmSync(temp,{recursive:true,force:true});}
