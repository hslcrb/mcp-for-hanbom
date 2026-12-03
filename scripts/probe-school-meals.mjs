/** Read-only source diagnostics; no credentials or unrelated inputs are logged. */
import {fetchSchoolMealPage,parseSchoolMealPhotos} from "../lib/school-meal-photos.mjs";
import {schoolWeek} from "../lib/neis-dates.mjs";
export async function probeSchoolMeals(){
 try{
  const html=await fetchSchoolMealPage();
  const date=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const parsed=parseSchoolMealPhotos(html,schoolWeek(date).from);
  const form=html.match(/<form\b[^>]*\bid\s*=\s*["']detailForm["'][^>]*>([\s\S]*?)<\/form>/i)?.[1]||"";
  const fields=[...form.matchAll(/<input\b[^>]*>/gi)].map(m=>({name:m[0].match(/\bname\s*=\s*["']([^"']+)["']/i)?.[1],id:m[0].match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1],date:m[0].match(/\bvalue\s*=\s*["'](\d{4}-?\d{2}-?\d{2})["']/i)?.[1]}));
  const lines=html.split(/\r?\n/).map(x=>x.trim());
  const matches=lines.flatMap((x,i)=>/var url\s*=.*selectFoodMenuView\.do/i.test(x)?[i]:[]);
  const nav=matches.map(i=>lines.slice(Math.max(0,i-8),i+10).filter(x=>x.length<400)).slice(0,6);
  const tables=[...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].filter(m=>/주간식단안내/.test(m[0])||/class=["']fm_img["']/.test(m[0]));
  const tableHead=tables[0]?.[0].match(/<thead\b[^>]*>[\s\S]*?<\/thead>/i)?.[0]?.slice(0,3500)||"";
  const rows=tables[0]?[...tables[0][0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].slice(0,3).map(m=>[...m[1].matchAll(/<(?:th|td)\b[^>]*>/gi)].map(x=>x[0])):[];
  console.log("SCHOOL_MEAL_PROBE",JSON.stringify({status:parsed.status,photos:parsed.photos.filter(x=>x.photo_url).map(x=>({date:x.date,meal_code:x.meal_code,url:x.photo_url})),fields,nav,tableHead,rows}));
  return parsed;
 }catch(e){console.log("SCHOOL_MEAL_PROBE_UNAVAILABLE",e?.name||"Error");return null;}
}
