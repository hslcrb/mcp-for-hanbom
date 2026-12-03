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
