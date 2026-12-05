import {createHash} from "node:crypto";
import {mkdir,readFile,rename,writeFile} from "node:fs/promises";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";

const locales=["ko","en","ja"];
const order=[...locales,"evidence"];
const sourcePath="docs/integrated-history/p08.md";
const outputPath="generated/integrated-history.tsx";
const evidenceUrl=/^https:\/\/github\.com\/hslcrb\/mcp-for-hanbom\/(?:commit\/[0-9a-f]{40}|blob\/[0-9a-f]{40}\/[A-Za-z0-9_./-]+)$/;
const ids=s=>[...s.matchAll(/\[(E\d{2})\]/g)].map(m=>m[1]);
const numbers=s=>s.match(/\d+(?:[-.]\d+)*/g)||[];
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const fail=(message)=>{throw Error("Integrated history: "+message);};

/** Deliberately small Markdown grammar: locale headings, section headings,
 * text paragraphs, and a final immutable evidence-link list. No MDX/HTML. */
export function parseHistory(md){
 if(/<|>|\u0000|-----BEGIN .*PRIVATE KEY-----|(?:gh[pousr]_|github_pat_|sk-)[A-Za-z0-9_-]{24,}/i.test(md))fail("unsafe source");
 const translations=Object.fromEntries(locales.map(l=>[l,[]])),evidence={};
 let position=-1,language,section;
 for(const [i,raw] of md.replace(/\r\n/g,"\n").split("\n").entries()){
  const line=raw.trim();if(!line)continue;
  const header=/^# (ko|en|ja|evidence)$/.exec(line);
  if(header){
   if(header[1]!==order[++position])fail("locale/evidence order at line "+(i+1));
   language=header[1];section=undefined;continue;
  }
  if(language==="evidence"){
   const m=/^- \[(E\d{2})\]\(([^()\s]+)\)$/.exec(line);
   if(!m||Object.hasOwn(evidence,m[1])||!evidenceUrl.test(m[2])||m[2].includes(".."))fail("invalid evidence at line "+(i+1));
   evidence[m[1]]=m[2];continue;
  }
  if(!locales.includes(language))fail("missing locale at line "+(i+1));
  const heading=/^## (S\d{2}) — (.+)$/.exec(line);
  if(heading){
   if(translations[language].some(s=>s.id===heading[1]))fail("duplicate section "+heading[1]);
   section={id:heading[1],title:heading[2],paragraphs:[]};translations[language].push(section);continue;
  }
  if(!section||/^#|^[-*] |^!|^ {4}|https?:|javascript:|\]\(|\x60/i.test(line))fail("unsupported Markdown at line "+(i+1));
  section.paragraphs.push(line);
 }
 if(position!==3||!Object.keys(evidence).length)fail("missing locale or evidence");
 const baseline=translations.ko.map(s=>s.id);
 if(!baseline.length)fail("no sections");
 const used=new Set();
 for(const l of locales){
  if(!equal(translations[l].map(s=>s.id),baseline))fail("section parity "+l);
  for(const [i,s] of translations[l].entries()){
   if(!s.paragraphs.length)fail("empty section "+l+"/"+s.id);
   const body=s.paragraphs.join("\n"),other=translations.ko[i].paragraphs.join("\n"),refs=ids(body);
   if(!refs.length||!equal(refs,ids(other))||!equal(numbers(body),numbers(other)))fail("evidence/number parity "+l+"/"+s.id);
   for(const id of refs){if(!Object.hasOwn(evidence,id))fail("unknown evidence "+id);used.add(id);}
  }
 }
 if(used.size!==Object.keys(evidence).length)fail("unused evidence");
 return {translations,evidence};
}
export function renderTsx(md){
 const data=parseHistory(md);
 const json=JSON.stringify(data).replace(/[\u2028\u2029]/g,c=>"\\u"+c.charCodeAt(0).toString(16));
 const hash=createHash("sha256").update(md).digest("hex");
 return [
  "// Generated from "+sourcePath+"; do not edit.",
  "export const sourceSha256="+JSON.stringify(hash)+";",
  "const data="+json+";",
  'const labels={ko:"한국어",en:"English",ja:"日本語"};',
  "export default function IntegratedHistory(){",
  " return <>",
  '  <nav aria-label="Languages"><ul>{(Object.keys(labels) as (keyof typeof labels)[]).map(l=><li key={l}><a href={"#history-"+l} lang={l}>{labels[l]}</a></li>)}</ul></nav>',
  '  {(Object.keys(labels) as (keyof typeof labels)[]).map(l=><section key={l} id={"history-"+l} lang={l} aria-labelledby={"heading-"+l}><h2 id={"heading-"+l}>{labels[l]}</h2>{data.translations[l].map(s=><section key={s.id} aria-labelledby={l+"-"+s.id}><h3 id={l+"-"+s.id}>{s.title}</h3>{s.paragraphs.map((p,i)=><p key={i}>{p}</p>)}</section>)}</section>)}',
  '  <section aria-labelledby="history-evidence"><h2 id="history-evidence">근거 / Evidence / 根拠</h2><ul>{Object.entries(data.evidence).map(([id,url])=><li key={id}><a href={url}>{id} — {url.split("/").at(-1)}</a></li>)}</ul></section>',
  " </>;",
  "}",
  ""
 ].join("\n");
}
export async function generateIntegratedHistory(root=fileURLToPath(new URL("../",import.meta.url))){
 const md=await readFile(resolve(root,sourcePath),"utf8");
 const tsx=renderTsx(md);
 const out=resolve(root,outputPath),tmp=out+".tmp";
 await mkdir(dirname(out),{recursive:true});
 await writeFile(tmp,tsx,"utf8");await rename(tmp,out);
 console.log("INTEGRATED_HISTORY_PREPARED sha256="+createHash("sha256").update(md).digest("hex"));
 return out;
}
