"use client";
import {useEffect,useState,useMemo} from "react";
import {ThemeSwitch} from "./theme-switch.jsx";
import {PillLink} from "./pill.jsx";
function safeUrl(value){try{const u=new URL(value);return u.protocol==="https:"&&u.hostname==="hanbom-h.goesw.kr"?u.href:null;}catch{return null;}}
export function RssDashboard({boards,menus}){
 const [active,setActive]=useState("all"),[state,setState]=useState({loading:true,items:[],errors:[]});
 const groups=useMemo(()=>Object.fromEntries(menus.map(m=>[m.id,m.ids])),[menus]);
 const labels=useMemo(()=>Object.fromEntries(boards.map(b=>[b.id,b.label])),[boards]);
 const parent=groups[active]?active:menus.find(m=>m.ids.includes(active))?.id;
 const selected=active==="all"?null:groups[active]||[active];
 const rows=state.items.filter(x=>typeof x.title==="string"&&x.title.trim()&&(!selected||selected.includes(x.category)));
 useEffect(()=>{
  const controller=new AbortController(),ids=boards.map(b=>b.id);
  Promise.allSettled(Array.from({length:Math.ceil(ids.length/28)},(_,i)=>fetch("/api/posts?limit=all&shard="+i,{cache:"no-store",signal:controller.signal}).then(r=>{if(!r.ok)throw Error("RSS_UNAVAILABLE");return r.json();}))).then(results=>{
   if(controller.signal.aborted)return;
   const items=[],errors=[];
   results.forEach((r,i)=>{if(r.status==="fulfilled"){items.push(...(r.value.items||[]));errors.push(...(r.value.failed_feeds||[]).map(x=>x.category));}else errors.push(...ids.slice(i*28,(i+1)*28));});
   items.sort((a,b)=>(Date.parse(b.published_at)||0)-(Date.parse(a.published_at)||0));
   setState({loading:false,items,errors});
  });return()=>controller.abort();
 },[boards]);
 const pill=(id,label,pressed)=><hanbom-pill key={id} selected={pressed?"":undefined}><button className="pill-button" type="button" data-category={id} aria-controls="notices" aria-pressed={pressed} onClick={()=>setActive(id)}>{label}</button></hanbom-pill>;
 return <main aria-label="한봄고등학교 공개 RSS 82개 게시판"><h1>한봄고 홈페이지 공지사항 MCP</h1><ThemeSwitch/><div className="setup-launch"><PillLink href="/mcp-setup" icons={["chatgpt","claude"]}>MCP 설정하기</PillLink><PillLink href="/neis">나이스 교육정보</PillLink><PillLink href="/universities">대학알리미 교육여건</PillLink><PillLink href="/development">개발기</PillLink></div>
 <div id="board-navigation" className="board-navigation"><nav className="filters primary" aria-label="상위 메뉴"><div className="pill-layout">{pill("all","전체 보기",active==="all")}{menus.map(m=>pill(m.id,m.label,parent===m.id))}</div></nav>
 {menus.map(m=><nav key={m.id} className="filters subfilters" aria-label={m.label+" 하위 게시판"} data-group={m.id} hidden={parent!==m.id}><div className="pill-layout">{pill(m.id,"전체 보기",active===m.id)}{m.ids.map(id=>pill(id,labels[id],active===id))}</div></nav>)}</div>
 {state.errors.length>0&&<p className="rss-status" role="status">일부 RSS 게시판 조회 실패 ({new Set(state.errors).size}개)</p>}
 <ol id="notices" aria-live="polite" aria-busy={state.loading}>{state.loading?<li>불러오는 중입니다.</li>:rows.length?rows.map((entry,i)=>{const url=safeUrl(entry.url);return <li key={entry.category+"-"+i}>{url?<a href={url} target="_blank" rel="noopener noreferrer">{entry.title}</a>:<span>{entry.title}</span>}</li>;}):<li>{(selected||boards.map(b=>b.id)).every(id=>state.errors.includes(id))?"게시물을 불러올 수 없습니다.":"표시할 게시물이 없습니다."}</li>}</ol></main>;
}
