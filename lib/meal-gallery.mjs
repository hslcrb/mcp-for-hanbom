// The upstream FanGallery accepts only image URLs, labels and tags.
import {FONT_FAMILY} from "../ui/typography.mjs";
const escapeXml=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
const arr=value=>Array.isArray(value)?value.map(String):[];
export function mealLabel(item){return String(item.date||"날짜 정보 없음").replaceAll("-",".")+" · "+(item.meal_type||"급식");}
export function mealCard(item,index=0){
 const dishes=arr(item.dishes), label=mealLabel(item);
 const rows=dishes.length?dishes:["식단 내용이 없습니다."];
 const spacing=Math.min(43,Math.floor(330/rows.length));
 const text=rows.map((dish,i)=>{
  const shortened=Array.from(dish).slice(0,28).join("")+(Array.from(dish).length>28?"…":"");
  return '<text x="28" y="'+(128+i*spacing)+'" font-size="'+Math.min(23,Math.max(12,spacing-7))+'" fill="#182332">'+escapeXml(shortened)+'</text>';
 }).join("");
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="420" height="544" viewBox="0 0 420 544"><rect width="420" height="544" fill="#f6f4ef"/><rect x="0" y="0" width="420" height="8" fill="#0b1424"/><g font-family="'+escapeXml(FONT_FAMILY)+'"><text x="28" y="43" font-size="14" letter-spacing="2" fill="#666">HANBOM / NEIS</text><text x="28" y="78" font-size="27" font-weight="700" fill="#0b1424">'+escapeXml(label)+'</text><path d="M28 95H392" stroke="#d5d1c8"/>'+text+'<path d="M28 486H392" stroke="#d5d1c8"/><text x="28" y="516" font-size="20" fill="#465365">'+escapeXml(item.calories||"공식 급식 식단")+'</text></g><!-- '+index+' --></svg>';
 return {src:"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg),label,tags:[...rows,...(item.calories?[String(item.calories)]:[])]};
}

/** SVG image fonts are isolated from the page; Canvas uses the page FontFaceSet. */
export async function loadMealFonts(items,doc=globalThis.document){
 if(!doc?.fonts?.load)return false;
 const chars=Array.from(new Set(["HANBOM / NEIS 공식 급식 식단 식단 내용이 없습니다. …",...items.flatMap(item=>[mealLabel(item),...(item.dishes||[]),item.calories||""])].join(""))).join("");
 try{
  const faces=await Promise.all([400,700].map(w=>doc.fonts.load(w+' 23px "Pretendard GOV Variable"',chars)));
  return faces.every(group=>group.length>0&&group.every(f=>f.status==="loaded"));
 }catch{return false;}
}
export function renderMealCard(item,index=0,doc=globalThis.document){
 const fallback=mealCard(item,index);
 if(!doc?.createElement)return fallback;
 try{
  const canvas=doc.createElement("canvas");canvas.width=840;canvas.height=1088;
  const ctx=canvas.getContext("2d");if(!ctx)return fallback;
  ctx.scale(2,2);ctx.fillStyle="#f6f4ef";ctx.fillRect(0,0,420,544);
  ctx.fillStyle="#0b1424";ctx.fillRect(0,0,420,8);
  function text(value,x,y,size,color,weight=400){
   ctx.font=weight+" "+size+"px "+FONT_FAMILY;
   ctx.fillStyle=color;ctx.textBaseline="alphabetic";ctx.fillText(String(value),x,y,364);
  }
  function line(y){ctx.strokeStyle="#d5d1c8";ctx.beginPath();ctx.moveTo(28,y);ctx.lineTo(392,y);ctx.stroke();}
  text("HANBOM / NEIS",28,43,14,"#666");
  text(mealLabel(item),28,78,27,"#0b1424",700);line(95);
  const dishes=arr(item.dishes),rows=dishes.length?dishes:["식단 내용이 없습니다."],spacing=Math.min(43,Math.floor(330/rows.length));
  rows.forEach((dish,i)=>{const letters=Array.from(dish);text(letters.slice(0,28).join("")+(letters.length>28?"…":""),28,128+i*spacing,Math.min(23,Math.max(12,spacing-7)),"#182332");});
  line(486);text(item.calories||"공식 급식 식단",28,516,20,"#465365");
  const image=canvas.toDataURL("image/png");
  return image.startsWith("data:image/png;")?{...fallback,src:image+"#meal-"+index}:fallback;
 }catch{return fallback;}
}
