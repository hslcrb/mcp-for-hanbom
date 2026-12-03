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
 assert.match(source,/onError=/);assert.match(source,/aria-expanded=/);assert.match(source,/aria-roledescription="carousel"/);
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
test("each poster reserves independent variable weight text and keeps reduced-motion support",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 const source=read("components/meal-poster.jsx"),css=read("app/globals.css");
 assert.match(source,/export function MealPoster/);
 assert.match(source,/function HoverText/);assert.match(source,/data-text=\{children\}/);
 assert.match(source,/<li key=\{index\}><HoverText>\{dish\}<\/HoverText>/);
 assert.match(css,/\.meal-poster-text::before\{[^}]*visibility:hidden;[^}]*font-weight:var\(--meal-hover-weight\)/);
 assert.match(css,/\.meal-poster-text:hover \.meal-poster-text-value\{font-weight:var\(--meal-hover-weight\);transition-duration:85ms/);
 assert.match(css,/\.meal-poster-footer\{[^}]*align-items:center/);
 assert.match(css,/\.meal-poster-menu ul\{[^}]*justify-items:center/);
 assert.match(css,/prefers-reduced-motion:reduce[^\n]*\.meal-poster-text-value/);
});
