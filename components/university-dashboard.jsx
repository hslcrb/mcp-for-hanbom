"use client";
import {startTransition,useRef,useState,useEffect} from "react";
import {pageData} from "../lib/page-data-client.mjs";
import {ThemeSwitch} from "./theme-switch.jsx";
import {PillLink} from "./pill.jsx";
const aliases={schlKrnNm:"대학교",schlId:"학교 ID",schlDivNm:"학교구분",schlEstbNm:"설립유형",svyYr:"공시년도",indctId:"지표 ID",indctYr:"기준년도",indctVal1:"지표 값",znNm:"지역명",schlDivCd:"학교구분 코드"};
function Field({label,id,children,hidden=false}){return <div className="university-field" hidden={hidden}><label htmlFor={id}>{label}</label>{children}</div>;}
export function UniversityDashboard({metrics,source}){
 const [scope,setScope]=useState("comparison"),[metric,setMetric]=useState(metrics[0]?.id||""),[state,setState]=useState({status:"조회 유형과 조건을 선택해 주세요."});
 const controller=useRef(null);
 useEffect(()=>()=>controller.current?.abort(),[]);
 function switchScope(value){controller.current?.abort();setScope(value);setState({status:"조회 유형과 조건을 선택해 주세요."});}
 async function submit(e){
  e.preventDefault();controller.current?.abort();const c=new AbortController();controller.current=c;
  const fd=new FormData(e.currentTarget),params=new URLSearchParams({scope,metric,page:String(fd.get("page")),size:String(fd.get("size"))});
  for(const k of scope==="comparison"?["schoolId","year"]:["schoolDivisionCode"])params.set(k,String(fd.get(k)||"").trim());
  if(metric==="campus"&&String(fd.get("indicatorId")||"").trim())params.set("indicatorId",String(fd.get("indicatorId")).trim());
  const url="/api/university/query?"+params,cached=pageData.read(url);
  setState({loading:!cached?.fresh,data:cached?.data,status:cached?.fresh?"최근 조회 결과":"대학알리미 자료를 조회하고 있어요."});
  try{const data=await pageData.load(url,{signal:c.signal});if(!c.signal.aborted)startTransition(()=>{if(!c.signal.aborted)setState({data,status:data.count+"건 조회 · 공공데이터포털 한국대학교육협의회"+(data.has_more?" · 다음 페이지를 조회할 수 있어요":"")});});}
  catch(err){if(!c.signal.aborted)setState({status:"조회 실패",error:({INVALID_ARGUMENT:"입력한 학교 ID, 공시년도 또는 학교구분 코드를 확인해 주세요.",UNIVERSITY_KEY_NOT_CONFIGURED:"API 연결이 설정되지 않았습니다.",UNIVERSITY_UPSTREAM_REJECTED:"공식 API가 요청을 거절했습니다. 코드·연도를 확인해 주세요."})[err.message]||"자료를 불러오지 못했어요."});}
 }
 return <main className="university-page" aria-label="대학알리미 교육여건 조회"><div className="university-back"><PillLink href="/">홈으로</PillLink></div><ThemeSwitch/><header className="university-hero"><p className="university-eyebrow">HANBOM DATA / UNIVERSITY</p><h1>대학알리미 교육여건</h1><p className="university-intro">한국대학교육협의회 공공데이터를 통해 대학 교육환경의 현황을 살펴보세요. 대학별·지역별 통계 12개 항목을 지원합니다.</p><div className="university-chips">{["6개 교육여건 지표","대학별 · 지역별","공식 공공데이터"].map(x=><span key={x} className="university-chip">{x}</span>)}</div></header>
 <section className="university-console" aria-label="교육여건 검색"><h2 className="university-subtitle">조회 조건</h2><div className="university-scopes" role="group" aria-label="통계 유형">{[["comparison","대학별 비교통계"],["regional","지역별 통계"]].map(([v,l])=><button key={v} type="button" data-uni-scope={v} aria-pressed={scope===v} onClick={()=>switchScope(v)}>{l}</button>)}</div>
 <form id="university-form" onSubmit={submit}><div className="university-fields">
 <Field id="university-metric" label="교육여건 지표"><select id="university-metric" name="metric" value={metric} onChange={e=>setMetric(e.target.value)}>{metrics.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select></Field>
 <Field id="university-school" label="대학 학교 ID (schlId)" hidden={scope!=="comparison"}><input id="university-school" name="schoolId" maxLength={30} required={scope==="comparison"} placeholder="대학알리미 공식 학교 ID"/><small>학교 이름과 다른 공식 고유 코드예요.</small></Field>
 <Field id="university-year" label="공시년도" hidden={scope!=="comparison"}><input id="university-year" name="year" type="number" defaultValue="2026" min="2010" max="2035" required={scope==="comparison"}/></Field>
 <Field id="university-division" label="학교구분 코드 (schlDivCd)" hidden={scope!=="regional"}><input id="university-division" name="schoolDivisionCode" maxLength={12} required={scope==="regional"} placeholder="공식 학교구분 코드"/></Field>
 <Field id="university-indicator" label="지표 ID (선택)" hidden={metric!=="campus"}><input id="university-indicator" name="indicatorId" maxLength={20} placeholder="교지·교사 지표 코드"/></Field>
 <Field id="university-page" label="페이지"><input id="university-page" name="page" type="number" min="1" max="10" defaultValue="1" required/></Field>
 <Field id="university-size" label="페이지당 결과"><select id="university-size" name="size" defaultValue="20">{[10,20,50].map(x=><option key={x} value={x}>{x}건</option>)}</select></Field></div>
 <div className="university-actions" style={{marginTop:20}}><p className="university-control-note">개발계정 호출 한도를 보호하기 위해 자동 조회하지 않습니다.</p><button className="university-run" type="submit">조회하기</button></div></form></section>
 <p id="university-status" className="university-status" role="status">{state.status}</p><section id="university-results" className="university-results" aria-live="polite" aria-busy={!!state.loading}>{state.error||!state.data?.items?.length?<div className="university-empty">{state.loading?"공식 공공데이터에 연결 중입니다.":state.error|| (state.data?"선택한 조건에 해당하는 공개 자료가 없습니다.":"대학별 조회에는 공식 학교 ID와 공시년도, 지역별 조회에는 학교구분 코드가 필요합니다.")}</div>:state.data.items.map((item,i)=><article className="university-card" key={i}><h2>{item.school_name||item.region||state.data.metric_label}</h2><div className="university-record-metadata"><span>{state.data.metric_label}</span>{item.year&&<span>공시 {item.year}</span>}</div><dl className="university-record-fields">{Object.entries(item.fields||{}).filter(([,v])=>v!==""&&v!=null).map(([k,v])=><div key={k} style={{display:"contents"}}><dt>{aliases[k]||k}</dt><dd>{String(v)}</dd></div>)}</dl></article>)}</section>
 <p className="university-footnote">출처: <a href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a>. 단위와 해석은 공시 원본을 확인하세요. <a href="/api/university/meta">API 카탈로그</a> · <a href="/mcp-setup">MCP 설정</a></p></main>;
}
