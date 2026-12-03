// No API credentials or upstream payloads are written to the logs.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const journal=JSON.parse(readFileSync(new URL("../generated/development-journal.json",import.meta.url),"utf8"));
import {schoolWeek,shiftDate} from "../lib/neis-dates.mjs";
import {probeSchoolMeals} from "./probe-school-meals.mjs";
import {FONT_STYLESHEET_URL} from "../ui/typography.mjs";
const hosts=["https://data.hanbom.rhee.life","https://mcp.hanbom.rhee.life"];
const date=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const routes=[["/","한봄고 홈페이지 공지사항 MCP"],["/neis","한봄고 나이스 데이터"],["/universities","대학알리미 교육여건"],["/mcp-setup","HANBOM Data MCP"],["/development","한봄 데이터 개발기"]];
async function request(url,init={}){
 const r=await fetch(url,{...init,redirect:"error",signal:AbortSignal.timeout(25000),headers:{...init.headers,"cache-control":"no-cache"}});
 assert.equal(r.status,200,"HTTP "+r.status+" "+new URL(url).pathname);return r;
}
async function json(base,path){return(await request(base+path)).json();}
let seq=0;
async function rpc(base,method,params){
 const r=await request(base+"/mcp",{method:"POST",headers:{"content-type":"application/json",accept:"application/json, text/event-stream"},body:JSON.stringify({jsonrpc:"2.0",id:++seq,method,params})});
 const raw=await r.text(),payload=JSON.parse(raw.startsWith("event:")||raw.startsWith("data:")?raw.split("\n").find(s=>s.startsWith("data:")).slice(5):raw);
 assert.ok(!payload.error,"MCP "+method);return payload.result;
}
let failures=0;
const officialPhotos=await probeSchoolMeals();
async function check(host,label,fn){try{const result=await fn();console.log("LIVE_PASS",new URL(host).hostname,label,result??"");}catch(e){failures++;console.error("LIVE_FAIL",new URL(host).hostname,label,String(e.message).slice(0,160));}}
for(const base of hosts){
 for(const [path,heading] of routes)await check(base,"SSR "+path,async()=>{
  // Allow the new Worker version to propagate across both custom domains.
  // Retry only the version marker, never suppress a persistent mismatch.
  let html="";
  for(let attempt=0;attempt<7;attempt++){
   try{html=await(await request(base+path)).text();}catch(e){if(path!=="/development"||attempt===6||!String(e.message).includes("HTTP 404"))throw e;html="";}
   const fresh=path==="/development"?html.includes('data-journal-source="'+journal.sourceSha256+'"'):path==="/"?html.includes('href="/development"'):true;
   if(fresh&&html.includes(FONT_STYLESHEET_URL)&&html.includes("hanbom-global-typography"))break;
   if(attempt<6){console.log("LIVE_RETRY",new URL(base).hostname,"SSR",path,"current release marker not visible",attempt+1);await new Promise(resolve=>setTimeout(resolve,2500));}
  }
  assert.ok(html.includes(heading));assert.ok(html.includes("/_next/static/"),"Next.js scripts missing");
  assert.ok(html.includes(FONT_STYLESHEET_URL),"GOV stylesheet missing after propagation retries");
  assert.ok(html.includes("hanbom-global-typography"),"Global typography missing after propagation retries");
  if(path==="/neis"){assert.match(html,/class="meal-poster meal-poster-skeleton" data-state="loading"/,"Initial meal skeleton missing");assert.match(html,/aria-busy="true"/,"SSR loading state missing");}
  if(path==="/")assert.ok(html.includes('href="/development"'),"Journal link missing");
  if(path==="/development"){
   assert.ok(html.includes('data-journal-source="'+journal.sourceSha256+'"'),"Journal source hash mismatch");
   assert.ok(html.includes('data-journal-entries="'+journal.entries.length+'"'),"Journal entry count mismatch");
   for(const entry of journal.entries){
    assert.ok(html.includes('id="'+entry.id+'"'),"Missing record "+entry.path);
    assert.ok(html.includes(entry.html),"Journal body mismatch "+entry.path);
    assert.ok(html.includes('data-source-sha256="'+entry.sourceSha256+'"'),"Entry digest missing "+entry.path);
   }
   assert.ok(html.includes('data-theme-choice="light"')&&html.includes('data-theme-choice="dark"')&&html.includes('data-theme-choice="system"'),"Theme switch missing");
   console.log("JOURNAL_LIVE",new URL(base).hostname,"entries="+journal.entries.length,"sha256="+journal.sourceSha256,"full_body_match=true");
  }
  const asset=html.match(/<script[^>]+src="([^"]*\/_next\/static\/[^"]+\.js)"/)?.[1];
  assert.ok(asset,"Next.js script reference missing");
  const js=await request(new URL(asset,base).href);
  assert.match(js.headers.get("content-type")||"",/javascript/);
 });
 await check(base,"health",async()=>assert.equal((await json(base,"/health")).status,"ok"));
 await check(base,"catalog",async()=>{const d=await json(base,"/api/catalog");assert.equal(d.source_count,82);assert.equal(d.menu_count,23);});
 await check(base,"NEIS Secret",async()=>{const d=await json(base,"/api/neis/status");assert.equal(d.key_configured,true);assert.equal(d.cache_policy.persistent_configured,true);assert.equal(d.cache_policy.meals,"calendar-month");});
 await check(base,"University Secret",async()=>assert.equal((await json(base,"/api/university/status")).key_configured,true));
 await check(base,"NEIS meals",async()=>{const d=await json(base,"/api/neis/meals?date="+date);assert.ok(Array.isArray(d.items));return "count="+d.items.length;});
 await check(base,"NEIS current week and previous week",async()=>{
  const week=schoolWeek(date),prev=schoolWeek(shiftDate(date,-7));
  const [now,past,summary]=await Promise.all([json(base,"/api/neis/meals?from="+week.from+"&to="+week.to+"&limit=100"),json(base,"/api/neis/meals?from="+prev.from+"&to="+prev.to+"&limit=100"),json(base,"/api/neis/today?date="+date+"&mealRange=week")]);
  for(const [d,range] of [[now,week],[past,prev]]){assert.equal(d.school_code,"7531327");assert.ok(Array.isArray(d.items));assert.ok(d.items.every(x=>x.date>=range.from&&x.date<=range.to));assert.equal(d.has_more,false);}
  assert.deepEqual(summary.meal_range,week);assert.ok(Array.isArray(summary.sections.meals.items));
  return JSON.stringify({current:now.items.map(x=>x.date),previous:past.items.map(x=>x.date),summary:summary.sections.meals.count});
 });
 await check(base,"NEIS durable month snapshot reuse",async()=>{
  const from=date.slice(0,7)+"-01",to=new Date(Date.UTC(Number(date.slice(0,4)),Number(date.slice(5,7)),0)).toISOString().slice(0,10);
  const first=await json(base,"/api/neis/meals?from="+from+"&to="+to+"&limit=100");
  const second=await json(base,"/api/neis/meals?date="+date+"&mealType=2");
  assert.equal(first.cache_info.strategy,"calendar-month");assert.equal(second.cache_info.strategy,"calendar-month");
  assert.equal(second.cache_info.snapshots.length,1);
  assert.equal(first.cache_info.snapshots[0].month,second.cache_info.snapshots[0].month);
  assert.equal(second.cache_info.snapshots[0].status,"hit");
  assert.equal(first.cache_info.snapshots[0].fetched_at,second.cache_info.snapshots[0].fetched_at);
  assert.deepEqual(second.items.map(x=>[x.date,x.meal_code,x.dishes]),first.items.filter(x=>x.date===date&&x.meal_code==="2").map(x=>[x.date,x.meal_code,x.dishes]));
  return JSON.stringify({month:from.slice(0,7),count:first.items.length,tier:second.cache_info.snapshots[0].tier,fetched_at:second.cache_info.snapshots[0].fetched_at});
 });
 for(const span of [schoolWeek(date),schoolWeek(shiftDate(date,-7))])await check(base,"NEIS official meal photo mapping "+span.from,async()=>{
  const d=await json(base,"/api/neis/meals?from="+span.from+"&to="+span.to+"&limit=100");
  const actual=d.items.filter(x=>x.photo_url),official=officialPhotos[span.from];
  assert.ok(d.items.every(x=>["published","not_published","unavailable"].includes(x.photo_status)),"photo metadata missing");
  if(!official||official.status!=="ok")return "school source unavailable; correspondence NOT verified";
  const expected=official.photos.filter(p=>p.photo_url&&d.items.some(x=>x.date===p.date&&String(x.meal_code)===p.meal_code));
  assert.deepEqual(actual.map(x=>[x.date,String(x.meal_code),x.photo_url]).sort(),expected.map(x=>[x.date,x.meal_code,x.photo_url]).sort());
  if(base===hosts[0])for(const item of actual){const r=await fetch(item.photo_url,{redirect:"manual",signal:AbortSignal.timeout(10000),headers:{Range:"bytes=0-1023"}});assert.ok(r.status===200||r.status===206,"image HTTP "+r.status);assert.match(r.headers.get("content-type")||"",/^image\//i);await r.body?.cancel();}
  return JSON.stringify({verified:true,meals:d.items.length,matches:actual.map(x=>x.date),expected:expected.length});
 });
 await check(base,"NEIS timetable Hanbom pin",async()=>{
  const d=await json(base,"/api/neis/timetable?date="+date+"&grade=3&className=1");assert.equal(d.school_code,"7531327");assert.equal(d.school,"한봄고등학교");assert.ok(d.items.every(x=>x.date===date&&String(x.grade)==="3"&&String(x.class_name)==="1"));return "periods="+d.items.length;
 });
 await check(base,"RSS notice",async()=>{const d=await json(base,"/api/feed?category=notice&limit=1");assert.ok(Array.isArray(d.items));return "count="+d.items.length;});
 await check(base,"MCP initialize",async()=>{const d=await rpc(base,"initialize",{protocolVersion:"2025-11-25",capabilities:{},clientInfo:{name:"hanbom-postdeploy",version:"1"}});assert.equal(d.serverInfo.name,"hanbom-rss-mcp");});
 await check(base,"MCP tools/list",async()=>{const d=await rpc(base,"tools/list",{});assert.equal(d.tools.length,78);assert.equal(new Set(d.tools.map(t=>t.name)).size,78);});
}
console.log("LIVE_SUMMARY "+JSON.stringify({checks:hosts.length*(routes.length+13),failures}));
if(failures)process.exitCode=1;
