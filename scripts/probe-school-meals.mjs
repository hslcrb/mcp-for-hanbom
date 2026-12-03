/** Direct read of current and previous official school weeks, without NEIS credentials. */
import {fetchSchoolMealPage,parseSchoolMealPhotos} from "../lib/school-meal-photos.mjs";
import {schoolWeek,shiftDate} from "../lib/neis-dates.mjs";
export async function probeSchoolMeals(){
 const date=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const starts=[schoolWeek(date).from,schoolWeek(shiftDate(date,-7)).from];
 const result={};
 for(const from of starts){try{
  const page=parseSchoolMealPhotos(await fetchSchoolMealPage({from,day:date}),from);
  result[from]=page;
  console.log("SCHOOL_MEAL_PROBE",JSON.stringify({from,to:page.to,status:page.status,photos:page.photos.filter(x=>x.photo_url).map(x=>({date:x.date,meal_code:x.meal_code,url:x.photo_url}))}));
 }catch(e){result[from]=null;console.log("SCHOOL_MEAL_PROBE_UNAVAILABLE",from,e?.name||"Error");}}
 return result;
}
