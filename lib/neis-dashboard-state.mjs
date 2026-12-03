import {schoolWeek,shiftDate} from "./neis-dates.mjs";
/** Resolve only the matching URL; never label a previous week's data as the new week. */
export function resolveNeisView(query,url,state){
 const matching=state.url===url;
 const data=matching?state.data:undefined;
 const loading=state.request!==query||state.loading===true;
 return {data,loading,refreshing:loading&&Boolean(data),error:loading?undefined:state.error};
}
/** Placeholder dates describe the requested range, not confirmed meal availability.
 * A weekday card is reserved for each expected school day; actual results determine the final count.
 */
export function mealPlaceholderDates(query){
 const date=query?.date;
 if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+"T00:00:00Z"))||new Date(date+"T00:00:00Z").toISOString().slice(0,10)!==date)return [];
 if(query.kind!=="today"&&query.range==="day")return [date];
 let from,to;
 if(query.kind==="today"||query.range==="week"){({from,to}=schoolWeek(date));}
 else if(query.range==="month"){from=date.slice(0,7)+"-01";to=new Date(Date.UTC(Number(date.slice(0,4)),Number(date.slice(5,7)),0)).toISOString().slice(0,10);}
 else return [date];
 const dates=[];
 for(let current=from;current<=to;current=shiftDate(current,1)){
  const weekday=new Date(current+"T00:00:00Z").getUTCDay();
  if(weekday>=1&&weekday<=5)dates.push(current);
 }
 return dates;
}

export const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
function range(date,choice,kind){
 const ms=Date.parse(date+"T00:00:00Z");if(!Number.isFinite(ms)||choice==="day")return{date};
 if(choice==="week"&&kind==="meals")return schoolWeek(date);
 if(choice==="week"){const offset=(new Date(ms).getUTCDay()+6)%7;return{from:new Date(ms-offset*86400000).toISOString().slice(0,10),to:new Date(ms+(6-offset)*86400000).toISOString().slice(0,10)};}
 return{from:date.slice(0,7)+"-01",to:new Date(Date.UTC(Number(date.slice(0,4)),Number(date.slice(5,7)),0)).toISOString().slice(0,10)};
}
export function queryUrl(s){
 if(s.kind==="school")return "/api/neis/school";
 const params=new URLSearchParams(s.kind==="today"?{date:s.date,mealRange:"week"}:range(s.date,s.range,s.kind));
 if(["today","calendar","timetable"].includes(s.kind)&&s.grade)params.set("grade",s.grade);
 if(["today","timetable"].includes(s.kind)&&s.className.trim())params.set("className",s.className.trim());
 if(s.kind==="timetable"&&s.department)params.set("department",s.department);
 if(s.kind==="meals"&&s.meal)params.set("mealType",s.meal);
 if(s.kind!=="today")params.set("limit","100");
 return "/api/neis/"+s.kind+"?"+params;
}

export const defaultNeisQuery=(date=today())=>({kind:"today",date,range:"week",grade:"",className:"",department:"",meal:""});
export function queryForTab(form,kind){
 return {...form,kind,range:kind==="calendar"?"month":kind==="meals"?"week":kind==="timetable"?"day":form.range};
}
export function warmupNeisUrls(query){
 const current=queryUrl(query);
 const meal=queryForTab(query,"meals");
 const previous={...meal,date:shiftDate(meal.date,-7)},next={...meal,date:shiftDate(meal.date,7)};
 const candidates=[meal,queryForTab(query,"calendar"),queryForTab(query,"school"),previous,next];
 if(query.kind!=="today")candidates.unshift(queryForTab(query,"today"));
 if(query.grade&&query.className?.trim())candidates.push(queryForTab(query,"timetable"));
 return [...new Set(candidates.filter(q=>q.date>="2019-01-01"&&q.date<="2035-12-31").map(queryUrl))].filter(url=>url!==current);
}
/** The today endpoint includes the exact unfiltered weekly meal result. */
export function primeSummaryMeals(client,query,data){
 if(query.kind!=="today")return false;
 const meal=data?.sections?.meals,expected=schoolWeek(query.date),actual=data?.meal_range;
 if(!meal||meal.partial||meal.has_more||!Array.isArray(meal.items)||actual?.from!==expected.from||actual?.to!==expected.to)return false;
 return client.prime(queryUrl({...query,kind:"meals",range:"week",meal:""}),meal);
}
