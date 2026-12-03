/** Civil dates are UTC arithmetic, not the machine's timezone. */
export const shiftDate=(date,days)=>new Date(Date.parse(date+"T00:00:00Z")+days*86400000).toISOString().slice(0,10);
export function schoolWeek(date){
 const day=new Date(date+"T00:00:00Z").getUTCDay();
 return {from:shiftDate(date,-day),to:shiftDate(date,6-day)};
}
