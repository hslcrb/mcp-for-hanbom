// The upstream FanGallery accepts only image URLs, labels and tags.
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
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="420" height="544" viewBox="0 0 420 544"><rect width="420" height="544" fill="#f6f4ef"/><rect x="0" y="0" width="420" height="8" fill="#0b1424"/><g font-family="sans-serif"><text x="28" y="43" font-size="14" letter-spacing="2" fill="#666">HANBOM / NEIS</text><text x="28" y="78" font-size="27" font-weight="700" fill="#0b1424">'+escapeXml(label)+'</text><path d="M28 95H392" stroke="#d5d1c8"/>'+text+'<path d="M28 486H392" stroke="#d5d1c8"/><text x="28" y="516" font-size="20" fill="#465365">'+escapeXml(item.calories||"공식 급식 식단")+'</text></g><!-- '+index+' --></svg>';
 return {src:"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg),label,tags:[...rows,...(item.calories?[String(item.calories)]:[])]};
}
