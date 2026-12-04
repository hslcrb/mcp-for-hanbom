import type {Metadata} from "next";
import Link from "next/link";
import {ThemeSwitch} from "../../../components/theme-switch.jsx";
import IntegratedHistory,{sourceSha256} from "../../../generated/integrated-history";
import "../development.css";

export const metadata:Metadata={title:"통합 개발기 / Integrated development history"};
export const dynamic="force-static";

export default function IntegratedHistoryPage(){
 return <div className="journal-page" lang="ko" data-history-source={sourceSha256}>
  <a className="journal-skip" href="#history-text">본문으로 바로 가기 / Skip to content</a>
  <header className="journal-header">
   <Link href="/" className="journal-wordmark">hanbom<span>.</span></Link>
   <nav aria-label="개발기 메뉴"><Link href="/development">개발기 / Journal</Link></nav>
   <ThemeSwitch/>
  </header>
  <main className="journal-prose" id="history-text" tabIndex={-1}>
   <h1>한봄 데이터 통합 개발기 / Integrated development history / 統合開発記録</h1>
   <IntegratedHistory/>
  </main>
 </div>;
}
