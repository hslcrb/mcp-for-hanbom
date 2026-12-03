import test from "node:test";
import assert from "node:assert/strict";
import {officialPhotoUrl,parseSchoolMealPhotos,loadSchoolMealPhotos,enrichSchoolMealPhotos,SCHOOL_MEAL_PAGE,SCHOOL_PHOTO_ORIGIN} from "../lib/school-meal-photos.mjs";
import {shiftDate} from "../lib/neis-dates.mjs";

const week="2026-11-29",today="2026-12-03";
const img="/upload/common/fm/images/hanbom-h/img_abcdef12-3456-7890.jpg";
const placeholder='<img src="/images/ad/fm/meal_icon.png">';
const fixture=(from=week)=>'<table><caption>주간식단안내</caption><thead><tr><th>구분</th>'+Array.from({length:7},(_,i)=>'<th><span>요일</span><br>'+shiftDate(from,i)+'</th>').join("")+'</tr></thead><tbody><tr><th>중식</th><td></td><td>'+placeholder+'</td><td><p class="fm_img"><img class="img" src="'+img+'"></p></td><td><img src="https://example.org/img_abcdef.jpg"></td><td>'+placeholder+'</td><td></td><td></td></tr><tr><th>석식</th><td></td><td></td><td>'+placeholder+'</td><td></td><td></td><td></td><td></td></tr></tbody></table>';
const response=html=>new Response(html,{headers:{"content-type":"text/html; charset=UTF-8"}});
test("only the Hanbom meal-image path is allowed",()=>{
 assert.equal(officialPhotoUrl(img),SCHOOL_PHOTO_ORIGIN+img);
 for(const s of ["/images/ad/fm/meal_icon.png","/upload/hanbom-h/subImg/img_abcdef.jpg","/upload/common/fm/images/other/img_abcdef.jpg","https://evil.example"+img,"http://hanbom-h.goesw.kr"+img,img+"?x=1","javascript:alert(1)",img.replace("img_","%69mg_")])assert.equal(officialPhotoUrl(s),null,s);
});
test("dated header determines photo date and meal type; unrelated image is rejected",()=>{
 const result=parseSchoolMealPhotos(fixture(),week);
 assert.equal(result.status,"ok");
 assert.equal(result.photos.find(x=>x.date==="2026-12-01"&&x.meal_code==="2").photo_url,SCHOOL_PHOTO_ORIGIN+img);
 assert.equal(result.photos.find(x=>x.date==="2026-12-01"&&x.meal_code==="3").photo_url,null);
 assert.equal(result.photos.find(x=>x.date==="2026-11-30"&&x.meal_code==="2").photo_status,"not_published");
 assert.equal(result.photos.find(x=>x.date==="2026-12-02"&&x.meal_code==="2").photo_status,"unavailable");
 assert.equal(parseSchoolMealPhotos(fixture("2026-11-22"),week).status,"unavailable");
});
test("photo enrichment preserves source dishes, type and date, without an API key",async()=>{
 const calls=[];
 const fetcher=async(u,init)=>{calls.push({u,init});return response(fixture(init.body?.get("schDt")||week));};
 const data={school_code:"7531327",items:[{date:"2026-12-01",meal_code:"2",dishes:["밥"]},{date:"2026-12-01",meal_code:"3",dishes:["국"]},{date:"2026-11-24",meal_code:"2",dishes:["떡"]}]};
 const result=await enrichSchoolMealPhotos(data,{day:today,fetcher,cache:null});
 assert.equal(calls.length,2);assert.equal(calls[0].u,SCHOOL_MEAL_PAGE);assert.equal(calls[0].init.redirect,"manual");
 const historical=calls.find(x=>x.init.method==="POST");assert.equal(historical.u,SCHOOL_MEAL_PAGE);assert.equal(historical.init.body.get("schDt"),"2026-11-22");assert.equal(historical.init.body.get("schSysId"),"hanbom-h");assert.equal(historical.init.body.has("KEY"),false);
 assert.equal(result.items[0].photo_url,SCHOOL_PHOTO_ORIGIN+img);
 assert.equal(result.items[1].photo_url,null);assert.equal(result.items[2].photo_url,SCHOOL_PHOTO_ORIGIN+img);
 assert.deepEqual(result.items.map(x=>x.dishes),data.items.map(x=>x.dishes));
 assert.equal(data.items[0].photo_url,undefined);
});
test("portal failures and wrong dates never suppress the official NEIS text",async()=>{
 for(const fetcher of [async()=>{throw Error("offline");},async()=>new Response("",{status:302,headers:{location:"https://evil.example"}}),async()=>response(fixture("2026-11-22"))]){
  const result=await enrichSchoolMealPhotos({items:[{date:today,meal_code:"2",dishes:["밥"]}]},{day:today,fetcher,cache:null});
  assert.equal(result.items[0].photo_url,null);assert.equal(result.items[0].photo_status,"unavailable");assert.deepEqual(result.items[0].dishes,["밥"]);
 }
});
test("verified week is cached separately from the NEIS response",async()=>{
 let stored,requests=0;const cache={async match(){return stored?.clone();},async put(key,value){assert.ok(decodeURIComponent(key.url).endsWith(week));stored=value.clone();}};
 const fetcher=async()=>{requests++;return response(fixture());};
 await loadSchoolMealPhotos(week,{day:today,cache,fetcher});await loadSchoolMealPhotos(week,{day:today,cache,fetcher});assert.equal(requests,1);
});

test("historical date mismatch is rejected even when the current page contains photos",async()=>{
 const result=await loadSchoolMealPhotos("2026-11-22",{day:today,cache:null,fetcher:async()=>response(fixture())});
 assert.equal(result.status,"unavailable");assert.deepEqual(result.photos,[]);
});
test("monthly photo enrichment batches distinct weeks and preserves every meal",async()=>{
 const froms=["2026-11-01","2026-11-08","2026-11-15","2026-11-22","2026-11-29"];
 const items=froms.flatMap(from=>[2,3].map(n=>({date:shiftDate(from,n),meal_code:"2",dishes:["밥"]})));let active=0,peak=0,calls=0;
 const result=await enrichSchoolMealPhotos({items},{day:today,cache:null,fetcher:async(u,init)=>{calls++;active++;peak=Math.max(peak,active);await Promise.resolve();active--;return response(fixture(init.body?.get("schDt")||week));}});
 assert.equal(calls,5);assert.ok(peak<=3);assert.equal(result.items.length,10);assert.equal(result.items.filter(x=>x.photo_url).length,5);
});
