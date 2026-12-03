import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {mealPlaceholderDates,resolveNeisView,defaultNeisQuery,queryUrl,warmupNeisUrls,primeSummaryMeals} from "../lib/neis-dashboard-state.mjs";
test("loading placeholders cover every expected weekday, including month boundaries",()=>{
 const query={kind:"today",date:"2026-12-03",range:"week"};
 const expected=["2026-11-30","2026-12-01","2026-12-02","2026-12-03","2026-12-04"];
 assert.deepEqual(mealPlaceholderDates(query),expected);
 assert.deepEqual(mealPlaceholderDates({...query,kind:"meals",range:"week"}),expected);
 assert.deepEqual(mealPlaceholderDates({...query,kind:"meals",range:"day",date:"2026-12-05"}),["2026-12-05"]);
 assert.equal(mealPlaceholderDates({...query,kind:"meals",range:"month"}).length,23);
 assert.deepEqual(mealPlaceholderDates({...query,date:"2026-02-30"}),[]);
});
test("initial and changed query show placeholders without stale results; refresh retains matching data",()=>{
 const q={kind:"today",date:"2026-12-03"},url="/api/neis/today?date=2026-12-03";
 const old={items:[{date:"2026-12-03"}]};
 assert.deepEqual(resolveNeisView(q,url,{loading:true}),{data:undefined,loading:true,refreshing:false,error:undefined});
 const success={request:q,url,data:old,loading:false};
 assert.deepEqual(resolveNeisView(q,url,success),{data:old,loading:false,refreshing:false,error:undefined});
 assert.deepEqual(resolveNeisView({...q},url,success),{data:old,loading:true,refreshing:true,error:undefined});
 const next={...q,date:"2026-11-26"};
 assert.deepEqual(resolveNeisView(next,url.replace("12-03","11-26"),success),{data:undefined,loading:true,refreshing:false,error:undefined});
});
test("errors terminate loading and same-query errors preserve the last successful response",()=>{
 const q={kind:"meals",date:"2026-12-03"},url="/meals",data={items:[]};
 assert.deepEqual(resolveNeisView(q,url,{request:q,url,loading:false,error:"offline"}),{data:undefined,loading:false,refreshing:false,error:"offline"});
 assert.deepEqual(resolveNeisView(q,url,{request:q,url,data,loading:false,error:"offline"}),{data,loading:false,refreshing:false,error:"offline"});
});
test("dashboard always renders summary or typed rows rather than replacing the layout on load",()=>{
 const source=readFileSync(new URL("../components/neis-dashboard.jsx",import.meta.url),"utf8");
 assert.match(source,/<Summary data=\{data\} query=\{query\} loading=\{loading\}/);
 assert.match(source,/<ResultSkeleton kind=\{kind\}/);
 assert.match(source,/<LoadingIndicator active=\{loading\}/);
 assert.match(source,/new AbortController/);assert.match(source,/previous\.url===url\?previous\.data\?\?cached\?\.data:cached\?\.data/);
 assert.doesNotMatch(source,/loading\|\|query\.kind!==kind\?<div/);
});

test("warmup is bounded to relevant fixed-school queries and no guessed timetable class",()=>{
 const q=defaultNeisQuery("2026-12-03"),urls=warmupNeisUrls(q);
 assert.equal(urls.length,5);assert.ok(!urls.includes(queryUrl(q)));
 assert.ok(urls.includes("/api/neis/meals?from=2026-11-29&to=2026-12-05&limit=100"));
 assert.ok(urls.some(u=>u.includes("2026-11-22")));assert.ok(urls.some(u=>u.includes("2026-12-06")));
 assert.ok(!urls.some(u=>u.includes("/timetable")));
 assert.ok(warmupNeisUrls({...q,grade:"3",className:"1"}).some(u=>u.includes("grade=3")&&u.includes("className=1")&&u.includes("/timetable")));
});
test("weekly summary primes only an exact complete unfiltered meal response",()=>{
 const q=defaultNeisQuery("2026-12-03"),calls=[],client={prime:(...args)=>{calls.push(args);return true;}};
 const data={meal_range:{from:"2026-11-29",to:"2026-12-05"},sections:{meals:{items:[{date:"2026-12-03"}]}}};
 assert.equal(primeSummaryMeals(client,q,data),true);
 assert.equal(calls[0][0],"/api/neis/meals?from=2026-11-29&to=2026-12-05&limit=100");
 assert.equal(primeSummaryMeals(client,q,{...data,meal_range:{from:"2026-11-22",to:"2026-11-28"}}),false);
 assert.equal(primeSummaryMeals(client,q,{...data,sections:{meals:{...data.sections.meals,has_more:true}}}),false);
});
