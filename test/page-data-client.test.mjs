import test from "node:test";
import assert from "node:assert/strict";
import {createPageDataClient} from "../lib/page-data-client.mjs";
import {readFileSync} from "node:fs";
const json=data=>new Response(JSON.stringify(data),{headers:{"content-type":"application/json"}});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test("identical URLs share one in-flight response and reuse a bounded TTL cache",async()=>{
 let time=0,calls=0;
 const client=createPageDataClient({now:()=>time,fetcher:async()=>json({items:[++calls]})});
 const a=client.load("/api/neis/meals?to=2&from=1"),b=client.load("/api/neis/meals?from=1&to=2");
 assert.deepEqual(await a,await b);assert.equal(calls,1);
 assert.deepEqual(await client.load("/api/neis/meals?from=1&to=2"),{items:[1]});
 time=900001;assert.equal(client.read("/api/neis/meals?from=1&to=2").fresh,false);
 assert.deepEqual(await client.load("/api/neis/meals?from=1&to=2"),{items:[2]});
 assert.deepEqual(await client.load("/api/neis/meals?from=1&to=2",{force:true}),{items:[3]});
});
test("foreground jumps queued speculation and one background job uses at most one slot",async()=>{
 const started=[],release=new Map();
 const client=createPageDataClient({maxActive:2,maxBackground:1,fetcher:url=>{started.push(url);return new Promise(resolve=>release.set(url,()=>resolve(json({url}))));}});
 const b1=client.load("/api/first",{background:true}),b2=client.load("/api/second",{background:true});
 const f1=client.load("/api/current"),f2=client.load("/api/new");
 await tick();assert.deepEqual(started,["/api/first","/api/current"]);
 release.get("/api/current")();await f1;await tick();assert.equal(started.at(-1),"/api/new");
 release.get("/api/new")();await f2;await tick();assert.equal(started.length,3);
 release.get("/api/first")();await b1;await tick();assert.equal(started.at(-1),"/api/second");
 release.get("/api/second")();await b2;
});
test("cancelled subscribers cannot abort a shared foreground request; last cancel stops upstream",async()=>{
 const a=new AbortController(),b=new AbortController(),c=new AbortController();
 let activeSignal,release;
 const client=createPageDataClient({fetcher:(url,init)=>{activeSignal=init.signal;return new Promise((resolve,reject)=>{release=()=>resolve(json({url}));init.signal.addEventListener("abort",()=>reject(new Error("cancelled")),{once:true});});}});
 const first=client.load("/api/shared",{signal:a.signal,background:true});
 const second=client.load("/api/shared",{signal:b.signal});
 await tick();a.abort();await assert.rejects(first,{name:"AbortError"});assert.equal(activeSignal.aborted,false);
 release();assert.deepEqual(await second,{url:"/api/shared"});await tick();
 const last=client.load("/api/cancel",{signal:c.signal});await tick();c.abort();await assert.rejects(last,{name:"AbortError"});assert.equal(activeSignal.aborted,true);await tick();
 assert.equal(client.read("/api/cancel"),undefined);
});
test("errors are not cached; partial data expire early; stale entries and LRU are bounded",async()=>{
 let now=0;const client=createPageDataClient({now:()=>now,maxEntries:2,fetcher:async url=>url.includes("bad")?new Response(JSON.stringify({error:"OFFLINE"}),{status:503}):json({partial:true})});
 await assert.rejects(client.load("/api/bad"),/OFFLINE/);assert.equal(client.read("/api/bad"),undefined);
 await client.load("/api/partial");now=15001;assert.equal(client.read("/api/partial").fresh,false);
 client.prime("/api/a",{items:[]});client.prime("/api/b",{items:[]});assert.equal(client.read("/api/partial"),undefined);
 now=3700000;assert.equal(client.read("/api/a"),undefined);
 assert.throws(()=>client.load("https://example.org/api/x"),/INVALID_DATA_URL/);
});
test("foreground promotion and queued cancellation never start an abandoned speculative request",async()=>{
 const c=new AbortController(),starts=[],release=new Map();
 const client=createPageDataClient({maxActive:1,fetcher:url=>{starts.push(url);return new Promise(resolve=>release.set(url,()=>resolve(json({url}))));}});
 const first=client.load("/api/current"),discard=client.load("/api/discard",{background:true,signal:c.signal}),warm=client.load("/api/warm",{background:true}),fg=client.load("/api/fg");
 const promoted=client.load("/api/warm");c.abort();await assert.rejects(discard,{name:"AbortError"});await tick();release.get("/api/current")();await first;await tick();
 assert.equal(starts.at(-1),"/api/warm");release.get("/api/warm")();await Promise.all([warm,promoted]);await tick();release.get("/api/fg")();await fg;assert.ok(!starts.includes("/api/discard"));
});
test("root warmup and dashboards reuse the broker without speculative university data queries",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 assert.match(read("app/layout.jsx"),/<PageDataWarmup\/>/);
 assert.match(read("components/page-data-warmup.jsx"),/afterPagePaint/);
 assert.match(read("components/neis-dashboard.jsx"),/startTransition/);
 assert.match(read("components/neis-dashboard.jsx"),/warmupNeisUrls/);
 assert.match(read("components/rss-dashboard.jsx"),/useDeferredValue/);
 assert.match(read("components/rss-dashboard.jsx"),/pageData\.load/);
 assert.match(read("components/university-dashboard.jsx"),/pageData\.load/);
 assert.doesNotMatch(read("components/page-data-warmup.jsx"),/\/api\/university\/query/);
});

test("normal page reads use browser cache while explicit refresh reloads the URL",async()=>{
 const modes=[],client=createPageDataClient({fetcher:async(url,init)=>{modes.push(init.cache);return json({items:[1]});}});
 await client.load("/api/neis/meals?date=2026-12-03");
 await client.load("/api/neis/meals?date=2026-12-03",{force:true});
 assert.deepEqual(modes,["default","reload"]);
});
