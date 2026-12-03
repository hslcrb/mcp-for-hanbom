"use client";
import {useEffect} from "react";
import {usePathname} from "next/navigation";
import {afterPagePaint,pageData} from "../lib/page-data-client.mjs";
import {defaultNeisQuery,queryUrl,primeSummaryMeals} from "../lib/neis-dashboard-state.mjs";

/** Persisted root warm-up. No network requests from the server render or during hydration. */
export function PageDataWarmup(){
 const pathname=usePathname();
 useEffect(()=>{
  if(pathname==="/neis"||pathname==="/neis/")return;
  const c=new AbortController();
  const stop=afterPagePaint(()=>{
   const q=defaultNeisQuery();
   pageData.load(queryUrl(q),{signal:c.signal,background:true}).then(data=>{if(!c.signal.aborted)primeSummaryMeals(pageData,q,data);}).catch(()=>{});
  });
  return()=>{stop();c.abort();};
 },[pathname]);
 return null;
}
