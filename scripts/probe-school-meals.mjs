/** A bounded read of the official public meal page; never use NEIS credentials here.
 * Prints only public form field names, relevant script lines and meal image paths.
 * Diagnostic, not a substitute for the actual school portal contract.
 */
export async function probeSchoolMeals(){
 const url="https://hanbom-h.goesw.kr/hanbom-h/ad/fm/foodmenu/selectFoodMenuView.do?mi=17347";
 try{
  const r=await fetch(url,{redirect:"manual",signal:AbortSignal.timeout(15000),headers:{accept:"text/html"}});
  if(!r.ok){console.log("SCHOOL_MEAL_PROBE_HTTP",r.status);return;}
  const html=await r.text();if(html.length>2000000){console.log("SCHOOL_MEAL_PROBE_TOO_LARGE");return;}
  const relevant=html.split(/\r?\n/).map(x=>x.trim()).filter(x=>/selectFoodMenu|searchDate|mealDate|foodDate|srchDate|prevDate|nextDate|foodMenu|meal_icon\.png|img_[\da-f-]+\.(?:jpg|jpeg|png)/i.test(x)).map(x=>x.slice(0,500)).slice(-65);
  const inputs=[...html.matchAll(/<input\b[^>]*>/gi)].map(x=>x[0]).map(x=>({name:x.match(/\bname\s*=\s*["']([^"']+)["']/i)?.[1],id:x.match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1]})).filter(x=>/date|food|meal|week|ymd/i.test((x.name||"")+" "+(x.id||"")));
  console.log("SCHOOL_MEAL_PROBE",JSON.stringify({status:r.status,inputs,lines:relevant}));
 }catch(e){console.log("SCHOOL_MEAL_PROBE_UNAVAILABLE",e?.name||"Error");}
}
