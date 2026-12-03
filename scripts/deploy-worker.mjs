// Public provider snapshots use one application KV; this is NOT an OpenNext incremental-cache binding.
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {dirname,resolve} from "node:path";
import {spawnSync} from "node:child_process";
const config=JSON.parse(readFileSync(new URL("../wrangler.jsonc",import.meta.url),"utf8"));
const kv=config.kv_namespaces||[];
if(kv.length!==1||kv[0].binding!=="HANBOM_DATA_CACHE"||!/^[a-f0-9]{32}$/.test(kv[0].id))throw Error("Review the HANBOM application data cache binding");
for(const binding of ["r2_buckets","d1_databases","durable_objects","queues"]){
 if(Array.isArray(config[binding])?config[binding].length:config[binding]&&Object.keys(config[binding]).length)throw Error("Review OpenNext cache population before deploying new "+binding+" bindings");
}
if(!config.secrets?.required?.includes("NEIS_API_KEY")||!config.secrets.required.includes("UNIVERSITY_INFO_API_KEY"))throw Error("Production Secret validation is required");
const require=createRequire(import.meta.url);
const pkgFile=require.resolve("wrangler/package.json");
const pkg=JSON.parse(readFileSync(pkgFile,"utf8"));
const cli=resolve(dirname(pkgFile),typeof pkg.bin==="string"?pkg.bin:pkg.bin.wrangler);
const result=spawnSync(process.execPath,[cli,"deploy"],{stdio:"inherit",env:{...process.env,OPEN_NEXT_DEPLOY:"true",NEXT_TELEMETRY_DISABLED:"1",WRANGLER_SEND_METRICS:"false"}});
if(result.error)throw result.error;
process.exitCode=result.status??1;
