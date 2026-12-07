// After the boot text leaves, it must leave nothing behind in the ball, and its lines must be spaced so the ball shows between them.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
const sizes=[['phone portrait',390,844,true],['phone landscape',844,390,true],['laptop',1440,900,false],['short desktop',1366,650,false],['tall',1080,1920,false],['ultrawide',3440,1440,false]];
for(const [name,width,height,touch] of sizes){
 const browser=await (touch&&width<500&&process.env.WEBKIT!=="0"?webkit:chromium).launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'});
  // Playwright reports itself as automation, which skips the boot. A visitor is not automation.
  await page.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.locator('.boot pre').waitFor();
  // Line spacing: wide enough to see the ball, and every line still fits above the skip hint.
  await page.waitForFunction(()=>document.querySelector('.boot pre')?.textContent?.includes('BOOT eric.exe'),null,{timeout:30000});
  const fit=await page.evaluate(()=>{const pre=document.querySelector('.boot pre'),skip=document.querySelector('.boot-skip'),lh=parseFloat(getComputedStyle(pre).lineHeight),font=parseFloat(getComputedStyle(pre).fontSize);return {lh,font,fits:pre.scrollHeight<=pre.clientHeight+1&&pre.getBoundingClientRect().bottom<=skip.getBoundingClientRect().top+1};});
  assert(fit.fits,name+': every boot line fits on screen');
  assert(fit.lh>=fit.font*1.3,name+': boot lines leave gaps for the ball ('+fit.lh+'px for '+fit.font+'px text)');
  if(height>=800)assert(fit.lh>=30,name+': line spacing is generous on a normal screen ('+fit.lh+'px)');
  // During the wipe the cut follows the text that is left; afterwards nothing stale remains.
  await page.waitForFunction(()=>document.querySelector('.boot')?.dataset.wipe==='1',null,{timeout:30000});
  await page.waitForFunction(()=>!document.querySelector('.boot'),null,{timeout:5000});
  await page.waitForTimeout(500);
  const count=()=>page.evaluate(()=>document.querySelector('.persistent-ball').dataset.maskRects);
  const settled=await count();
  await page.evaluate(()=>window.dispatchEvent(new Event('portfolio-route-frame')));await page.waitForTimeout(250);
  // The page keeps typing itself in after the boot, so the count can differ by a line or two. Left-over boot text would add 17 or more cuts.
  const refreshed=await count();assert(Math.abs(Number(refreshed)-Number(settled))<=3,name+': the ball is cut only by the page text after boot (no leftover boot text): '+settled+' cuts before, '+refreshed+' after a fresh cut');
  // First visit: the ball leaves the boot on its start phase and is upright in the middle of the interactive range.
  await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.uprightAt&&document.querySelector('.persistent-ball canvas')?.dataset.phase==='on',null,{timeout:10000});
  const at=Number(await page.locator('.persistent-ball').getAttribute('data-upright-at'));await page.evaluate(y=>scrollTo(0,y),at);await page.waitForTimeout(800);
  const upright=await page.evaluate(()=>Math.abs(Number(document.querySelector('.persistent-ball canvas').dataset.q.split(',')[3])));assert(upright>.99995,name+': upright after the first boot, at '+at+' px ('+upright+')');
  assert.deepEqual(errors,[],name+': page errors');
  console.log('PASS '+name+': '+fit.lh+'px lines, '+settled+' cuts after boot');
 }finally{await browser.close();}
}
