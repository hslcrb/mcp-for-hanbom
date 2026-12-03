import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {mealCard} from "../lib/meal-gallery.mjs";
import {dispatch,isProtocolPath} from "../lib/worker-routing.mjs";
test("Next routes retain the existing protocol handler, hosts and query parameters",async()=>{
 const legacy={fetch:(r,e,c)=>({handler:"legacy",url:r.url,method:r.method,env:e,ctx:c})},next={fetch:r=>({handler:"next",url:r.url})};
 for(const host of ["data.hanbom.rhee.life","mcp.hanbom.rhee.life"]){
  for(const path of ["/api/neis/meals?date=2026-12-03","/api/posts?shard=0","/mcp","/health","/assets/logos/chatgpt.svg"]){const r=new Request("https://"+host+path,{method:path==="/mcp"?"POST":"GET"});const result=await dispatch(next,legacy,r,{secret:"test"},{marker:true});assert.equal(result.handler,"legacy");assert.equal(result.url,r.url);assert.equal(result.method,r.method);}
  for(const path of ["/","/neis","/universities","/mcp-setup","/index.html","/_next/static/test.js"]){const result=await dispatch(next,legacy,new Request("https://"+host+path),{},{});assert.equal(result.handler,"next");if(path==="/index.html")assert.equal(new URL(result.url).pathname,"/");}
 }
 assert.equal(isProtocolPath("/mcp-setup"),false);
});
test("meal poster adapter preserves source data and strips display-only allergy markers",()=>{
 const item={date:"2026-01-19",meal_type:"중식",dishes:["클로렐라밥 (1.2.)","소갈비찜 (5.6.10.)","배추김치 (9.)","아이스망고"],calories:"910 Kcal"};
 const before=JSON.stringify(item);
 const card=mealCard(item,0);
 assert.equal(card.title,"소갈비찜");assert.equal(card.weekday,"월요일");assert.equal(card.day,"19");
 assert.deepEqual(card.sideDishes,["클로렐라밥","배추김치","아이스망고"]);
 assert.equal(JSON.stringify(item),before);assert.equal(card.photo,null);
 assert.notEqual(card.palette,mealCard(item,1).palette);
});
test("all browser pages use dynamic App Router pages and retain the original gallery component without using it for meals",()=>{
 for(const p of ["app/page.jsx","app/neis/page.jsx","app/universities/page.jsx","app/mcp-setup/page.jsx"])assert.match(readFileSync(new URL("../"+p,import.meta.url),"utf8"),/dynamic="force-dynamic"/);
 const gallery=readFileSync(new URL("../components/ui/fan-gallery.tsx",import.meta.url),"utf8");
 assert.match(gallery,/wrapDist/);assert.match(gallery,/useMotionValueEvent/);assert.match(gallery,/bg-white py-20 md:py-28/);
 const wrapper=readFileSync(new URL("../components/meal-gallery.jsx",import.meta.url),"utf8");
 assert.match(wrapper,/className="meal-carousel"/);assert.doesNotMatch(wrapper,/<FanGallery/);assert.match(wrapper,/if\(!pending&&!items\?\.length\)/);
});
