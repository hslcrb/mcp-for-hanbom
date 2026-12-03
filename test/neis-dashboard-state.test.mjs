import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {mealPlaceholderDates,resolveNeisView} from "../lib/neis-dashboard-state.mjs";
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
 assert.match(source,/new AbortController/);assert.match(source,/previous\.url===url\?previous\.data:undefined/);
 assert.doesNotMatch(source,/loading\|\|query\.kind!==kind\?<div/);
});
