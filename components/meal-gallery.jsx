"use client";
import {useEffect,useMemo,useState} from "react";
import {FanGallery} from "./ui/fan-gallery";
import {mealCard,mealLabel,loadMealFonts,renderMealCard} from "../lib/meal-gallery.mjs";
export function MealGallery({items}){
 const fallback=useMemo(()=>(items||[]).map(mealCard),[items]);
 const [rendered,setRendered]=useState(null);
 useEffect(()=>{
  let active=true;
  if(!items?.length)return;
  const prepare=async()=>{
   try{await document.fonts.ready;}catch{}
   const loaded=await loadMealFonts(items);
   if(!active)return;
   const cards=loaded?items.map((item,i)=>renderMealCard(item,i)):fallback;
   setRendered({items,cards,loaded:loaded&&cards.every(c=>c.src.startsWith("data:image/png;"))});
  };
  prepare();return()=>{active=false;};
 },[items,fallback]);
 if(!items?.length)return <div className="neis-empty">선택한 조건에 해당하는 나이스 데이터가 없습니다.</div>;
 const ready=rendered?.items===items;
 const cards=ready?rendered.cards:fallback;
 const galleryKey=JSON.stringify(fallback.map(({label,tags})=>[label,tags]));
 return <><div className="meal-fan-wrap" data-meal-font={ready&&rendered.loaded?"pretendard-gov":"fallback"}><FanGallery key={galleryKey} title="급식 식단" cards={cards} interval={0}/></div><section className="meal-details" aria-label="급식 상세 영양·원산지">
 {items.map((item,i)=><details key={mealLabel(item)+"-"+i}><summary>{mealLabel(item)} · 영양 및 원산지 상세</summary><ul className="neis-card-list">{(item.dishes||[]).map((dish,j)=><li key={j}>{dish}</li>)}</ul>{item.calories&&<p className="neis-card-note">{item.calories}</p>}{item.nutrition?.length>0&&<p className="neis-card-note">영양: {item.nutrition.join(" · ")}</p>}{item.origin?.length>0&&<p className="neis-card-note">원산지: {item.origin.join(" / ")}</p>}</details>)}
 </section></>;
}
