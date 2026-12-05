import {mkdir,writeFile,copyFile,realpath} from "node:fs/promises";
import {resolve,dirname,relative,isAbsolute} from "node:path";
import {fileURLToPath} from "node:url";
import {generateIntegratedHistory} from "./generate-integrated-history.mjs";
import {readDevelopmentJournal} from "../lib/development-journal.mjs";
const root=fileURLToPath(new URL("../",import.meta.url));
const journal=readDevelopmentJournal(root);
if(!journal.entries.length)throw Error("No public development records found.");
for(const asset of journal.assets){
 const sourceRoot=await realpath(resolve(root,"docs/images/development"));
 const source=await realpath(resolve(root,asset.source));
 const rel=relative(sourceRoot,source);
 if(!rel||rel.startsWith("..")||isAbsolute(rel))throw Error("Invalid journal asset: "+asset.source);
 const target=resolve(root,"public",decodeURIComponent(asset.publicPath.slice(1)));
 await mkdir(dirname(target),{recursive:true});
 await copyFile(source,target);
}
const out=resolve(root,"generated/development-journal.json");
await mkdir(dirname(out),{recursive:true});
await writeFile(out,JSON.stringify(journal)+"\n","utf8");
console.log("JOURNAL_PREPARED entries="+journal.entries.length+" groups="+journal.groups.length+" images="+journal.assets.length+" sha256="+journal.sourceSha256);

await generateIntegratedHistory(root);
