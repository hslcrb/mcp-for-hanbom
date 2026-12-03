import {schoolWeek,shiftDate} from "./neis-dates.mjs";

/** Public school website, separate from the NEIS secret-bearing API. */
export const SCHOOL_MEAL_PAGE="https://hanbom-h.goesw.kr/hanbom-h/ad/fm/foodmenu/selectFoodMenuView.do?mi=17347";
export const SCHOOL_PHOTO_ORIGIN="https://hanbom-h.goesw.kr";
export const SCHOOL_PHOTO_PREFIX="/upload/common/fm/images/hanbom-h/";
const PHOTO_PATH=/^\/upload\/common\/fm\/images\/hanbom-h\/img_[a-f0-9-]+\.(?:jpg|jpeg|png|webp)$/i;
const MEAL_CODES={"조식":"1","중식":"2","석식":"3"};
const CACHE_TTL=300;
const MAX_HTML=2000000;
const kst=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const text=html=>String(html).replace(/<[^>]*>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/\s+/g," ").trim();
const attr=(html,name)=>html.match(new RegExp("\\b"+name+"\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))","i"))?.slice(1).find(x=>x!==undefined)||"";
const cells=row=>[...row.matchAll(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)].map(m=>({type:m[1].toLowerCase(),html:m[2],text:text(m[2])}));

/** Allow only the actual school meal image namespace; never placeholder or unrelated uploads. */
export function officialPhotoUrl(raw){
 if(!raw||/[\s\\%]/.test(raw))return null;
 try{
  const u=new URL(raw,SCHOOL_MEAL_PAGE);
  return u.origin===SCHOOL_PHOTO_ORIGIN&&!u.username&&!u.password&&!u.search&&!u.hash&&PHOTO_PATH.test(u.pathname)?u.href:null;
 }catch{return null;}
}

/** The portal's weekly table has seven dated column headers and meal-type rows.
 * Refuse a wrong-week response instead of associating photos by positional guesses.
 */
export function parseSchoolMealPhotos(html,expectedStart){
 const expected=Array.from({length:7},(_,i)=>shiftDate(expectedStart,i));
 for(const table of String(html).matchAll(/<table\b[^>]*>([\s\S]*?)<\/table\s*>/gi)){
  const rows=[...table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr\s*>/gi)].map(m=>cells(m[1]));
  const header=rows.find(row=>row.length===8&&row.slice(1).every((c,i)=>c.type==="th"&&c.text.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0]===expected[i]));
  if(!header)continue;
  const photos=[];
  const seen=new Set();
  for(const row of rows){
   if(row.length!==8)continue;
   const code=MEAL_CODES[row[0].text.replace(/\s/g,"")];
   if(!code||seen.has(code))continue;
   seen.add(code);
   for(let i=0;i<7;i++){
    const cell=row[i+1];
    const imgs=[...cell.html.matchAll(/<img\b[^>]*>/gi)].map(m=>attr(m[0],"src")).filter(Boolean);
    const urls=imgs.map(officialPhotoUrl).filter(Boolean);
    const status=urls.length===1?"published":imgs.some(x=>/\/meal_icon\.png(?:$|\?)/i.test(x))||!imgs.length?"not_published":"unavailable";
    photos.push({date:expected[i],meal_code:code,photo_url:status==="published"?urls[0]:null,photo_status:status});
   }
  }
  // A verified dated table can be empty during holidays.
  return {status:"ok",from:expectedStart,to:expected[6],photos};
 }
 return {status:"unavailable",from:expectedStart,to:expected[6],photos:[]};
}

async function readHtml(response){
 if(!response.ok||response.status!==200||!/(?:text\/html|application\/xhtml\+xml)/i.test(response.headers.get("content-type")||""))throw Error("school response");
 const length=Number(response.headers.get("content-length"));
 if(length>MAX_HTML)throw Error("school response size");
 const reader=response.body?.getReader();
 if(!reader)throw Error("school response body");
 const decoder=new TextDecoder();let bytes=0,html="";
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_HTML){await reader.cancel();throw Error("school response size");}html+=decoder.decode(value,{stream:true});}
  return html+decoder.decode();
 }finally{reader.releaseLock();}
}
const validDay=value=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+"T00:00:00Z"))&&new Date(value+"T00:00:00Z").toISOString().slice(0,10)===value;
/** The public school's detailForm submits schDt/restSeq/schSysId to selectFoodMenuView.do.
 * Only the fixed Hanbom school read endpoint is used; no session token or API key. */
export async function fetchSchoolMealPage({from,day=kst(),fetcher=globalThis.fetch}={}){
 if(from!==undefined&&(!validDay(from)||schoolWeek(from).from!==from))throw Error("school week");
 const historical=from!==undefined&&from!==schoolWeek(day).from;
 const init={method:historical?"POST":"GET",redirect:"manual",signal:AbortSignal.timeout(6000),headers:{accept:"text/html"}};
 if(historical){init.body=new URLSearchParams({schDt:from,restSeq:"",schSysId:"hanbom-h"});init.headers["content-type"]="application/x-www-form-urlencoded;charset=UTF-8";}
 const r=await fetcher(SCHOOL_MEAL_PAGE,init);
 return readHtml(r);
}
const unavailable=from=>({status:"unavailable",from,to:shiftDate(from,6),photos:[]});

/** Cache each verified school week independently, including historical weeks. */
export async function loadSchoolMealPhotos(from,{fetcher=globalThis.fetch,day=kst(),cache=globalThis.caches?.default,ctx}={}){
 if(!validDay(from)||schoolWeek(from).from!==from)throw Error("school week");
 const key=new Request("https://hanbom-cache.invalid/school-meal-photos/v2/"+from);
 if(cache)try{const hit=await cache.match(key);if(hit){const data=await hit.json();if(data.status==="ok"&&data.from===from)return data;}}catch{}
 try{
  const data=parseSchoolMealPhotos(await fetchSchoolMealPage({from,day,fetcher}),from);
  if(data.status==="ok"&&cache){
   const write=cache.put(key,new Response(JSON.stringify(data),{headers:{"content-type":"application/json","cache-control":"public, max-age="+CACHE_TTL}})).catch(()=>{});
   if(ctx?.waitUntil)ctx.waitUntil(write);else await write;
  }
  return data;
 }catch{return unavailable(from);}
}
export async function enrichSchoolMealPhotos(data,options={}){
 if(!data?.items?.length)return {...data,photo_source:SCHOOL_MEAL_PAGE};
 const weeks=[...new Set(data.items.filter(x=>validDay(x.date)).map(x=>schoolWeek(x.date).from))];
 const pages=[];
 // At most three portal reads at once; a 31-day NEIS range spans at most six weeks.
 for(let i=0;i<weeks.length;i+=3)pages.push(...await Promise.all(weeks.slice(i,i+3).map(from=>loadSchoolMealPhotos(from,options))));
 const map=new Map(pages.flatMap(p=>p.photos.map(x=>[x.date+"|"+x.meal_code,x])));
 return {...data,photo_source:SCHOOL_MEAL_PAGE,items:data.items.map(item=>{
  const photo=map.get(item.date+"|"+String(item.meal_code));
  return {...item,photo_url:photo?.photo_url||null,photo_status:photo?.photo_status||"unavailable"};
 })};
}
