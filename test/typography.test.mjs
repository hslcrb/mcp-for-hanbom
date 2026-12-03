import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {FONT_FAMILY,FONT_STYLESHEET_URL,TYPOGRAPHY_STYLES,LEGACY_TYPOGRAPHY_STYLES} from "../ui/typography.mjs";
import {SITE_STYLES} from "../ui/site-styles.mjs";
import {NEIS_STYLES} from "../ui/neis-styles.mjs";
import {UNIVERSITY_STYLES} from "../ui/university-styles.mjs";
import {SETUP_STYLES} from "../ui/mcp-setup-styles.mjs";
import {createHash} from "node:crypto";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("one global exact GOV font stack and versioned official font CSS",()=>{
 assert.equal(FONT_FAMILY,"\"Pretendard GOV Variable\", \"Pretendard GOV\", -apple-system, BlinkMacSystemFont, system-ui, Roboto, \"Helvetica Neue\", \"Segoe UI\", \"Apple SD Gothic Neo\", \"Noto Sans KR\", \"Malgun Gothic\", \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", sans-serif");
 assert.equal(FONT_STYLESHEET_URL,"https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-gov-dynamic-subset.min.css");
 assert.ok(TYPOGRAPHY_STYLES.includes(FONT_FAMILY));
 assert.match(TYPOGRAPHY_STYLES,/font-family:var\(--hanbom-font-family\)!important/);
 assert.ok(SITE_STYLES.startsWith(LEGACY_TYPOGRAPHY_STYLES));
 const css=[SITE_STYLES,NEIS_STYLES,UNIVERSITY_STYLES,SETUP_STYLES].join("");
 assert.doesNotMatch(css,/BMJUA|Juache|"Pretendard Variable"|ui-monospace|Consolas/);
 assert.match(read("app/layout.jsx"),/<GlobalTypography\/>/);
 assert.match(read("components/global-typography.jsx"),/FONT_STYLESHEET_URL/);
 assert.match(read("app/globals.css"),/--font-serif: var\(--hanbom-font-family\)/);
});
test("original 21st.dev gallery bytes remain unchanged",()=>{
 const buf=readFileSync(new URL("../components/ui/fan-gallery.tsx",import.meta.url));
 const hash=createHash("sha1").update("blob "+buf.length+"\0").update(buf).digest("hex");
 assert.equal(hash,"53ed67198557e6f8a5bda9f09f78ae7038267b12");
});
test("meal posters inherit the global font and retain independent type styles",()=>{
 const wrapper=read("components/meal-gallery.jsx")+read("components/meal-poster.jsx")+read("components/ui/hover-text.jsx"),css=read("app/globals.css");
 assert.match(wrapper,/className="meal-poster-title"/);
 assert.match(wrapper,/className="meal-poster-date"/);
 assert.match(wrapper,/className="meal-poster-menu"/);
 assert.doesNotMatch(wrapper,/canvas|data:image|fontFamily|FanGallery/);
 assert.match(css,/\.meal-poster-title\{[^}]*font-weight:/);
 assert.match(css,/\.meal-poster-date\{[^}]*font-weight:/);
 assert.match(css,/\.meal-poster-menu ul\{[^}]*font-weight:/);
});
