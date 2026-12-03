/**
 * Durable read-through cache for normalized public data.
 * L1 is the local Cloudflare Cache API; L2 is HANBOM_DATA_CACHE (Workers KV).
 * Never pass authentication keys, credential-bearing URLs, raw HTML or raw API bodies.
 * KV is eventually consistent: the short edge retry guard is not a distributed lock.
 */
const VERSION="v1";
const SECOND=1000,MINUTE=60,HOUR=3600,DAY=86400;
const EDGE_MAX=6*HOUR,RETRY=120,MAX_BYTES=2000000;
export const PUBLIC_CACHE_BINDING="HANBOM_DATA_CACHE";
export const publicKey=(namespace,scope)=>namespace+"/"+scope;
export const civilToday=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
export function monthSpans(from,to){
 const spans=[];
 let cursor=from.slice(0,7)+"-01";
 while(cursor<=to){
  const [y,m]=cursor.split("-").map(Number);
  const last=new Date(Date.UTC(y,m,0)).toISOString().slice(0,10);
  spans.push({from:cursor,to:last});
  cursor=new Date(Date.UTC(y,m,1)).toISOString().slice(0,10);
 }
 return spans;
}
export function publicCachePolicy(kind,data,{from="",to="",day=civilToday()}={}){
 const past=Boolean(to&&to<day),future=Boolean(from&&from>day);
 const empty=Array.isArray(data?.items)&&data.items.length===0;
 if(kind==="meal-month"||kind==="calendar-month"){
  return {fresh:empty?(past?DAY:HOUR):past?7*DAY:future?6*HOUR:kind==="meal-month"?12*HOUR:6*HOUR,retain:past?180*DAY:30*DAY};
 }
 if(kind==="meal-photos"){
  const recent=new Date(Date.parse(day+"T00:00:00Z")-14*DAY*SECOND).toISOString().slice(0,10);
  const published=data?.photos?.some(x=>x.photo_status==="published");
  return {fresh:to<recent?(published?7*DAY:DAY):past&&published?DAY:future?4*HOUR:2*HOUR,retain:to<recent?180*DAY:30*DAY};
 }
 if(kind==="school")return {fresh:empty?HOUR:7*DAY,retain:30*DAY};
 if(kind==="timetable")return {fresh:empty?15*MINUTE:past?3*DAY:HOUR,retain:7*DAY};
 if(kind==="university")return {fresh:empty?HOUR:DAY,retain:30*DAY};
 if(kind==="rss")return {fresh:10*MINUTE,retain:6*HOUR};
 throw Error("UNKNOWN_PUBLIC_CACHE_POLICY");
}
function validEnvelope(entry,key,now){
 return entry?.version===VERSION&&entry.key===key&&Number.isFinite(entry.storedAt)&&Number.isFinite(entry.freshUntil)&&Number.isFinite(entry.retainUntil)&&entry.storedAt<=entry.freshUntil&&entry.freshUntil<=entry.retainUntil&&entry.retainUntil>now&&entry.data&&typeof entry.data==="object";
}
const cacheRequest=key=>new Request("https://hanbom-cache.invalid/public-data/"+VERSION+"/"+encodeURIComponent(key));
function info(entry,status,tier){
 return {status,tier,fetched_at:new Date(entry.storedAt).toISOString(),fresh_until:new Date(entry.freshUntil).toISOString(),stale:status==="stale"};
}
function originResult(data,at,policy){
 const fresh=policy?.fresh||0;
 return {data,info:{status:"miss",tier:"origin",fetched_at:new Date(at).toISOString(),fresh_until:new Date(at+fresh*SECOND).toISOString(),stale:false}};
}
function usable(data){return data&&typeof data==="object"&&!data.partial&&!data.error&&!data.failed_feeds?.length;}
export async function readPublicData(key,{
 kind,load,env,ctx,scope={},cache=globalThis.caches?.default,kv=env?.[PUBLIC_CACHE_BINDING],
 now=()=>Date.now(),accept=usable,policy=data=>publicCachePolicy(kind,data,scope)
}){
 const storageKey=VERSION+"/"+key;
 const request=cacheRequest(key);
 const at=now();
 let entry,tier;
 async function writeEdge(value,seconds){
  if(!cache||seconds<1)return;
  try{await cache.put(request,new Response(JSON.stringify(value),{headers:{"content-type":"application/json","cache-control":"public, max-age="+Math.floor(seconds)}}));}catch{}
 }
 if(cache)try{
  const r=await cache.match(request);
  if(r){const candidate=await r.json();if(validEnvelope(candidate,key,at)&&accept(candidate.data)){entry=candidate;tier="edge";}}
 }catch{}
 if(!entry&&kv)try{
  const candidate=await kv.get(storageKey,"json");
  if(validEnvelope(candidate,key,at)&&accept(candidate.data)){entry=candidate;tier="kv";}
 }catch{}
 const remaining=value=>Math.max(0,Math.floor((value.freshUntil-now())/SECOND));
 if(entry&&at<entry.freshUntil){
  if(tier==="kv"){
   const task=writeEdge(entry,Math.min(EDGE_MAX,remaining(entry)));
   if(ctx?.waitUntil)ctx.waitUntil(task);else await task;
  }
  return {data:entry.data,info:info(entry,"hit",tier)};
 }
 async function refresh(){
  const data=await load(),storedAt=now(),p=policy(data);
  if(!accept(data)){
   if(entry)return {data:entry.data,info:info(entry,"stale",tier)};
   return originResult(data,storedAt,{fresh:0});
  }
  const record={version:VERSION,key,storedAt,freshUntil:storedAt+p.fresh*SECOND,retainUntil:storedAt+p.retain*SECOND,data};
  const serialized=JSON.stringify(record);
  if(new TextEncoder().encode(serialized).byteLength<=MAX_BYTES){
   // Complete writes before returning a cold miss; avoid a repeat miss on the next request.
   await Promise.all([
    writeEdge(record,Math.min(EDGE_MAX,p.fresh)),
    kv?Promise.resolve().then(()=>kv.put(storageKey,serialized,{expirationTtl:Math.max(60,p.retain)})).catch(()=>{}):Promise.resolve()
   ]);
  }
  return originResult(data,storedAt,p);
 }
 if(entry&&ctx?.waitUntil){
  // A stale edge entry suppresses retry storms in this location for a short period.
  // A cold location can still race; never share Worker I/O promises across requests.
  if(!(entry.retryAfter>at)){
   const task=(async()=>{
    await writeEdge({...entry,retryAfter:at+RETRY*SECOND},Math.min(RETRY,Math.max(0,Math.floor((entry.retainUntil-at)/SECOND))));
    try{await refresh();}catch{}
   })();
   ctx.waitUntil(task);
  }
  return {data:entry.data,info:info(entry,"stale",tier)};
 }
 try{return await refresh();}
 catch(error){if(entry)return {data:entry.data,info:info(entry,"stale",tier)};throw error;}
}
export function withCacheInfo(result){
 return {...result.data,cached:result.info.status!=="miss",stale:result.info.stale,cache_info:result.info};
}
export function browserCacheControl(data,maxAge=300){
 if(!data||data.error||data.partial||data.stale||data.photo_stale||data.cache_info?.stale||data.failed_sources?.length||data.failed_feeds?.length)return "no-store";
 const age=Array.isArray(data.items)&&data.items.length===0?Math.min(60,maxAge):maxAge;
 return "private, max-age="+age;
}
