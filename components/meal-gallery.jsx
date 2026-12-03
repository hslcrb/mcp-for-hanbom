"use client";
import {FanGallery} from "./ui/fan-gallery";
import {mealCard,mealLabel} from "../lib/meal-gallery.mjs";
export function MealGallery({items}){
 if(!items?.length)return <div className="neis-empty">선택한 조건에 해당하는 나이스 데이터가 없습니다.</div>;
 const cards=items.map(mealCard);
 return <><div className="meal-fan-wrap"><FanGallery key={JSON.stringify(cards)} title="급식 식단" cards={cards} interval={0}/></div><section className="meal-details" aria-label="급식 상세 영양·원산지">
 {items.map((item,i)=><details key={mealLabel(item)+"-"+i}><summary>{mealLabel(item)} · 영양 및 원산지 상세</summary><ul className="neis-card-list">{(item.dishes||[]).map((dish,j)=><li key={j}>{dish}</li>)}</ul>{item.calories&&<p className="neis-card-note">{item.calories}</p>}{item.nutrition?.length>0&&<p className="neis-card-note">영양: {item.nutrition.join(" · ")}</p>}{item.origin?.length>0&&<p className="neis-card-note">원산지: {item.origin.join(" / ")}</p>}</details>)}
 </section></>;
}
