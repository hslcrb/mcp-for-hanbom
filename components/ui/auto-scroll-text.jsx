"use client";
import {useEffect,useRef,useState} from "react";
import {HoverText} from "./hover-text.jsx";
import {scrollDistance,scrollLeg,scrollPosition} from "../../lib/inline-scroll.mjs";

/** One-line, overflow-only, reversible auto scrolling; typography never shrinks. */
export function AutoScrollText({children,className="",hoverWeight=760,hoverScale=1.06,speed=36,holdMs=1600}){
 const text=String(children??"");
 const viewport=useRef(null),track=useRef(null);
 const [overflow,setOverflow]=useState(false);
 const [paused,setPaused]=useState(false);
 const drag=useRef(null),suppressClick=useRef(false);
 useEffect(()=>{
  const el=viewport.current,inner=track.current;
  if(!el||!inner)return;
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame=0,timer=0,distance=0,direction=1,visible=false,hover=false,focus=false,contact=false,disposed=false,measured=false;
  function clear(){if(frame)cancelAnimationFrame(frame);if(timer)clearTimeout(timer);frame=timer=0;}
  function canMove(){return !disposed&&!paused&&!media.matches&&!document.hidden&&visible&&!hover&&!focus&&!contact&&distance>1;}
  function schedule(delay=holdMs){clear();if(!canMove())return;timer=window.setTimeout(start,delay);}
  function start(){
   timer=0;if(!canMove())return;
   const leg=scrollLeg(el.scrollLeft,distance,direction,speed);
   if(!leg)return;
   direction=leg.direction;let began;
   function tick(now){
    frame=0;if(!canMove())return;
    if(began===undefined)began=now;
    const elapsed=now-began;el.scrollLeft=scrollPosition(leg,elapsed);
    if(elapsed<leg.duration)frame=requestAnimationFrame(tick);
    else {direction=-leg.direction;schedule();}
   }
   frame=requestAnimationFrame(tick);
  }
  function measure(){
   if(disposed)return;
   const next=scrollDistance(el.scrollWidth,el.clientWidth);
   const changed=!measured||Math.abs(next-distance)>1;
   measured=true;distance=next;setOverflow(next>1);
   if(next<=1)el.scrollLeft=0;
   if(changed)schedule();
  }
  function enter(e){if(e.pointerType!=="touch"){hover=true;clear();}}
  function leave(e){if(e.pointerType!=="touch"){hover=false;schedule();}}
  function focusIn(){focus=true;clear();}
  function focusOut(e){if(!el.contains(e.relatedTarget)){focus=false;schedule();}}
  function down(){contact=true;clear();}
  function up(){if(!contact)return;contact=false;schedule(Math.max(holdMs,1800));}
  function wheel(e){if(Math.abs(e.deltaX)>0||e.shiftKey)schedule(Math.max(holdMs,1800));}
  function visibility(){schedule();}
  const resize=new ResizeObserver(measure);resize.observe(el);resize.observe(inner);
  const observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);schedule();},{threshold:.01});observer.observe(el);
  el.addEventListener("pointerenter",enter);el.addEventListener("pointerleave",leave);
  el.addEventListener("focusin",focusIn);el.addEventListener("focusout",focusOut);
  el.addEventListener("pointerdown",down);window.addEventListener("pointerup",up);window.addEventListener("pointercancel",up);
  el.addEventListener("wheel",wheel,{passive:true});
  document.addEventListener("visibilitychange",visibility);media.addEventListener("change",visibility);
  document.fonts?.addEventListener("loadingdone",measure);document.fonts?.ready.then(measure,()=>{});
  hover=el.matches(":hover")&&window.matchMedia("(hover: hover)").matches;focus=el.contains(document.activeElement);measure();
  return ()=>{
   disposed=true;clear();resize.disconnect();observer.disconnect();
   el.removeEventListener("pointerenter",enter);el.removeEventListener("pointerleave",leave);
   el.removeEventListener("focusin",focusIn);el.removeEventListener("focusout",focusOut);
   el.removeEventListener("pointerdown",down);window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",up);
   el.removeEventListener("wheel",wheel);document.removeEventListener("visibilitychange",visibility);media.removeEventListener("change",visibility);
   document.fonts?.removeEventListener("loadingdone",measure);
  };
 },[text,paused,speed,holdMs]);
 function startDrag(e){
  if(!overflow||e.pointerType!=="mouse"||e.button!==0)return;
  suppressClick.current=false;drag.current={id:e.pointerId,x:e.clientX,left:e.currentTarget.scrollLeft,moved:false};
 }
 function moveDrag(e){
  const d=drag.current,el=e.currentTarget;if(!d||d.id!==e.pointerId)return;
  const delta=e.clientX-d.x;if(!d.moved&&Math.abs(delta)<5)return;
  if(!d.moved){d.moved=true;suppressClick.current=true;el.setPointerCapture(e.pointerId);}
  el.scrollLeft=d.left-delta;if(e.cancelable)e.preventDefault();
 }
 function stopDrag(e){
  const d=drag.current,el=e.currentTarget;if(!d||d.id!==e.pointerId)return;
  drag.current=null;if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);
 }
 function key(e){
  if(!overflow)return;
  const el=e.currentTarget;
  if(e.key===" "||e.key==="Enter"){e.preventDefault();setPaused(v=>!v);return;}
  if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  const behavior=window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";
  if(e.key==="Home"||e.key==="End")el.scrollTo({left:e.key==="Home"?0:el.scrollWidth,behavior});
  else el.scrollBy({left:(e.key==="ArrowRight"?1:-1)*Math.max(32,el.clientWidth*.65),behavior});
 }
 return <span ref={viewport} className={["auto-scroll-text",className].filter(Boolean).join(" ")}
  data-inline-scroll={overflow} data-paused={paused} tabIndex={overflow?0:undefined}
  role={overflow?"region":undefined} aria-label={overflow?text:undefined}
  aria-description={overflow?(paused?"자동 이동 정지.":"자동 이동 켜짐.")+" 좌우 화살표로 이동하고 스페이스 키로 자동 이동을 전환합니다.":undefined}
  title={text} onKeyDown={key} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={stopDrag} onPointerCancel={stopDrag}
  onLostPointerCapture={()=>{drag.current=null;}} onPointerLeave={e=>{if(!drag.current?.moved)stopDrag(e);}}
  onClick={()=>{if(suppressClick.current){suppressClick.current=false;return;}if(overflow)setPaused(v=>!v);}}>
  <span className="auto-scroll-text-track" ref={track}><HoverText className="auto-scroll-text-label" hoverWeight={hoverWeight} hoverScale={hoverScale}>{text}</HoverText></span>
 </span>;
}
