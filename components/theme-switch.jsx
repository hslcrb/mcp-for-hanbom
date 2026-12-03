"use client";
import {useEffect,useState} from "react";
const key="hanbom-color-theme-v1";
export function ThemeSwitch(){
 const [mode,setMode]=useState("system");
 useEffect(()=>{try{const stored=localStorage.getItem(key);if(stored==="light"||stored==="dark")setMode(stored);}catch{}},[]);
 useEffect(()=>{
  const root=document.documentElement,media=window.matchMedia("(prefers-color-scheme: dark)");
  const paint=()=>{if(mode==="system")root.removeAttribute("data-theme");else root.setAttribute("data-theme",mode);const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=mode==="dark"||(mode==="system"&&media.matches)?"#13161b":"#ffffff";};
  paint();media.addEventListener("change",paint);return()=>media.removeEventListener("change",paint);
 },[mode]);
 function choose(value){setMode(value);try{if(value==="system")localStorage.removeItem(key);else localStorage.setItem(key,value);}catch{}}
 return <div className="theme-toolbar"><div className="theme-options" role="group" aria-label="화면 테마">{[["system","자동"],["light","라이트"],["dark","다크"]].map(([value,label])=><button type="button" key={value} className="theme-option" data-theme-choice={value} aria-pressed={mode===value} onClick={()=>choose(value)}>{label}</button>)}</div></div>;
}
