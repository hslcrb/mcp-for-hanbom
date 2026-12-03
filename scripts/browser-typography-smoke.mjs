/**
 * Browser Run Playwright script. Pass the exported function's source as the
 * endpoint code argument with library=playwright.
 */
export default async function verifyTypography({page}){
 const out=[],errors=[],resources=new Map();
 const expected='"Pretendard GOV Variable", "Pretendard GOV", -apple-system, BlinkMacSystemFont, system-ui, Roboto, "Helvetica Neue", "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", sans-serif';
 page.on("pageerror",e=>errors.push(e.message));
 page.on("response",r=>{if(r.url().includes("cdn.jsdelivr.net")&&/pretendard/i.test(r.url()))resources.set(r.url(),r.status());});
 for(const host of ["data.hanbom.rhee.life","mcp.hanbom.rhee.life"]){
  for(const path of ["/","/neis","/universities","/mcp-setup"]){
   const res=await page.goto("https://"+host+path,{waitUntil:"load",timeout:30000});
   const fonts=await page.evaluate(async()=>{
    await document.fonts.ready;
    const faces=await document.fonts.load('400 16px "Pretendard GOV Variable"',"한봄 학교 교육정보 가나다 ABC");
    const nodes=[...document.querySelectorAll("body, h1, h2, p, button, input, select, a, label, .setup-field-value")];
    const root=getComputedStyle(document.documentElement).fontFamily;
    return {root,nodes:nodes.length,mismatches:nodes.filter(el=>getComputedStyle(el).fontFamily!==root).length,loaded:faces.length,allLoaded:faces.length>0&&faces.every(f=>f.status==="loaded"),marker:!!document.querySelector("#hanbom-global-typography")};
   });
   if(res.status()!==200||fonts.root!==expected||fonts.mismatches||!fonts.allLoaded||!fonts.marker)throw Error("Typography check failed "+host+path+" "+JSON.stringify(fonts));
   out.push({host,path,status:res.status(),...fonts});
  }
 }
 await page.goto("https://data.hanbom.rhee.life/neis",{waitUntil:"load"});
 await page.locator('[data-neis-tab="meals"]').click();
 await page.locator(".meal-poster").first().waitFor({timeout:25000});
 const meal=await page.evaluate(async()=>{
  const root=getComputedStyle(document.documentElement).fontFamily;
  const nodes=[...document.querySelectorAll(".meal-poster-title,.meal-poster-date,.meal-poster-menu li")];
  await document.fonts.ready;
  const faces=await document.fonts.load('450 21px "Pretendard GOV Variable"',nodes.map(n=>n.textContent).join(""));
  return {nodes:nodes.length,mismatches:nodes.filter(n=>getComputedStyle(n).fontFamily!==root).length,root,loaded:faces.length>0&&faces.every(f=>f.status==="loaded"),cards:document.querySelectorAll(".meal-poster").length};
 });
 if(meal.root!==expected||!meal.cards||!meal.nodes||meal.mismatches||!meal.loaded||errors.length)throw Error("Meal font or browser error "+JSON.stringify({meal,errors}));
 return {pages:out.length,matchedNodes:out.reduce((n,x)=>n+x.nodes,0),out,meal,resources:[...resources.values()].reduce((acc,x)=>(acc[x]=(acc[x]||0)+1,acc),{}),errors};
}
