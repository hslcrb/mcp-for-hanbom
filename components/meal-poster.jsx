"use client";
import {useState} from "react";
import {HoverText} from "./ui/hover-text.jsx";
import {AutoScrollText} from "./ui/auto-scroll-text.jsx";
import {SkeletonLine} from "./ui/loading-skeleton.jsx";
import {mealDate} from "../lib/meal-gallery.mjs";

const dateLabel=card=>[card.weekday,card.day].filter(Boolean).join(" ");

export function MealPoster({card}){
 const [imageState,setImageState]=useState("pending");
 const loaded=Boolean(card.photo)&&imageState==="loaded";
 const photoState=loaded?"loaded":imageState==="error"?"error":card.photo?"pending":"none";
 const dishes=card.sideDishes.length?card.sideDishes:card.dishes.length?[]:["식단 내용이 없습니다."];
 return <article className="meal-poster" data-state="ready" data-palette={card.palette} data-photo={photoState}
  aria-label={[card.full,card.mealType,card.title].filter(Boolean).join(" · ")}>
  {card.photo&&imageState!=="error"&&<img className="meal-poster-photo" src={card.photo} alt="" referrerPolicy="no-referrer" draggable={false} loading="lazy" decoding="async" onLoad={()=>setImageState("loaded")} onError={()=>setImageState("error")}/>}
  <div className="meal-poster-shade" aria-hidden="true"/>
  <div className="meal-poster-menu">
   <ul>{dishes.map((dish,index)=><li key={index}><HoverText>{dish}</HoverText></li>)}</ul>
  </div>
  <div className="meal-poster-gradient" aria-hidden="true"/>
  <div className="meal-poster-footer">
   <AutoScrollText className="meal-poster-title">{card.title}</AutoScrollText>
   <time className="meal-poster-date" dateTime={card.full||undefined}><AutoScrollText hoverWeight={700}>{dateLabel(card)}</AutoScrollText></time>
  </div>
 </article>;
}

/** Same geometry and warm palette as the data card, without pretending to know a dish. */
export function MealPosterSkeleton({date,index=0}){
 const card=mealDate(date);
 return <article className="meal-poster meal-poster-skeleton" data-state="loading" data-palette={index%6} aria-hidden="true">
  <div className="meal-poster-menu"><div className="meal-skeleton-lines">
   {["58%","88%","67%","75%","47%"].map((width,i)=><SkeletonLine key={i} width={width} height="1.08em"/>)}
  </div></div>
  <div className="meal-poster-gradient" aria-hidden="true"/>
  <div className="meal-poster-footer"><SkeletonLine width="75%" height="1.15em" className="meal-skeleton-title"/>
   <time className="meal-poster-date" dateTime={card.full||undefined}>{dateLabel(card)}</time>
  </div>
 </article>;
}
