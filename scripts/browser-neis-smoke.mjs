/**
 * Cloudflare Browser Run Playwright runner. No credentials in this file.
 * Pass the exported function's source to the /browser-rendering/script endpoint
 * as code, library=playwright, timeout=90000.
 */
export default async function verifyNeis({page}){
 const checks=[],errors=[];
 const check=(name,pass,detail)=>{checks.push({name,pass:!!pass,detail});if(!pass)throw Error(name);};
 const wait=()=>page.locator('#neis-results[aria-busy="false"]').waitFor({timeout:20000});
 page.on("pageerror",e=>errors.push(e.message));
 await page.setViewportSize({width:1440,height:1000});
 await page.goto("https://data.hanbom.rhee.life/neis",{waitUntil:"domcontentloaded"});
 await page.locator('[data-neis-tab="meals"]').click();await wait();
 const fan=page.locator('.meal-fan-wrap [aria-roledescription="carousel"]');
 await fan.waitFor({timeout:20000});
 const count=await fan.locator('[data-fan-index]').count();
 check("live meal data",count>0,count);
 const label=()=>page.locator('.meal-fan-wrap section p').first().innerText();
 if(count>=2){
  let before=await label();await page.locator('.meal-fan-wrap button[aria-label="Next"]').click();await page.waitForTimeout(1400);
  check("next arrow",before!==await label());
  before=await label();await fan.focus();await page.keyboard.press("ArrowLeft");await page.waitForTimeout(1400);check("keyboard",before!==await label());
  await fan.scrollIntoViewIfNeeded();const b=await fan.boundingBox();before=await label();
  await page.mouse.move(b.x+b.width*.6,b.y+80);await page.mouse.down();await page.mouse.move(b.x+b.width*.6-320,b.y+80,{steps:8});await page.mouse.up();await page.waitForTimeout(1400);check("pointer drag",before!==await label());
 }
 await page.locator('.meal-details details summary').first().click();check("details",await page.locator('.meal-details details[open]').count()===1);
 const dims=()=>page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth}));
 let size=await dims();check("desktop overflow",size.document<=size.viewport+1,size);
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);
 size=await dims();check("mobile overflow",size.document<=size.viewport+1,size);
 await page.locator('[data-theme-choice="dark"]').click();check("dark theme",await page.locator("html").getAttribute("data-theme")==="dark");
 await page.reload({waitUntil:"domcontentloaded"});await page.locator('[data-theme-choice="dark"][aria-pressed="true"]').waitFor({timeout:10000});check("theme persistence",await page.locator("html").getAttribute("data-theme")==="dark");
 await page.goto("https://mcp.hanbom.rhee.life/neis",{waitUntil:"domcontentloaded"});await page.locator('[data-neis-tab="meals"]').click();await wait();await fan.waitFor({timeout:20000});
 await page.locator('#neis-range').selectOption("day");await page.locator('#neis-go').click();await wait();
 check("live day results",await page.locator('#neis-status').innerText().then(s=>s.includes("출처")));
 const pattern="**/api/neis/meals?*";
 await page.route(pattern,route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({items:[],count:0})}));
 try{await page.locator('#neis-go').click();await wait();await page.locator('#neis-results .neis-empty').waitFor();check("empty fixture",await fan.count()===0);}finally{await page.unroute(pattern);}
 await page.locator('[data-neis-tab="school"]').click();await wait();check("school tab",await page.locator('#neis-results').innerText().then(s=>s.includes("한봄고등학교"))&&await fan.count()===0);
 check("browser JS exceptions",errors.length===0,errors);
 return {checks,errors};
}
