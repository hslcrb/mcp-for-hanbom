import test from "node:test";
import assert from "node:assert/strict";
import {cleanDish,mealDate,photoSource,mealCard} from "../lib/meal-gallery.mjs";
import {readFileSync} from "node:fs";
test("only display markers are removed, meaningful names survive",()=>{
 assert.equal(cleanDish("★ 소갈비찜 (5.6.10.13.) *"),"소갈비찜");
 assert.equal(cleanDish("김치 [9]"),"김치");
 assert.equal(cleanDish("현미밥(친환경) (1.2)"),"현미밥(친환경)");
 assert.equal(cleanDish("떡(찹쌀)"),"떡(찹쌀)");
 assert.equal(cleanDish("오곡밥 (1. 2. 5.)"),"오곡밥");
 assert.equal(cleanDish(" (1.2.) "),"");
});
test("date uses stable UTC weekday, invalid dates have no fabricated day",()=>{
 assert.deepEqual(mealDate("2026-01-19"),{weekday:"월요일",day:"19",full:"2026-01-19"});
 assert.equal(mealDate("2026-02-30").day,"");
});
test("photo is optional and unsafe schemes are excluded",()=>{
 assert.equal(photoSource({}),null);
 assert.equal(photoSource({photo_url:"https://example.org/meal.jpg"}),"https://example.org/meal.jpg");
 assert.equal(photoSource({image_url:"/assets/meal.jpg"}),"/assets/meal.jpg");
 for(const photo_url of ["javascript:alert(1)","data:image/png;base64,AAAA","http://example.org/a","//example.org/a","https://user@example.org/a"])assert.equal(photoSource({photo_url}),null);
});
test("all dishes retained, main dish chosen without changing source data",()=>{
 const item={date:"2026-01-19",dishes:["밥 (1.)","국 (5.)","소갈비찜 (6.)","김치 (9.)"]};
 const before=JSON.stringify(item),card=mealCard(item);
 assert.equal(card.title,"소갈비찜");assert.deepEqual(card.sideDishes,["밥","국","김치"]);assert.equal(JSON.stringify(item),before);
 assert.equal(mealCard({dishes:[]}).title,"급식");
 assert.equal(mealCard({...item,main_dish:"김치"}).title,"김치");
 assert.deepEqual(Array.from({length:7},(_,i)=>mealCard(item,i).palette),[0,1,2,3,4,5,0]);
});
test("single rail and accessible photo failure state, no duplicate details or canvas",()=>{
 const source=["meal-gallery.jsx","meal-poster.jsx","ui/centered-carousel.jsx"].map(p=>readFileSync(new URL("../components/"+p,import.meta.url),"utf8")).join("\n");
 const css=readFileSync(new URL("../app/globals.css",import.meta.url),"utf8");
 assert.match(source,/onError=/);assert.doesNotMatch(source,/aria-expanded=|data-reveal=|inert=/);assert.match(source,/aria-roledescription="carousel"/);
 assert.doesNotMatch(source,/meal-details|FanGallery|canvas/);
 assert.match(css,/object-fit:cover/);assert.match(css,/rgb\(0 0 0 \/ 50%\)/);assert.match(css,/overflow-x:auto/);assert.match(css,/prefers-reduced-motion/);
});

