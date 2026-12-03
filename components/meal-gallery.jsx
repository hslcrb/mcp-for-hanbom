"use client";
import {mealCard} from "../lib/meal-gallery.mjs";
import {CenteredCarousel} from "./ui/centered-carousel.jsx";
import {MealPoster} from "./meal-poster.jsx";

/** Bind NEIS records to independent cards; the carousel accepts any count. */
export function MealGallery({items}){
 if(!items?.length)return <div className="neis-empty">선택한 조건에 해당하는 나이스 데이터가 없습니다.</div>;
 return <CenteredCarousel className="meal-carousel" label="급식 식단">
  {items.map((item,index)=>{const card=mealCard(item,index);return <MealPoster key={JSON.stringify([item.date,item.meal_type,index,card.photo])} card={card}/>;})}
 </CenteredCarousel>;
}
