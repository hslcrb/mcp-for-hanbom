import type {Metadata} from "next";
import Link from "next/link";
import {ThemeSwitch} from "../../components/theme-switch.jsx";
import journal from "../../generated/development-journal.json";
import "./development.css";

export const metadata:Metadata={
 title:"개발기",
 description:"한봄 데이터의 구축, 구현, 문제 해결 및 검증 기록 전문."
};
export const dynamic="force-static";

type Entry={id:string;date:string;title:string;path:string;sourceUrl:string;sourceSha256:string;html:string;headings:{id:string;title:string;depth:number}[]};
const entries:Entry[]=journal.entries;
const byId=new Map(entries.map(entry=>[entry.id,entry]));
const groups=journal.groups.map(group=>({date:group.date,entries:group.entryIds.map(id=>{
 const entry=byId.get(id);if(!entry)throw Error("Missing journal record: "+id);return entry;
})}));
const dayLabel=(date:string)=>{const [y,m,d]=date.split("-").map(Number);return y+"년 "+m+"월 "+d+"일";};

export default function DevelopmentPage(){
 return <div className="journal-page" lang="ko" data-journal-source={journal.sourceSha256} data-journal-entries={entries.length}>
  <a className="journal-skip" href="#journal-text">개발기 본문으로 바로 가기</a>
  <header className="journal-header" id="journal-navigation">
   <Link href="/" className="journal-wordmark" aria-label="한봄 데이터 첫 화면으로">hanbom<span>.</span></Link>
   <nav aria-label="개발기 메뉴"><Link href="/neis">나이스 교육정보</Link><a href="#journal-contents">목차</a><Link href="/development/integrated-history">통합 개발기</Link></nav>
   <ThemeSwitch/>
  </header>
  <main className="journal-layout" id="development-journal">
   <aside className="journal-sidebar" aria-label="개발기 목차">
    <p className="journal-eyebrow">HANBOM DATA / DEVELOPMENT RECORD</p>
    <nav className="journal-contents" id="journal-contents" tabIndex={-1} aria-labelledby="journal-contents-title">
     <h2 id="journal-contents-title">목차</h2>
     {groups.map((group,index)=><details className="journal-date" key={group.date} open={index===groups.length-1}>
      <summary><span>{dayLabel(group.date)}</span><span className="journal-task-count">기록 {group.entries.length}개</span></summary>
      <ol>{group.entries.map(entry=><li key={entry.id}><a href={"#"+entry.id}>{entry.title}</a></li>)}</ol>
     </details>)}
     <a className="journal-source" href="https://github.com/hslcrb/mcp-for-hanbom/tree/main/docs">GitHub 원문 보기</a>
    </nav>
   </aside>
   <article className="journal-prose" id="journal-text" tabIndex={-1} aria-labelledby="journal-title">
    <h1 id="journal-title">한봄 데이터 개발기</h1>
    <p className="journal-intro">한봄 데이터의 첫 구현부터 오늘까지. 설계의 이유, 구현 과정, 시행착오와 실제 검증을 기록합니다.</p>
    <p className="journal-record-count">개발 기록 {entries.length}개 · {groups.length}개 날짜</p>
    {groups.map(group=><section className="journal-group" key={group.date} aria-labelledby={"date-"+group.date}>
     <h2 id={"date-"+group.date}>{dayLabel(group.date)}</h2>
     {group.entries.map(entry=><section className="journal-entry" key={entry.id} id={entry.id} tabIndex={-1} data-source-sha256={entry.sourceSha256}>
      <div className="journal-entry-content" dangerouslySetInnerHTML={{__html:entry.html}}/>
      <p className="journal-entry-source"><a href={entry.sourceUrl}>이 기록의 Markdown 원문</a></p>
     </section>)}
    </section>)}
   </article>
  </main>
  <footer className="journal-footer" id="journal-onward">
   <p>기록은 계속됩니다.</p>
   <nav aria-label="개발기에서 이동"><Link href="/">한봄 데이터로 돌아가기</Link><Link href="/neis">나이스 교육정보</Link><a href="#journal-text">본문 처음으로</a></nav>
  </footer>
 </div>;
}