test("carousel fits centered track without clipping overflow and accepts arbitrary children",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 const source=read("components/ui/centered-carousel.jsx"),gallery=read("components/meal-gallery.jsx"),css=read("app/globals.css");
 assert.match(source,/export function CenteredCarousel\(\{children,label,className/);
 assert.match(source,/className="centered-carousel-track"[^>]*>\{children\}/);
 assert.match(gallery,/<CenteredCarousel className="meal-carousel"/);
 assert.match(gallery,/items\.map/);assert.match(gallery,/<MealPoster/);
 assert.match(css,/\.centered-carousel-track\{[^}]*justify-content:center;[^}]*width:max-content;min-width:100%/);
 assert.match(source,/getComputedStyle\(track\.current\)\.columnGap/);
 assert.match(css,/\[data-dragging="true"\]\{scroll-snap-type:none/);
});
test("reusable variable weight and scale text reserves glyphs and respects reduced motion",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 const source=read("components/meal-poster.jsx"),hover=read("components/ui/hover-text.jsx"),css=read("app/globals.css");
 assert.match(source,/export function MealPoster/);
 assert.match(hover,/export function HoverText/);assert.match(hover,/data-text=\{text\}/);
 assert.match(hover,/hoverWeight=760,hoverScale=1\.06/);
 assert.match(source,/<li key=\{index\}><HoverText>\{dish\}<\/HoverText>/);
 assert.match(source,/<AutoScrollText className="meal-poster-title"/);
 assert.match(source,/<AutoScrollText hoverWeight=\{700\}/);
 assert.match(css,/\.hover-text::before\{[^}]*visibility:hidden;[^}]*font-size:calc\(1em \* var\(--hover-text-scale\)\);[^}]*font-weight:var\(--hover-text-weight\)/);
 assert.match(css,/\.hover-text:hover \.hover-text-value\{font-weight:var\(--hover-text-weight\);transform:scale\(var\(--hover-text-scale\)\);transition-duration:85ms,120ms/);
 assert.match(css,/\.meal-poster-footer\{[^}]*align-items:center/);
 assert.match(css,/\.meal-poster-menu ul\{[^}]*justify-items:center/);
 assert.match(css,/prefers-reduced-motion:reduce[^\n]*\.hover-text-value/);
});
test("photo state never hides menus and cards grow without internal scrolling",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 const source=read("components/meal-poster.jsx"),css=read("app/globals.css");
 assert.doesNotMatch(source,/aria-expanded=|data-reveal=|setHovered|setExpanded|inert=|aria-hidden=\{!reveal\}/);
 assert.match(source,/<div className="meal-poster-menu">\s*<ul>/);
 assert.match(css,/\.meal-poster\[data-photo="loaded"\] \.meal-poster-menu\{color:#fff;text-shadow:/);
 assert.match(css,/\.meal-poster\{[^}]*min-height:calc\(var\(--meal-width\) \* 1\.4658\);height:auto;overflow:clip;[^}]*grid-template-rows:minmax\(min-content,1fr\) auto/);
 assert.match(css,/\.meal-poster-menu\{[^}]*overflow:visible/);
 assert.doesNotMatch(css,/\.meal-poster-menu\{[^}]*overflow-y:(auto|scroll)|line-clamp|data-reveal/);
 assert.match(css,/\.meal-poster-gradient\{[^}]*grid-row:2/);
});
test("meal loading skeleton shares the same carousel and poster shape",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 const gallery=read("components/meal-gallery.jsx"),poster=read("components/meal-poster.jsx"),css=read("app/globals.css");
 assert.match(gallery,/const pending=loading&&!items/);assert.match(gallery,/placeholderDates\.map/);assert.match(gallery,/<MealPosterSkeleton/);
 assert.match(poster,/className="meal-poster meal-poster-skeleton" data-state="loading"/);
 assert.match(poster,/aria-hidden="true"/);
 assert.match(css,/animation:loading-shimmer 1\.35s/);
 assert.match(css,/\.loading-spinner\{[^}]*animation:loading-spin/);
});

test("terminal periods and internal asterisks are normalized only in display text",()=>{
 assert.equal(cleanDish("브로콜리새우볶음."),"브로콜리새우볶음");
 assert.equal(cleanDish("브로콜리건새우볶음. (5.6.9.13)"),"브로콜리건새우볶음");
 assert.equal(cleanDish("모둠쌈*쌈장 (5.6.13)"),"모둠쌈과 쌈장");
 assert.equal(cleanDish("모듬쌈 * 쌈장"),"모듬쌈과 쌈장");
 assert.equal(cleanDish("루꼴라토마토샐러드＊드레싱 (1.2.5)"),"루꼴라토마토샐러드과 드레싱");
 assert.equal(cleanDish("★ 소갈비찜. *"),"소갈비찜");
 assert.equal(cleanDish("요거트 1.5 / 쌀밥(자율)"),"요거트 1.5 / 쌀밥(자율)");
 const item={date:"2026-12-01",dishes:["모둠쌈*쌈장 (5.6)","목살오븐구이.","배추김치"],main_dish:"모둠쌈*쌈장 (5.6)"};
 const before=JSON.stringify(item),card=mealCard(item);
 assert.equal(card.title,"모둠쌈과 쌈장");assert.ok(card.sideDishes.includes("목살오븐구이"));assert.equal(JSON.stringify(item),before);
});
test("menu groups have symmetric vertical inset and are centered without scroll",()=>{
 const css=readFileSync(new URL("../app/globals.css",import.meta.url),"utf8");
 assert.match(css,/\.meal-poster-menu\{[^}]*margin:var\(--meal-gradient-gap\) 7%;[^}]*justify-content:center;align-items:center;[^}]*overflow:visible/);
 assert.match(css,/\.meal-poster-menu ul\{width:100%;[^}]*justify-items:center/);
});
