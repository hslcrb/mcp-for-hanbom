"use client";
import {useRef} from "react";

/**
 * A content-agnostic horizontal viewport. Children determine the length.
 * The max-content track is at least the viewport width, so centering never
 * places overflowing children in unreachable negative scroll coordinates.
 */
export function CenteredCarousel({children,label,className=""}){
 const rail=useRef(null);
 const track=useRef(null);
 const drag=useRef(null);
 function stop(e){
  const el=e.currentTarget,d=drag.current;
  if(!d||d.id!==e.pointerId)return;
  drag.current=null;
  delete el.dataset.dragging;
  if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);
 }
 function start(e){
  const el=e.currentTarget;
  if(e.pointerType!=="mouse"||e.button!==0||el.scrollWidth<=el.clientWidth+1||e.target.closest('button,a,input,select,textarea,[data-inline-scroll="true"]'))return;
  drag.current={id:e.pointerId,x:e.clientX,left:el.scrollLeft,moved:false};
 }
 function move(e){
  const d=drag.current,el=e.currentTarget;
  if(!d||d.id!==e.pointerId)return;
  const delta=e.clientX-d.x;
  if(!d.moved&&Math.abs(delta)<6)return;
  if(!d.moved){d.moved=true;el.dataset.dragging="true";el.setPointerCapture(e.pointerId);}
  if(e.cancelable)e.preventDefault();
  el.scrollLeft=d.left-delta;
 }
 function key(e){
  if(e.target!==e.currentTarget||!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
  const el=rail.current;
  if(el.scrollWidth<=el.clientWidth+1)return;
  e.preventDefault();
  const behavior=window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";
  const width=track.current?.firstElementChild?.getBoundingClientRect().width||240;
  const gap=Number.parseFloat(getComputedStyle(track.current).columnGap)||0;
  if(e.key==="Home"||e.key==="End")el.scrollTo({left:e.key==="Home"?0:el.scrollWidth,behavior});
  else el.scrollBy({left:(e.key==="ArrowRight"?1:-1)*(width+gap),behavior});
 }
 return <section className={"centered-carousel "+className} aria-label={label} aria-roledescription="carousel" tabIndex={0} ref={rail}
  onKeyDown={key} onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}
  onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId){drag.current=null;delete e.currentTarget.dataset.dragging;}}}
  onPointerLeave={e=>{if(!drag.current?.moved)stop(e);}}>
  <div className="centered-carousel-track" ref={track}>{children}</div>
 </section>;
}
