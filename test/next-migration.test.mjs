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
test("meal adapter preserves all dishes and calories and escapes SVG inputs",()=>{
 const item={date:"2026-12-03",meal_type:"중식",dishes:["김치 (9)","<script>alert(1)</script>","A & B"],calories:"910 Kcal"};
 const card=mealCard(item,0);
 assert.deepEqual(card.tags,[...item.dishes,item.calories]);assert.equal(card.label,"2026.12.03 · 중식");
 const xml=decodeURIComponent(card.src.split(",")[1]);assert.match(xml,/&lt;script&gt;/);assert.doesNotMatch(xml,/<script>/);assert.match(xml,/A &amp; B/);
 assert.notEqual(card.src,mealCard(item,1).src);
});
test("all browser pages use dynamic App Router pages and the original gallery component",()=>{
 for(const p of ["app/page.jsx","app/neis/page.jsx","app/universities/page.jsx","app/mcp-setup/page.jsx"])assert.match(readFileSync(new URL("../"+p,import.meta.url),"utf8"),/dynamic="force-dynamic"/);
 const gallery=readFileSync(new URL("../components/ui/fan-gallery.tsx",import.meta.url),"utf8");
 assert.match(gallery,/wrapDist/);assert.match(gallery,/useMotionValueEvent/);assert.match(gallery,/bg-white py-20 md:py-28/);
 const wrapper=readFileSync(new URL("../components/meal-gallery.jsx",import.meta.url),"utf8");
 assert.match(wrapper,/<FanGallery/);assert.match(wrapper,/if\(!items\?\.length\)/);
});
