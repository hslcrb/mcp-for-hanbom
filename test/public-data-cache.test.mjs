import test from "node:test";
import assert from "node:assert/strict";
import {readPublicData,publicCachePolicy,monthSpans,browserCacheControl,withCacheInfo} from "../lib/public-data-cache.mjs";
function fakeKv(){
 const entries=new Map();
 return {entries,async get(k){return entries.has(k)?JSON.parse(entries.get(k)):null;},async put(k,v,options){assert.ok(options.expirationTtl>=60);entries.set(k,v);}};
}
test("calendar month boundaries include leap years and a 31-day range spanning three months",()=>{
 assert.deepEqual(monthSpans("2028-01-31","2028-03-01"),[{from:"2028-01-01",to:"2028-01-31"},{from:"2028-02-01",to:"2028-02-29"},{from:"2028-03-01",to:"2028-03-31"}]);
});
test("menu, empty month, historical photos and volatile timetable have separate freshness",()=>{
 const day="2026-12-03";
 assert.equal(publicCachePolicy("meal-month",{items:[1]},{from:"2026-12-01",to:"2026-12-31",day}).fresh,43200);
 assert.equal(publicCachePolicy("meal-month",{items:[1]},{from:"2026-11-01",to:"2026-11-30",day}).fresh,604800);
 assert.equal(publicCachePolicy("meal-month",{items:[]},{from:"2027-01-01",to:"2027-01-31",day}).fresh,3600);
 assert.equal(publicCachePolicy("meal-photos",{photos:[{photo_status:"published"}]},{from:"2026-11-29",to:"2026-12-05",day}).fresh,7200);
 assert.equal(publicCachePolicy("timetable",{items:[1]},{from:day,to:day,day}).fresh,3600);
});
test("KV persists an origin snapshot across cache clients and restores the original timestamp",async()=>{
 let time=100000,calls=0;const kv=fakeKv(),load=async()=>({items:[++calls]});
 const options={kind:"meal-month",cache:null,kv,now:()=>time,scope:{day:"2026-12-03",from:"2026-12-01",to:"2026-12-31"},load};
 const a=await readPublicData("meals/2026-12",options);time+=10000;
 const b=await readPublicData("meals/2026-12",options);
 assert.equal(calls,1);assert.equal(a.info.status,"miss");assert.equal(b.info.status,"hit");assert.equal(b.info.tier,"kv");assert.equal(a.info.fetched_at,b.info.fetched_at);assert.deepEqual(a.data,b.data);
});
test("expired data is served immediately and automatically refreshed through waitUntil",async()=>{
 let now=0,calls=0;const kv=fakeKv(),tasks=[];
 const opts={kind:"rss",kv,cache:null,now:()=>now,load:async()=>({items:[++calls]})};
 await readPublicData("test",opts);now=601000;
 const stale=await readPublicData("test",{...opts,ctx:{waitUntil(p){tasks.push(p);}}});
 assert.equal(stale.info.status,"stale");assert.deepEqual(stale.data.items,[1]);assert.equal(tasks.length,1);
 await Promise.all(tasks);
 const fresh=await readPublicData("test",opts);assert.deepEqual(fresh.data.items,[2]);assert.equal(fresh.info.status,"hit");
});
test("provider failure or partial refresh cannot replace the last complete snapshot",async()=>{
 let now=0;const kv=fakeKv(),opts={kind:"rss",cache:null,kv,now:()=>now};
 await readPublicData("test",{...opts,load:async()=>({items:[1]})});now=601000;
 for(const load of [async()=>{throw Error("offline");},async()=>({items:[2],partial:true})]){
  const r=await readPublicData("test",{...opts,load});assert.equal(r.info.status,"stale");assert.deepEqual(r.data.items,[1]);
 }
 assert.equal(kv.entries.size,1);
 now=7*3600000;
 await assert.rejects(readPublicData("test",{...opts,load:async()=>{throw Error("offline");}}),/offline/);
});
test("a cold partial result is not stored and errors never enter durable cache",async()=>{
 const kv=fakeKv(),opts={kind:"rss",cache:null,kv};
 const r=await readPublicData("test",{...opts,load:async()=>({items:[],partial:true})});assert.equal(r.data.partial,true);assert.equal(kv.entries.size,0);
 await assert.rejects(readPublicData("test",{...opts,load:async()=>{throw Error("offline");}}),/offline/);
 assert.equal(kv.entries.size,0);
});
test("cache outages fall through to the public provider and stale/partial results are not browser cached",async()=>{
 const broken={async get(){throw Error("KV read");},async put(){throw Error("KV write");}};
 const r=await readPublicData("test",{kind:"rss",cache:null,kv:broken,load:async()=>({items:[1]})});
 assert.equal(r.info.status,"miss");assert.deepEqual(withCacheInfo(r).items,[1]);
 assert.equal(browserCacheControl({items:[1]},900),"private, max-age=900");
 assert.equal(browserCacheControl({items:[]},900),"private, max-age=60");
 assert.equal(browserCacheControl({items:[1],stale:true}),"no-store");
 assert.equal(browserCacheControl({partial:true}),"no-store");
 assert.equal(browserCacheControl({photo_stale:true}),"no-store");
});

test("archived weeks without a published photo are rechecked at most daily while fresh",()=>{
 const policy=publicCachePolicy("meal-photos",{photos:[]},{from:"2026-11-01",to:"2026-11-07",day:"2026-12-03"});
 assert.equal(policy.fresh,86400);assert.equal(policy.retain,15552000);
});
