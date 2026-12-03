// Display-only formatting. The official NEIS payload (including allergy codes) remains unchanged.
export function cleanDish(value){
 return String(value??"").normalize("NFKC")
  .replace(/\(\s*\d+(?:\s*[.,/·]\s*\d+)*\s*[.,/·]?\s*\)/g,"")
  .replace(/\[\s*\d+(?:\s*[.,/·]\s*\d+)*\s*[.,/·]?\s*\]/g,"")
  .replace(/^[\s*★☆※•·▪●○◆◇]+|[\s.*★☆※•·▪●○◆◇]+$/g,"")
  .replace(/\s*\*+\s*/g,"과 ")
  .replace(/\s+/g," ").trim();
}

export function mealDate(value){
 const raw=String(value??"");
 const match=raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(!match)return {weekday:"날짜 미정",day:"",full:raw};
 const date=new Date(raw+"T00:00:00Z");
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==raw)return {weekday:"날짜 미정",day:"",full:raw};
 return {weekday:["일요일","월요일","화요일","수요일","목요일","금요일","토요일"][date.getUTCDay()],day:String(Number(match[3])),full:raw};
}

export function photoSource(item){
 for(const value of [item.image_url,item.photo_url,item.imageUrl,item.photoUrl]){
  if(typeof value!=="string")continue;
  const s=value.trim();
  if(!s||/[\s\\\u0000-\u001f]/.test(s))continue;
  if(/^\/(?!\/)/.test(s)||/^https:\/\/[^/?#@]+(?:[/?#]|$)/i.test(s))return s;
 }
 return null;
}

export function mealCard(item,index=0){
 const dishes=(Array.isArray(item.dishes)?item.dishes:[]).map(cleanDish).filter(Boolean);
 const explicit=cleanDish(item.main_dish);
 const preferred=explicit?dishes.indexOf(explicit):-1;
 const protein=dishes.findIndex(d=>/갈비|불고기|제육|돈가스|돈까스|치킨|닭|오리|삼겹|수육|족발|보쌈|스테이크|탕수육|떡갈비|함박|생선|고등어|연어|장어|새우|오징어|만두|카레|짜장|자장|파스타|피자|햄버거|쌀국수|비빔밥|덮밥|볶음밥|떡볶이/.test(d)&&!/김치|샐러드|소스|드레싱|육수/.test(d));
 const other=dishes.findIndex(d=>!/밥$|죽$|국$|탕$|찌개$|김치|깍두기|단무지|피클|우유|주스|요구르트|과일|아이스|샐러드|나물|무침/.test(d));
 const mainIndex=preferred>=0?preferred:protein>=0?protein:other>=0?other:0;
 const title=dishes[mainIndex]||"급식";
 return {title,dishes,sideDishes:dishes.filter((_,i)=>i!==mainIndex),...mealDate(item.date),mealType:String(item.meal_type||"급식"),photo:photoSource(item),palette:Math.abs(index)%6};
}
