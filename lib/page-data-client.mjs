/**
 * In-memory, same-origin public GET broker. Browser components only.
 * Foreground takes queued priority; at most one of three active jobs is speculative.
 * Each caller owns its cancellation; shared work stops when its last caller leaves.
 */
export function createPageDataClient({fetcher=(...args)=>fetch(...args),now=()=>Date.now(),maxActive=3,maxBackground=1,maxEntries=32,timeoutMs=25000,maxStaleMs=3600000}={}){
 const entries=new Map(),jobs=new Map(),queue=[];
 let active=0,backgroundActive=0;
 function keyOf(input){
  const u=new URL(input,"https://page-data.invalid");
  if(u.origin!=="https://page-data.invalid"||!u.pathname.startsWith("/api/")||u.hash)throw Error("INVALID_DATA_URL");
  u.searchParams.sort();return u.pathname+u.search;
 }
 function ttl(key,data){
  if(data?.partial||data?.stale||data?.photo_stale||data?.failed_sources?.length||data?.failed_feeds?.length)return 15000;
  if(key.startsWith("/api/neis/school")||key.startsWith("/api/university/meta"))return 600000;
  if(key.startsWith("/api/posts"))return 60000;
  if(key.startsWith("/api/neis/meals"))return 900000;
  if(key.startsWith("/api/university/query"))return 600000;
  if(key.startsWith("/api/neis/today"))return 180000;
  return 120000;
 }
 function read(input){
  const key=keyOf(input),entry=entries.get(key);
  if(!entry)return undefined;
  if(now()>Math.max(entry.at+maxStaleMs,entry.expires)){entries.delete(key);return undefined;}
  entries.delete(key);entries.set(key,entry);
  return {data:entry.data,fresh:now()<entry.expires,at:entry.at};
 }
 function save(key,data){
  const at=now();entries.delete(key);entries.set(key,{data,at,expires:at+ttl(key,data)});
  while(entries.size>maxEntries)entries.delete(entries.keys().next().value);
 }
 function prime(input,data){
  const key=keyOf(input);
  if(!data||jobs.has(key)||read(key)?.fresh)return false;
  save(key,data);return true;
 }
 function removeQueued(job){const i=queue.indexOf(job);if(i!==-1)queue.splice(i,1);}
 function abortError(){const e=new Error("ABORTED");e.name="AbortError";return e;}
 function cancel(job){
  if(job.subscribers.size)return;
  removeQueued(job);
  if(jobs.get(job.key)===job)jobs.delete(job.key);
  if(job.started)job.controller.abort();
  drain();
 }
 function settle(job,error,data){
  if(jobs.get(job.key)===job)jobs.delete(job.key);
  for(const sub of job.subscribers){
   sub.signal?.removeEventListener("abort",sub.abort);
   if(error)sub.reject(error);else sub.resolve(data);
  }
  job.subscribers.clear();
 }
 function start(job){
  job.started=true;job.startedBackground=job.background;active++;
  if(job.startedBackground)backgroundActive++;
  const timeout=setTimeout(()=>job.controller.abort(),timeoutMs);
  Promise.resolve().then(async()=>{
   if(job.controller.signal.aborted)throw abortError();
   const response=await fetcher(job.key,{cache:job.force?"reload":"default",credentials:"same-origin",headers:{accept:"application/json"},signal:job.controller.signal,priority:job.startedBackground?"low":"high"});
   const data=await response.json();
   if(!response.ok)throw Error(data?.error||"DATA_UNAVAILABLE");
   if(!data||typeof data!=="object"||Array.isArray(data))throw Error("INVALID_DATA_RESPONSE");
   if(job.controller.signal.aborted)throw abortError();
   if(jobs.get(job.key)===job)save(job.key,data);
   settle(job,null,data);
  }).catch(error=>settle(job,error)).finally(()=>{
   clearTimeout(timeout);active--;if(job.startedBackground)backgroundActive--;drain();
  });
 }
 function drain(){
  while(active<maxActive){
   const foreground=queue.findIndex(job=>!job.background);
   const index=foreground>=0?foreground:backgroundActive<maxBackground?queue.findIndex(job=>job.background):-1;
   if(index<0)return;
   const [job]=queue.splice(index,1);
   if(job.subscribers.size)start(job);
  }
 }
 function load(input,{signal,force=false,background=false}={}){
  const key=keyOf(input);
  if(signal?.aborted)return Promise.reject(abortError());
  const hit=read(key);
  if(!force&&hit?.fresh)return Promise.resolve(hit.data);
  let job=jobs.get(key);
  if(!job){
   job={key,background,force,started:false,controller:new AbortController(),subscribers:new Set()};
   jobs.set(key,job);queue.push(job);
  }else if(!background)job.background=false;
  const promise=new Promise((resolve,reject)=>{
   const sub={resolve,reject,signal,abort:null};
   sub.abort=()=>{if(!job.subscribers.delete(sub))return;signal?.removeEventListener("abort",sub.abort);reject(abortError());cancel(job);};
   job.subscribers.add(sub);signal?.addEventListener("abort",sub.abort,{once:true});
  });
  drain();return promise;
 }
 return {read,load,prime};
}
export const pageData=createPageDataClient();

/** Run speculative reads only after the page has had a chance to paint. */
export function afterPagePaint(callback){
 let first=0,second=0,idle=0,timer=0,stopped=false;
 const run=()=>{if(!stopped&&!document.hidden&&!navigator.connection?.saveData&&!/^(slow-)?2g$/.test(navigator.connection?.effectiveType||""))callback();};
 first=requestAnimationFrame(()=>{second=requestAnimationFrame(()=>{
  if(typeof requestIdleCallback==="function")idle=requestIdleCallback(run,{timeout:1200});
  else timer=setTimeout(run,0);
 });});
 return ()=>{stopped=true;cancelAnimationFrame(first);cancelAnimationFrame(second);if(idle&&typeof cancelIdleCallback==="function")cancelIdleCallback(idle);clearTimeout(timer);};
}
