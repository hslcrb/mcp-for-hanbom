import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,mkdir,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {parseHistory,renderTsx,generateIntegratedHistory} from "../scripts/generate-integrated-history.mjs";

const md=await readFile(new URL("../docs/integrated-history/p08.md",import.meta.url),"utf8");
test("all locales and immutable evidence",()=>{
 const parsed=parseHistory(md);
 assert.deepEqual(Object.keys(parsed.translations),["ko","en","ja"]);
 assert.equal(parsed.translations.ko.length,5);
 assert.equal(Object.keys(parsed.evidence).length,7);
 assert.match(renderTsx(md),/export default function IntegratedHistory/);
 assert.doesNotMatch(renderTsx(md),/dangerouslySetInnerHTML/);
});
test("reject missing language, duplicate section, broken reference, unsafe URL and raw HTML",()=>{
 for(const invalid of [
  md.replace("# ja","# fr"),
  md.replace("## S02 —","## S01 —"),
  md.replace("[E01]","[E99]"),
  md.replace("https://github.com/","javascript:"),
  md.replace("# ko","# ko\n<script>alert(1)</script>"),
  md.replace("2026-11-11","2026-11-12")
 ]) assert.throws(()=>parseHistory(invalid),/Integrated history:/);
});
test("editing Markdown regenerates TSX; other locales remain identical; invalid source stops",async()=>{
 const root=await mkdtemp(join(tmpdir(),"hanbom-history-"));
 try{
  const docs=join(root,"docs/integrated-history");await mkdir(docs,{recursive:true});
  const source=join(docs,"p08.md");await writeFile(source,md);
  const out=await generateIntegratedHistory(root);
  const first=await readFile(out,"utf8");
  const changed=md.replace("학교의 공개 정보를 연결하다","학교의 공개 정보 연결");
  await writeFile(source,changed);await generateIntegratedHistory(root);
  const second=await readFile(out,"utf8");
  assert.notEqual(first,second);assert.match(second,/학교의 공개 정보 연결/);
  assert.deepEqual(parseHistory(md).translations.en,parseHistory(changed).translations.en);
  assert.deepEqual(parseHistory(md).translations.ja,parseHistory(changed).translations.ja);
  await writeFile(source,changed.replace("# en","# fr"));
  await assert.rejects(generateIntegratedHistory(root),/Integrated history:/);
  assert.equal(await readFile(out,"utf8"),second);
 }finally{await rm(root,{recursive:true,force:true});}
});
