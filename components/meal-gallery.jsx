"use client";
import {mealCard} from "../lib/meal-gallery.mjs";
import {CenteredCarousel} from "./ui/centered-carousel.jsx";
import {MealPoster,MealPosterSkeleton} from "./meal-poster.jsx";

/** Keep the same carousel mounted while loading or refreshing its independent cards. */
export function MealGallery({items,loading=false,placeholderDates=[]}){
 const pending=loading&&!items;
 if(!pending&&!items?.length)return <div className="neis-empty">선택한 조건에 해당하는 나이스 데이터가 없습니다.</div>;
 return <CenteredCarousel className="meal-carousel" label="급식 식단">
  {pending?placeholderDates.map((date,index)=><MealPosterSkeleton key={"loading:"+date} date={date} index={index}/>):items.map((item,index)=>{const card=mealCard(item,index);return <MealPoster key={JSON.stringify([item.date,item.meal_type,index,card.photo])} card={card}/>;})}
 </CenteredCarousel>;
}
