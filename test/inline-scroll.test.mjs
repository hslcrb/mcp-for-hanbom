import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {scrollDistance,scrollLeg,scrollPosition} from "../lib/inline-scroll.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("fitting text does not move and overflows use measured distance",()=>{
 assert.equal(scrollDistance(300,300),0);assert.equal(scrollDistance(260,300),0);
 assert.equal(scrollLeg(0,0),null);assert.equal(scrollLeg(0,1),null);assert.equal(scrollDistance(444,300),144);
});
test("automatic scroll alternates at endpoints and resumes from manual position",()=>{
 assert.deepEqual(scrollLeg(0,144),{from:0,to:144,direction:1,duration:4000});
 assert.deepEqual(scrollLeg(144,144),{from:144,to:0,direction:-1,duration:4000});
 assert.equal(scrollLeg(60,144,-1).to,0);assert.equal(scrollLeg(60,144,1).to,144);assert.equal(scrollLeg(999,144).from,144);
});
test("eased movement is monotonic and lands exactly on both ends",()=>{
 for(const leg of [scrollLeg(0,144),scrollLeg(144,144)]){
  const positions=Array.from({length:101},(_,i)=>scrollPosition(leg,leg.duration*i/100));
  assert.equal(positions[0],leg.from);assert.equal(positions.at(-1),leg.to);
  assert.ok(positions.every((x,i)=>i===0||(x-positions[i-1])*leg.direction>=0));
 }
});
test("footer uses one-line overflow-only motion with original font metrics",()=>{
 const c=read("components/ui/auto-scroll-text.jsx"),p=read("components/meal-poster.jsx"),css=read("app/globals.css"),rail=read("components/ui/centered-carousel.jsx");
 assert.match(p,/<AutoScrollText className="meal-poster-title">\{card.title\}/);
 assert.match(p,/<AutoScrollText hoverWeight=\{700\}>/);
 assert.match(css,/\.meal-poster-title\{font-size:clamp\(25px,2\.25vw,38px\);line-height:1\.15;font-weight:550;letter-spacing:-\.055em;white-space:nowrap/);
 assert.match(css,/\.auto-scroll-text\{[^}]*overflow-x:auto;overflow-y:hidden;scrollbar-width:none/);
 assert.match(css,/\.auto-scroll-text-label\.hover-text::before,[^{]*\{white-space:nowrap/);
 assert.match(css,/\.auto-scroll-text\[data-inline-scroll="true"\]\{[^}]*mask-image:linear-gradient/);
 assert.match(css,/\.meal-poster-menu\{[^}]*overflow:visible/);
 assert.match(c,/new ResizeObserver/);assert.match(c,/new IntersectionObserver/);
 assert.match(c,/media\.matches/);assert.match(c,/document\.hidden/);
 assert.match(c,/cancelAnimationFrame/);assert.match(c,/clearTimeout/);
 assert.match(c,/hoverWeight=760,hoverScale=1\.06,speed=36,holdMs=1600/);
 assert.match(rail,/\[data-inline-scroll="true"\]/);assert.match(c,/aria-description=/);
});
