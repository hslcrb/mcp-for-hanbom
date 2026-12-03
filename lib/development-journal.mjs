import {createHash} from "node:crypto";
import {readFileSync,readdirSync} from "node:fs";
import {resolve} from "node:path";
import {Marked,Renderer,TextRenderer} from "marked";

const REPO="https://github.com/hslcrb/mcp-for-hanbom/blob/main/";
const ORIGIN="https://journal-source.invalid";
const DATE_FILE=/^([A-Z0-9_]+)_(\d{4}-\d{2}-\d{2})\.md$/i;
const EXCLUDED=new Set(["ACCESS_SUSPENSION_2026-11-10.md"]);
const IMAGE_PREFIX="/docs/images/development/";
const PUBLIC_PREFIX="/development-assets/";
const escape=value=>String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const decode=value=>String(value).replace(/&(?:amp|lt|gt|quot|#39|#x27);/g,m=>({"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&#39;":"'","&#x27;":"'"}[m]));
const sha=value=>createHash("sha256").update(value,"utf8").digest("hex");

export function isJournalFile(name,markdown=""){
 return DATE_FILE.test(name)&&!EXCLUDED.has(name)&&!/^\s*<!--\s*journal:exclude\s*-->/i.test(markdown);
}

function validDate(value){
 const date=new Date(value+"T00:00:00Z");
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
}
function slug(value){
 return decode(value).normalize("NFKC").toLowerCase().trim().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu,"").replace(/\s/g,"-")||"section";
}
function uniqueSlug(text,used){
 const base=slug(text);let id=base,n=1;
 while(used.has(id))id=base+"-"+n++;
 used.add(id);return id;
}
function readSource(root){
 return readdirSync(resolve(root,"docs"),{withFileTypes:true})
  .filter(x=>x.isFile()&&isJournalFile(x.name))
  .map(x=>({name:x.name,markdown:readFileSync(resolve(root,"docs",x.name),"utf8")}));
}
function plainHeading(token){
 // TextRenderer produces plain inline text, not executable markup.
 const m=new Marked();
 return decode(m.Parser.parseInline(token.tokens,{renderer:new TextRenderer()})).replace(/\s+/g," ").trim();
}
function sourceLink(path,search="",hash=""){
 return REPO+path.replace(/^\//,"")+search+hash;
}
function safeDestination(href,document,documents,assets,{image=false}={}){
 let u;
 try{
  const raw=decode(href).trim();
  if(!raw||/[\u0000-\u001f\u007f\\]/.test(raw))return null;
  u=new URL(raw,ORIGIN+"/"+document.path);
 }catch{return null;}
 if(u.username||u.password)return null;
 if(u.origin!==ORIGIN){
  if(!["https:","http:","mailto:"].includes(u.protocol))return null;
  // A remote picture is a source link instead of an unsolicited tracking request.
  return {href:u.href,inlineImage:false};
 }
 if(image&&u.pathname.startsWith(IMAGE_PREFIX)&&!u.search&&!u.hash&&/\.(?:avif|gif|jpe?g|png|webp)$/i.test(u.pathname)){
  let parts;
  try{parts=u.pathname.slice(IMAGE_PREFIX.length).split("/").map(decodeURIComponent);}catch{return null;}
  if(!parts.length||parts.some(p=>!p||p==="."||p===".."||/[\\/\u0000-\u001f]/.test(p)))return null;
  const source="docs/images/development/"+parts.join("/");
  const dest=PUBLIC_PREFIX+parts.map(encodeURIComponent).join("/");
  assets.set(source,{source,publicPath:dest});
  return {href:dest,inlineImage:true};
 }
 const target=documents.get(u.pathname.slice(1));
 if(!image&&target&&!u.search){
  if(!u.hash)return {href:"#"+target.id,inlineImage:false};
  let fragment;
  try{fragment=decodeURIComponent(u.hash.slice(1));}catch{return null;}
  const local=target.anchors.get(fragment)||target.anchors.get(slug(fragment));
  if(local)return {href:"#"+local,inlineImage:false};
 }
 return {href:sourceLink(u.pathname,u.search,u.hash),inlineImage:false};
}

/** Render a deterministic build input. No network access, runtime filesystem reads,
 * arbitrary HTML, or second manually maintained copy of a development journal. */
export function buildJournal(sources){
 const selected=sources.filter(x=>isJournalFile(x.name,x.markdown)).sort((a,b)=>{
  const da=DATE_FILE.exec(a.name)[2],db=DATE_FILE.exec(b.name)[2];
  return da.localeCompare(db)||a.name.localeCompare(b.name,"en");
 });
 const docs=new Map(),assets=new Map(),ids=new Set();
 for(const source of selected){
  const match=DATE_FILE.exec(source.name),date=match[2];
  if(!validDate(date))throw Error("Invalid journal date: "+source.name);
  if(/(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|sk-[A-Za-z0-9_-]{30,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:api[_-]?key|token|password|secret)\s*[=:]\s*["'][A-Za-z0-9_-]{24,}["'])/i.test(source.markdown))throw Error("Potential credential in journal source: "+source.name);
  const id="record-"+source.name.slice(0,-3).toLowerCase().replace(/_/g,"-");
  if(ids.has(id))throw Error("Duplicate journal document: "+source.name);
  ids.add(id);
  const parser=new Marked({gfm:true}),tokens=parser.lexer(source.markdown);
  const headingTokens=new WeakMap(),anchors=new Map(),used=new Set(),headings=[];
  parser.walkTokens(tokens,token=>{
   if(token.type!=="heading")return;
   const title=plainHeading(token);
   const fragment=uniqueSlug(title,used),anchor=id+"--"+fragment;
   headingTokens.set(token,anchor);anchors.set(fragment,anchor);
   headings.push({id:anchor,title,depth:token.depth});
  });
  const title=headings.find(h=>h.depth===1)?.title||source.name.replace(/_/g," ").slice(0,-3);
  docs.set("docs/"+source.name,{id,date,title,path:"docs/"+source.name,markdown:source.markdown,tokens,anchors,headingTokens,headings});
 }
 const entries=[];
 for(const doc of docs.values()){
  const fallback=new Renderer(),parser=new Marked({gfm:true});
  parser.use({renderer:{
   heading(token){
    const level=Math.min(6,token.depth+2);
    const anchor=doc.headingTokens.get(token);
    if(!anchor)throw Error("Unindexed journal heading: "+doc.path);
    return '<h'+level+' id="'+escape(anchor)+'" tabindex="-1">'+this.parser.parseInline(token.tokens)+'</h'+level+'>\n';
   },
   html(token){return escape(token.text);},
   link(token){
    const label=this.parser.parseInline(token.tokens),dest=safeDestination(token.href,doc,docs,assets);
    if(!dest)return label;
    return '<a href="'+escape(dest.href)+'"'+(token.title?' title="'+escape(token.title)+'"':'')+'>'+label+'</a>';
   },
   image(token){
    const dest=safeDestination(token.href,doc,docs,assets,{image:true});
    const alt=escape(token.text);
    if(!dest)return alt;
    if(!dest.inlineImage)return '<a class="journal-image-source" href="'+escape(dest.href)+'">'+(alt||"이미지 원본 보기")+'</a>';
    return '<img src="'+escape(dest.href)+'" alt="'+alt+'" loading="lazy" decoding="async">';
   },
   table(token){
    fallback.parser=this.parser;
    return '<div class="journal-table-scroll" role="region" aria-label="개발 기록 표" tabindex="0">'+fallback.table(token)+'</div>\n';
   }
  }});
  const html=parser.parser(doc.tokens);
  entries.push({id:doc.id,date:doc.date,title:doc.title,path:doc.path,sourceUrl:REPO+doc.path,sourceSha256:sha(doc.markdown),headings:doc.headings,html});
 }
 const sourceSha256=sha(JSON.stringify(entries.map(e=>[e.path,e.sourceSha256])));
 const groups=[];
 for(const e of entries){
  let group=groups.at(-1);
  if(!group||group.date!==e.date){group={date:e.date,entryIds:[]};groups.push(group);}
  group.entryIds.push(e.id);
 }
 return {schemaVersion:1,sourceSha256,entries,groups,assets:[...assets.values()].sort((a,b)=>a.source.localeCompare(b.source))};
}
export const readDevelopmentJournal=root=>buildJournal(readSource(root));
