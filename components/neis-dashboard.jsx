"use client";
import {useEffect,useState} from "react";
import {ThemeSwitch} from "./theme-switch.jsx";
import {PillLink} from "./pill.jsx";
import {MealGallery} from "./meal-gallery.jsx";
import {SkeletonLine,LoadingIndicator} from "./ui/loading-skeleton.jsx";
import {mealPlaceholderDates,resolveNeisView} from "../lib/neis-dashboard-state.mjs";
import {schoolWeek,shiftDate} from "../lib/neis-dates.mjs";
const tabs=[["today","오늘 요약"],["meals","급식"],["calendar","학사일정"],["timetable","시간표"],["school","학교정보"]];
const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const displayDate=value=>String(value||"").replaceAll("-",".");
function range(date,choice,kind){
 const ms=Date.parse(date+"T00:00:00Z");if(!Number.isFinite(ms)||choice==="day")return{date};
 if(choice==="week"&&kind==="meals")return schoolWeek(date);
 if(choice==="week"){const offset=(new Date(ms).getUTCDay()+6)%7;return{from:new Date(ms-offset*86400000).toISOString().slice(0,10),to:new Date(ms+(6-offset)*86400000).toISOString().slice(0,10)};}
 return{from:date.slice(0,7)+"-01",to:new Date(Date.UTC(Number(date.slice(0,4)),Number(date.slice(5,7)),0)).toISOString().slice(0,10)};
}
function queryUrl(s){
 if(s.kind==="school")return "/api/neis/school";
 const params=new URLSearchParams(s.kind==="today"?{date:s.date,mealRange:"week"}:range(s.date,s.range,s.kind));
 if(["today","calendar","timetable"].includes(s.kind)&&s.grade)params.set("grade",s.grade);
 if(["today","timetable"].includes(s.kind)&&s.className.trim())params.set("className",s.className.trim());
 if(s.kind==="timetable"&&s.department)params.set("department",s.department);
 if(s.kind==="meals"&&s.meal)params.set("mealType",s.meal);
 if(s.kind!=="today")params.set("limit","100");
 return "/api/neis/"+s.kind+"?"+params;
}
const errors={INVALID_ARGUMENT:"날짜나 학급 조건을 다시 확인해 주세요.",NEIS_KEY_NOT_CONFIGURED:"나이스 서버 연결 설정을 확인하고 있어요.",NEIS_UPSTREAM_REJECTED:"나이스에서 요청을 거절했습니다.",NEIS_ALL_SOURCES_UNAVAILABLE:"나이스 자료를 가져오지 못했습니다."};
function ResultSkeleton({kind}){
 const count=kind==="timetable"?6:kind==="calendar"?2:1;
 return Array.from({length:count},(_,i)=><article key={i} className={"neis-card neis-result-skeleton"+(kind==="school"?" wide":"")} data-state="loading" aria-hidden="true">
  <SkeletonLine width="42%" height=".85em"/><SkeletonLine width="78%" height="1.35em"/>
  <SkeletonLine width="63%" height=".95em"/>{kind==="school"&&[1,2,3,4].map(n=><SkeletonLine key={n} width={n%2?"88%":"54%"} height=".95em"/>)}
 </article>);
}
function Rows({items,kind,loading=false,placeholderDates=[],error}){
 if(loading&&!items)return kind==="meals"?<MealGallery loading placeholderDates={placeholderDates}/>:<ResultSkeleton kind={kind}/>;
 if(error&&!items)return <div className="neis-empty" data-state="error">{error}</div>;
 if(kind==="meals")return <MealGallery items={items}/>;
 if(!items?.length)return <div className="neis-empty">선택한 조건에 해당하는 나이스 데이터가 없습니다.</div>;
 return items.map((item,i)=>{
  if(kind==="calendar")return <article className="neis-card" key={i}><span className="neis-card-overline">{displayDate(item.date)}</span><h2 className="neis-card-title">{item.title||"학사행사"}</h2>{item.description&&<p className="neis-card-body">{item.description}</p>}<p className="neis-card-note">{Object.entries(item.grades||{}).filter(x=>x[1]).map(x=>x[0]+"학년").join(" · ")}</p>{item.off_day&&<p className="neis-card-note">{item.off_day}</p>}</article>;
  if(kind==="timetable")return <article className="neis-card" key={i}><span className="neis-card-overline">{displayDate(item.date)}{item.grade?" · "+item.grade+"학년":""}{item.class_name?" "+item.class_name+"반":""}</span><h2 className="neis-card-title">{item.period?item.period+"교시 · ":""}{item.subject||"과목 정보 없음"}</h2><p className="neis-card-note">{[item.department,item.room].filter(Boolean).join(" · ")}</p></article>;
  let url;try{const u=new URL(item.homepage?.startsWith("http")?item.homepage:"https://"+item.homepage);if(u.protocol==="https:"&&u.hostname.endsWith("goesw.kr"))url=u.href;}catch{}
  return <article className="neis-card wide" key={i}><span className="neis-card-overline">공식 학교 기본정보</span><h2 className="neis-card-title">{item.school_name}</h2>{[["교육청",item.office_name],["학교 유형",item.school_type],["주소",item.address],["전화",item.phone],["설립일",displayDate(item.founded_on)],["학교 코드",item.office_code+" / "+item.school_code]].map(([k,v])=>v&&<p className="neis-card-body" key={k}>{k} · {v}</p>)}{url&&<a className="neis-source-link" href={url} target="_blank" rel="noopener noreferrer">학교 홈페이지</a>}</article>;
 });
}
function Summary({data,query,loading,error}){
 const sections=data?.sections||{},span=data?.meal_range||schoolWeek(query.date);
 const mealHeading="주간 급식 · "+displayDate(span.from)+" ~ "+displayDate(span.to);
 const definitions=[["meals","이번 주 급식",mealHeading],["calendar","오늘 학사일정","학사일정"],["timetable","시간표","시간표"]];
 const failed=kind=>data?.failed_sources?.some(x=>x.kind===kind);
 const requested=kind=>kind!=="timetable"||Boolean(query.grade);
 const pending=kind=>loading&&!sections[kind]&&requested(kind);
 return <><section className="neis-summary">{definitions.map(([key,label])=><article className="neis-card neis-summary-card" key={key} data-state={pending(key)?"loading":"ready"}>
  <span className="neis-card-overline">{label}</span>
  <strong>{pending(key)?<SkeletonLine width="48px" height="1em"/>:sections[key]?sections[key].count+"건":"–"}</strong>
  <span>{sections[key]?"NEIS 공식 데이터":!requested(key)?"학년을 선택하면 조회해요":pending(key)?"조회 중":failed(key)||error?"조회 실패":"조회 결과 없음"}</span>
 </article>)}</section>
 {definitions.map(([key,,heading])=><div key={key} style={{display:"contents"}}><h2 className="neis-section-title">{heading}</h2>
  {!requested(key)?<div className="neis-empty">학년을 선택한 뒤 조회하면 한봄고 시간표가 표시됩니다.</div>:<Rows items={sections[key]?.items} kind={key} loading={pending(key)} placeholderDates={key==="meals"?mealPlaceholderDates(query):[]} error={error||(failed(key)?"해당 자료를 불러오지 못했습니다.":undefined)}/>}
 </div>)}</>;
}
function Field({name,label,children,hidden=false}){return <div className="neis-field" data-neis-field={name} hidden={hidden}><label htmlFor={"neis-"+name}>{label}</label>{children}</div>;}
export function NeisDashboard({departments,school}){
 const [form,setForm]=useState(()=>({kind:"today",date:today(),range:"week",grade:"",className:"",department:"",meal:""}));
 const [query,setQuery]=useState(form),[state,setState]=useState({loading:true});
 const url=queryUrl(query);
 const {data,loading,refreshing,error}=resolveNeisView(query,url,state);
 useEffect(()=>{
  const c=new AbortController();
  setState(previous=>({request:query,url,loading:true,data:previous.url===url?previous.data:undefined}));
  fetch(url,{cache:"no-store",headers:{accept:"application/json"},signal:c.signal})
   .then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error||"NEIS_DATA_UNAVAILABLE");return data;})
   .then(data=>{if(!c.signal.aborted)setState({request:query,url,data,loading:false});})
   .catch(e=>{if(!c.signal.aborted)setState(previous=>({request:query,url,data:previous.url===url?previous.data:undefined,error:errors[e.message]||"나이스 데이터에 연결할 수 없습니다.",loading:false}));});
  return()=>c.abort();
 },[query,url]);
 const kind=form.kind;
 function update(key,value,run=false){const next={...form,[key]:value};setForm(next);if(run)setQuery(next);}
 function moveWeek(delta){const next=shiftDate(form.date,delta*7);if(next<"2019-01-01"||next>"2035-12-31")return;const updated={...form,date:next,range:"week"};setForm(updated);setQuery(updated);}
 function select(kind){const next={...form,kind,range:kind==="calendar"?"month":kind==="meals"?"week":kind==="timetable"?"day":form.range};setForm(next);setQuery(next);}
 const status=loading?(refreshing?"최신 데이터를 다시 조회하고 있습니다.":"나이스 데이터를 조회하고 있습니다."):error?(data?"재조회 실패 · 이전 조회 결과 유지":"조회 실패 · "+error):query.kind==="today"?displayDate(data?.date)+" 나이스 데이터 · "+(data?.partial?"일부 자료 조회 실패":"정상 조회"):(typeof data?.count==="number"?data.count+"건":"조회 완료")+" · "+(data?.partial||data?.has_more?"데이터 일부만 표시됨 · ":"")+"출처: 나이스 교육정보 개방 포털";
 return <main className="neis-page" aria-label="한봄고등학교 나이스 교육정보"><div className="neis-return"><PillLink href="/">홈으로</PillLink></div><ThemeSwitch/><header className="neis-hero"><p className="neis-kicker">HANBOM DATA / NEIS</p><h1>한봄고 나이스 데이터</h1><p className="neis-intro">교육부 공식 나이스 오픈데이터로 한봄고등학교의 급식, 학사일정, 학과·학년·학급별 시간표를 확인할 수 있어요.</p><div className="neis-tags"><span className="neis-tag">한봄고등학교 고정 · {school.educationOffice} / {school.schoolCode}</span><span className="neis-tag">공식 교육정보</span><span className="neis-tag">읽기 전용</span></div></header>
 <nav className="neis-tabs" id="neis-tabs" aria-label="나이스 데이터 유형">{tabs.map(([k,label])=><button key={k} type="button" data-neis-tab={k} aria-controls="neis-results" aria-pressed={kind===k} onClick={()=>select(k)}>{label}</button>)}</nav>
 <section className="neis-controls" id="neis-controls" hidden={kind==="school"} aria-label="나이스 조회 조건">
 <Field name="date" label="조회 날짜"><input id="neis-date" type="date" min="2019-01-01" max="2035-12-31" value={form.date} onChange={e=>update("date",e.target.value||today(),true)}/></Field>
 <Field name="range" label="조회 기간" hidden={kind==="today"}><select id="neis-range" value={form.range} onChange={e=>update("range",e.target.value,true)}><option value="day">선택 날짜</option><option value="week">일주일</option><option value="month" disabled={kind==="timetable"}>이번 달</option></select></Field>
 <Field name="grade" label="학년" hidden={kind==="meals"}><select id="neis-grade" value={form.grade} onChange={e=>update("grade",e.target.value)}><option value="">전체 학년</option>{[1,2,3].map(x=><option key={x} value={x}>{x}학년</option>)}</select></Field>
 <Field name="class" label="학급" hidden={!["today","timetable"].includes(kind)}><input id="neis-class" value={form.className} onChange={e=>update("className",e.target.value)} maxLength={20} placeholder="예: 1"/></Field>
 <Field name="department" label="학과" hidden={kind!=="timetable"}><select id="neis-department" value={form.department} onChange={e=>update("department",e.target.value)}><option value="">전체 학과</option>{departments.map(x=><option key={x}>{x}</option>)}</select></Field>
 <Field name="meal" label="급식 구분" hidden={kind!=="meals"}><select id="neis-meal" value={form.meal} onChange={e=>update("meal",e.target.value,true)}><option value="">전체 급식</option><option value="1">조식</option><option value="2">중식</option><option value="3">석식</option></select></Field>
 <button type="button" className="neis-go" id="neis-go" onClick={()=>setQuery({...form})}>조회하기</button></section>
 {(["today","meals"].includes(kind)&&(kind==="today"||form.range==="week"))&&<nav className="neis-week-nav" aria-label="주간 급식 이동"><button type="button" onClick={()=>moveWeek(-1)} aria-label="이전 주">이전 주</button><span>{displayDate(schoolWeek(form.date).from)} ~ {displayDate(schoolWeek(form.date).to)}</span><button type="button" onClick={()=>moveWeek(1)} aria-label="다음 주">다음 주</button><button type="button" onClick={()=>{const next={...form,date:today(),range:"week"};setForm(next);setQuery(next);}}>이번 주</button></nav>}
 <LoadingIndicator active={loading}>{status}</LoadingIndicator><section id="neis-results" className="neis-results" aria-label="조회 결과" aria-busy={loading} aria-live="polite" data-loading={loading} data-refreshing={refreshing}>
 {query.kind==="today"?<Summary data={data} query={query} loading={loading} error={error}/>:<Rows items={data?.items} kind={query.kind} loading={loading} placeholderDates={query.kind==="meals"?mealPlaceholderDates(query):[]} error={error}/>}
 </section>
 <p className="neis-source">정보 출처: <a href="https://open.neis.go.kr/portal/mainPage.do" target="_blank" rel="noopener noreferrer">교육부 나이스 교육정보 개방 포털</a>. 학교 등록·갱신 일정에 따라 변경될 수 있어요. <a href="https://hanbom-h.goesw.kr/hanbom-h/ad/fm/foodmenu/selectFoodMenuView.do?mi=17347" target="_blank" rel="noopener noreferrer">한봄고 공식 식단</a>. <a href="/mcp-setup">MCP 연결하기</a> · <a href="/api/neis/meta">API 명세</a> · <a href="/development">개발기</a></p></main>;
}
