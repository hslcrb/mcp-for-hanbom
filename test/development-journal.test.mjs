import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {buildJournal,readDevelopmentJournal,isJournalFile} from "../lib/development-journal.mjs";
const root=fileURLToPath(new URL("../",import.meta.url));
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const one={name:"A_2026-12-03.md",markdown:"# 첫 기록\n\n## 같은 제목\n\n원문 **강조**.\n\n## 같은 제목\n\n[첫 제목](#같은-제목) [다른 기록](B_2026-12-04.md#두번째)\n\n| 항목 | 값 |\n| --- | --- |\n| 데이터 | 42 |\n\n- 첫째\n- 둘째\n\n~~~js\nconst a = '<script>';\n~~~\n"};
const two={name:"B_2026-12-04.md",markdown:"# 두번째\n\n기록의 다음 부분."};
test("complete dated Markdown is compiled, grouped, and deterministically hashed",()=>{
 const a=buildJournal([two,one]),b=buildJournal([one,two]);
 assert.deepEqual(a,b);assert.equal(a.entries.length,2);assert.equal(a.groups.length,2);
 assert.equal(a.entries[0].title,"첫 기록");
 assert.match(a.entries[0].html,/<strong>강조<\/strong>/);
 assert.match(a.entries[0].html,/<h3 id="record-a-2026-12-03--첫-기록"/);
 assert.match(a.entries[0].html,/record-a-2026-12-03--같은-제목-1/);
 assert.match(a.entries[0].html,/href="#record-b-2026-12-04--두번째"/);
 assert.match(a.entries[0].html,/href="#record-a-2026-12-03--같은-제목"/);
 assert.match(a.entries[0].html,/class="journal-table-scroll"/);
 assert.match(a.entries[0].html,/<pre><code class="language-js">/);
 assert.match(a.entries[0].html,/&lt;script&gt;/);
 assert.match(a.entries[0].html,/<ul>/);
 const changed=buildJournal([{...one,markdown:one.markdown+"\n수정된 개발 기록."},two]);
 assert.notEqual(changed.sourceSha256,a.sourceSha256);assert.match(changed.entries[0].html,/수정된 개발 기록/);
 const added=buildJournal([one,two,{name:"C_2026-12-04.md",markdown:"# 추가 기록"}]);
 assert.equal(added.entries.length,3);assert.equal(added.groups[1].entryIds.length,2);
});
test("raw HTML is inert, unsafe links are omitted, and local evidence has a restricted path",()=>{
 const doc={name:"SAFE_2026-12-03.md",markdown:"# 안전\n\n<script>alert(1)</script>\n\n[위험](javascript:alert(1)) [링크](https://example.org/)\n\n![공식 캡처](images/development/card.png)\n\n![외부](https://example.org/image.png)\n\n[원문](../README.md)"};
 const j=buildJournal([doc]),html=j.entries[0].html;
 assert.doesNotMatch(html,/<script>|href="javascript:|<img src="https:/);
 assert.match(html,/&lt;script&gt;/);
 assert.match(html,/href="https:\/\/example.org\/"/);
 assert.match(html,/src="\/development-assets\/card.png"/);
 assert.match(html,/href="https:\/\/example.org\/image.png"/);
 assert.match(html,/github.com\/hslcrb\/mcp-for-hanbom\/blob\/main\/README.md/);
 assert.deepEqual(j.assets,[{source:"docs/images/development/card.png",publicPath:"/development-assets/card.png"}]);
});
test("exclude operations-only documents, explicit opt-outs and likely credentials",()=>{
 assert.equal(isJournalFile("ACCESS_SUSPENSION_2026-11-10.md"),false);
 assert.equal(isJournalFile("API_REFERENCE.md"),false);
 assert.equal(isJournalFile("A_2026-12-03.md","<!-- journal:exclude -->\n# 내부"),false);
 assert.throws(()=>buildJournal([{name:"A_2026-12-03.md",markdown:"# X\napi_key=\""+ "x".repeat(32)+"\""}]),/Potential credential/);
 assert.throws(()=>buildJournal([{name:"A_2026-02-30.md",markdown:"# X"}]),/Invalid journal date/);
});
test("real journal builds from every eligible source without repeated entry or heading IDs",()=>{
 const j=readDevelopmentJournal(root);
 assert.ok(j.entries.length>=26);assert.ok(j.entries.some(x=>x.path.endsWith("DEVELOPMENT_JOURNAL_2026-12-03.md")));
 assert.ok(j.entries.some(x=>x.path.endsWith("NEIS_LOADING_ALWAYS_VISIBLE_2026-12-03.md")));
 assert.ok(!j.entries.some(x=>x.path.includes("ACCESS_SUSPENSION")));
 const ids=j.entries.flatMap(e=>[e.id,...e.headings.map(h=>h.id)]);
 assert.equal(new Set(ids).size,ids.length);
 for(const e of j.entries){assert.ok(e.html.length>0);assert.match(e.sourceSha256,/^[a-f0-9]{64}$/);assert.ok(e.html.includes(e.headings[0]?.id||""));}
});
test("Next journal imports generated data, uses shared theme and build lifecycle",()=>{
 const manifest=JSON.parse(read("package.json")),page=read("app/development/page.tsx"),css=read("app/development/development.css");
 assert.equal(manifest.scripts.prebuild,"npm run prepare:journal");
 assert.equal(manifest.scripts.predev,"npm run prepare:journal");
 assert.match(page,/import journal from "\.\.\/\.\.\/generated\/development-journal.json"/);
 assert.match(page,/<ThemeSwitch\/>/);
 assert.match(page,/data-journal-source=\{journal.sourceSha256\}/);
 assert.match(page,/dangerouslySetInnerHTML=\{\{__html:entry.html\}\}/);
 assert.match(css,/background:var\(--paper\);color:var\(--ink\)/);
 assert.match(css,/font-family:var\(--hanbom-font-family\)/);
 assert.match(css,/\.journal-sidebar\{position:sticky/);
 assert.match(css,/\.journal-footer\{[^}]*background:var\(--active-bg\);color:var\(--active-ink\)/);
 assert.match(read("components/rss-dashboard.jsx"),/href="\/development"/);
 assert.match(read("scripts/verify-live-web.mjs"),/journal\.sourceSha256/);
});
