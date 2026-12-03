"use client";
import {useRef,useState} from "react";
import {mealCard} from "../lib/meal-gallery.mjs";

function MealPoster({card}){
 const [imageState,setImageState]=useState("pending");
 const [hovered,setHovered]=useState(false);
 const [focused,setFocused]=useState(false);
 const [expanded,setExpanded]=useState(false);
 const loaded=Boolean(card.photo)&&imageState==="loaded";
 const reveal=!loaded||hovered||focused||expanded;
 const dishes=card.sideDishes.length?card.sideDishes:card.dishes.length?[]:["식단 내용이 없습니다."];
 return <article className="meal-poster" data-palette={card.palette} data-photo={loaded?"loaded":imageState==="error"?"error":card.photo?"pending":"none"} data-reveal={reveal} aria-label={[card.full,card.mealType,card.title].filter(Boolean).join(" · ")} onPointerLeave={()=>setHovered(false)}>
  {card.photo&&imageState!=="error"&&<img className="meal-poster-photo" src={card.photo} alt="" loading="lazy" decoding="async" onLoad={()=>setImageState("loaded")} onError={()=>{setImageState("error");setHovered(false);setFocused(false);setExpanded(false);}}/>}
  <div className="meal-poster-shade" aria-hidden="true"/>
  <div className="meal-poster-menu" aria-hidden={!reveal} tabIndex={reveal&&dishes.length>0?0:undefined}>
   <ul>{dishes.map((dish,index)=><li key={index}>{dish}</li>)}</ul>
  </div>
  <div className="meal-poster-gradient" aria-hidden="true"/>
  {loaded?<button className="meal-poster-footer" type="button" aria-label={card.title+" · "+card.weekday+" "+card.day+" · 상세 식단"} aria-expanded={reveal} onPointerEnter={e=>{if(e.pointerType==="mouse"||e.pointerType==="pen")setHovered(true);}} onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))setFocused(true);}} onBlur={()=>setFocused(false)} onClick={()=>setExpanded(v=>!v)} onKeyDown={e=>{if(e.key==="Escape"){setExpanded(false);setHovered(false);setFocused(false);}}}>
   <span className="meal-poster-title">{card.title}</span><span className="meal-poster-date"><time dateTime={card.full||undefined}>{card.weekday} <span className="meal-poster-day">{card.day}</span></time></span>
  </button>:<div className="meal-poster-footer"><span className="meal-poster-title">{card.title}</span><span className="meal-poster-date"><time dateTime={card.full||undefined}>{card.weekday} <span className="meal-poster-day">{card.day}</span></time></span></div>}
 </article>;
}

export function MealGallery({items}){
 const rail=useRef(null);
 const drag=useRef(null);
 const moved=useRef(false);
 function start(e){
  if(e.pointerType!=="mouse"||e.button!==0||e.target.closest("button"))return;
  drag.current={x:e.clientX,left:e.currentTarget.scrollLeft,id:e.pointerId};
  moved.current=false;
 }
 function move(e){
  const d=drag.current;if(!d||d.id!==e.pointerId)return;
  if(!moved.current&&Math.abs(e.clientX-d.x)<7)return;
  if(!moved.current){moved.current=true;e.currentTarget.setPointerCapture(e.pointerId);}
  e.currentTarget.scrollLeft=d.left+d.x-e.clientX;
 }
 function end(e){
  if(drag.current?.id===e.pointerId)drag.current=null;
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
 }
 function key(e){
  if(e.target!==e.currentTarget||!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
  e.preventDefault();
  const el=rail.current;
  const behavior=window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";
  const step=(el.firstElementChild?.getBoundingClientRect().width||240)+16;
  if(e.key==="Home"||e.key==="End")el.scrollTo({left:e.key==="Home"?0:el.scrollWidth,behavior});
  else el.scrollBy({left:e.key==="ArrowRight"?step:-step,behavior});
 }
 if(!items?.length)return <div className="neis-empty">선택한 조건에 해당하는 나이스 데이터가 없습니다.</div>;
 return <section className="meal-carousel" aria-label="급식 식단" aria-roledescription="carousel" tabIndex={0} ref={rail} onKeyDown={key} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={()=>{drag.current=null;}} onPointerLeave={()=>{if(!moved.current)drag.current=null;}}>
  {items.map((item,index)=>{const card=mealCard(item,index);return <MealPoster key={JSON.stringify([item.date,item.meal_type,index,card.photo])} card={card}/>;})}
 </section>;
}
