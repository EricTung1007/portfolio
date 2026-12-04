import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:740},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  await page.goto(base);const input=page.locator('.hidden-shell input');await input.scrollIntoViewIfNeeded();
  await input.fill('gravity enabled');await input.press('Enter');await page.waitForFunction(()=>document.documentElement.dataset.gravityDock==='compact');
  await page.evaluate(()=>{window.keyboardWorld=document.querySelector('.gravity-world');window.keyboardInput=document.querySelector('.hidden-shell input');window.keyboardCamera=window.keyboardWorld.dataset.camera;});
  await input.tap();await input.fill('draft');
  // Headless browsers do not expose a real OS keyboard. Inject only the
  // visual viewport readings/events, leaving CSS, focus and the world real.
  const inject=async(height,top,event)=>page.evaluate(({height,top,event})=>{const v=visualViewport;Object.defineProperty(v,'height',{configurable:true,get:()=>height});Object.defineProperty(v,'offsetTop',{configurable:true,get:()=>top});v.dispatchEvent(new Event(event));},{height,top,event});
  for(const mode of ['earth','moon','zero','reverse']){
   await page.evaluate(mode=>window.dispatchEvent(new CustomEvent('portfolio-gravity',{detail:mode})),mode);
   await page.waitForFunction(mode=>document.querySelector('.gravity-world')?.dataset.mode===mode,mode);
   for(const [height,top,event] of [[440,0,'resize'],[400,35,'scroll'],[500,10,'resize'],[740,0,'resize']]){
    await inject(height,top,event);
    const expected=740-height-top;
    await page.waitForFunction(expected=>{const footer=document.querySelector('.site-footer'),input=document.querySelector('.hidden-shell input');return Math.abs(parseFloat(getComputedStyle(footer).bottom)-expected)<1&&Math.abs(footer.getBoundingClientRect().bottom-(innerHeight-expected))<2&&input.getBoundingClientRect().bottom<=innerHeight-expected+1;},expected);
    assert(await input.evaluate(el=>el===window.keyboardInput&&document.activeElement===el&&el.value==='draft'),'same focused input and draft');
    assert(await page.evaluate(()=>window.keyboardWorld===document.querySelector('.gravity-world')&&window.keyboardWorld.dataset.camera===window.keyboardCamera),'same physical world and camera');
    assert(await input.evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===el;}),'input remains tappable');
   }
  }
  await page.evaluate(()=>{delete visualViewport.height;delete visualViewport.offsetTop;visualViewport.dispatchEvent(new Event('resize'));});
  await input.blur();await page.waitForFunction(()=>Math.abs(parseFloat(getComputedStyle(document.querySelector('.site-footer')).bottom))<1);
  console.log('PASS '+name+': shared visual viewport anchor, four gravity modes, keyboard resize/pan/close, original focused input and camera');
 }finally{await browser.close();}
}
