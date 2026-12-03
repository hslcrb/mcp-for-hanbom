"use client";
import {useId,useState} from "react";

/* Reserve the heavy glyph metrics before hover to keep neighboring lines stable. */
function HoverText({children,className=""}){
 return <span className={"meal-poster-text "+className} data-text={children}><span className="meal-poster-text-value">{children}</span></span>;
}

export function MealPoster({card}){
 const menuId=useId();
 const [imageState,setImageState]=useState("pending");
 const [hovered,setHovered]=useState(false);
 const [focused,setFocused]=useState(false);
 const [expanded,setExpanded]=useState(false);
 const loaded=Boolean(card.photo)&&imageState==="loaded";
 const reveal=!loaded||hovered||focused||expanded;
 const dishes=card.sideDishes.length?card.sideDishes:card.dishes.length?[]:["식단 내용이 없습니다."];
 const footer=<><HoverText className="meal-poster-title">{card.title}</HoverText><span className="meal-poster-date"><time dateTime={card.full||undefined}>{card.weekday} <span className="meal-poster-day">{card.day}</span></time></span></>;
 function close(){setExpanded(false);setHovered(false);setFocused(false);}
 return <article className="meal-poster" data-palette={card.palette} data-photo={loaded?"loaded":imageState==="error"?"error":card.photo?"pending":"none"} data-reveal={reveal} aria-label={[card.full,card.mealType,card.title].filter(Boolean).join(" · ")}
  onPointerLeave={()=>setHovered(false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);}}
  onKeyDown={e=>{if(e.key==="Escape"&&loaded&&reveal){e.stopPropagation();if(e.target.closest(".meal-poster-menu"))e.currentTarget.querySelector("button.meal-poster-footer")?.focus();close();}}}>
  {card.photo&&imageState!=="error"&&<img className="meal-poster-photo" src={card.photo} alt="" referrerPolicy="no-referrer" draggable={false} loading="lazy" decoding="async" onLoad={()=>setImageState("loaded")} onError={()=>{setImageState("error");close();}}/>}
  <div className="meal-poster-shade" aria-hidden="true"/>
  <div className="meal-poster-menu" id={menuId} aria-hidden={!reveal} inert={!reveal} tabIndex={reveal&&dishes.length>0?0:undefined}>
   <ul>{dishes.map((dish,index)=><li key={index}><HoverText>{dish}</HoverText></li>)}</ul>
  </div>
  <div className="meal-poster-gradient" aria-hidden="true"/>
  {loaded?<button className="meal-poster-footer" type="button" aria-label={card.title+" · "+card.weekday+" "+card.day+" · 상세 식단"} aria-expanded={reveal} aria-controls={menuId}
    onPointerEnter={e=>{if(e.pointerType==="mouse"||e.pointerType==="pen")setHovered(true);}}
    onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))setFocused(true);}}
    onClick={()=>{if(expanded){close();}else{setExpanded(true);}}}>{footer}</button>:<div className="meal-poster-footer">{footer}</div>}
 </article>;
}
