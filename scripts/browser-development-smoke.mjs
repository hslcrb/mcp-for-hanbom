/** Playwright scenario for the public editorial reader. */
export default async function verifyDevelopment({page}){
 const checks=[],errors=[];
 const check=(name,pass,detail)=>{checks.push({name,pass:Boolean(pass),detail});if(!pass)throw Error(name+" "+JSON.stringify(detail));};
 page.on("pageerror",e=>errors.push(e.message));
 await page.setViewportSize({width:1440,height:1000});
 await page.goto("https://data.hanbom.rhee.life/development",{waitUntil:"load"});
 await page.evaluate(()=>document.fonts.ready);
 const layout=()=>page.evaluate(()=>{
  const root=document.querySelector(".journal-page"),main=document.querySelector(".journal-layout"),sidebar=document.querySelector(".journal-sidebar"),prose=document.querySelector(".journal-prose"),footer=document.querySelector(".journal-footer");
  return {count:Number(root.dataset.journalEntries),sections:prose.querySelectorAll(".journal-entry").length,columns:getComputedStyle(main).gridTemplateColumns,sidebar:getComputedStyle(sidebar).position,header:getComputedStyle(document.querySelector(".journal-header")).position,viewport:innerWidth,document:document.documentElement.scrollWidth,font:getComputedStyle(prose).fontFamily,headingFont:getComputedStyle(prose.querySelector("h1")).fontFamily,paper:getComputedStyle(root).backgroundColor,ink:getComputedStyle(root).color,footer:getComputedStyle(footer).backgroundColor};
 });
 await page.locator('[data-theme-choice="light"]').click();
 const light=await layout();
 check("desktop journal and original content",light.count>=26&&light.count===light.sections&&light.sidebar==="sticky"&&light.header==="sticky"&&light.document<=light.viewport+1,light);
 check("light palette",light.paper==="rgb(255, 255, 255)");
 check("global font",light.font===light.headingFont&&light.font.includes("Pretendard GOV Variable"));
 await page.locator('[data-theme-choice="dark"]').click();
 const dark=await layout();
 check("dark palette and inverse footer",dark.paper!==light.paper&&dark.ink!==light.ink&&dark.footer!==light.footer,dark);
 await page.reload({waitUntil:"load"});
 await page.locator('[data-theme-choice="dark"][aria-pressed="true"]').waitFor();
 check("theme persists",await page.locator("html").getAttribute("data-theme")==="dark");
 const href=await page.locator(".journal-date[open] li a").first().getAttribute("href");
 await page.locator(".journal-date[open] li a").first().click();
 check("contents anchor",await page.evaluate(h=>Boolean(document.getElementById(h.slice(1)))&&location.hash===h,href));
 await page.setViewportSize({width:390,height:844});
 const mobile=await layout();check("mobile reader",mobile.sidebar==="static"&&mobile.document<=mobile.viewport+1,mobile);
 await page.locator('[data-theme-choice="system"]').click();
 await page.emulateMedia({colorScheme:"light"});const autoLight=await layout();
 await page.emulateMedia({colorScheme:"dark"});const autoDark=await layout();
 check("automatic system palette",autoLight.paper!==autoDark.paper);
 check("browser exceptions",errors.length===0,errors);
 return {checks,errors};
}
