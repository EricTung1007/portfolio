import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('artifacts/ui',{recursive:true});
const base='http://127.0.0.1:4173/portfolio/';
const equalPose=(a,b,t=.004)=>Math.abs(a.reduce((sum,v,i)=>sum+v*b[i],0))>1-t;
for(const [name,engine,viewport,touch] of [['desktop',chromium,{width:1440,height:900},false],['phone',webkit,{width:390,height:844},true]]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);const holder=page.locator('.persistent-ball'),ball=holder.locator('canvas');
  await ball.waitFor();await page.waitForFunction(()=>+document.querySelector('.persistent-ball canvas')?.dataset.ballDiameter>0);
  const geometry=()=>ball.evaluate(c=>{const r=c.getBoundingClientRect();return {x:r.left+Number(c.dataset.ballCenterX),y:r.top+Number(c.dataset.ballCenterY),diameter:Number(c.dataset.ballDiameter)};});
  const pose=()=>ball.evaluate(c=>c.dataset.q.split(',').map(Number));
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);const anchored=await geometry();await ball.evaluate(c=>window.originalBall=c);
  await holder.getByRole('button',{name:'Rotate right',exact:true}).click();await holder.getByRole('button',{name:'Rotate right',exact:true}).click();await page.waitForTimeout(120);
  const before=await pose();assert(!equalPose(before,[0,0,0,1]),'start from a deliberately rotated pose');
  await page.evaluate(()=>window.scrollTo({top:200,behavior:'instant'}));await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='true'&&Number(document.querySelector('.persistent-ball')?.dataset.scrollDistance)>=190);
  await page.waitForTimeout(400);assert.deepEqual(await geometry(),anchored);assert(!equalPose(await pose(),before),'scroll changes pose');assert(Number(await holder.evaluate(e=>getComputedStyle(e).opacity))<.6);
  assert.equal(await ball.getAttribute('tabindex'),'-1');assert(await holder.evaluate(e=>e.inert));assert.equal(await ball.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  assert(Number(await holder.getAttribute('data-mask-rects'))>0,'foreground is protected by real text rectangles');
  await page.screenshot({path:'artifacts/ui/persistent-background-'+name+'.png'});
  const mid=await pose();await page.waitForTimeout(200);assert(equalPose(await pose(),mid),'scroll-linked rotation rests when scrolling stops');
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='false');await page.waitForTimeout(400);assert(equalPose(await pose(),before),'reverse scroll returns to the user pose, not identity');assert.deepEqual(await geometry(),anchored);
  await page.locator('.header-inner nav a[href="#/chat"]').click();await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.context==='ai');await page.waitForTimeout(350);assert(await ball.evaluate(c=>c===window.originalBall));assert.deepEqual(await geometry(),anchored);assert(equalPose(await pose(),before),'route preserves orientation');
  assert(await page.locator('.rpg-input input').isVisible());await page.screenshot({path:'artifacts/ui/persistent-ai-'+name+'.png'});
  await page.locator('.header-inner nav a[href="#/weekly"]').click();await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='true');await page.waitForTimeout(350);assert.deepEqual(await geometry(),anchored);assert(await holder.evaluate(e=>e.inert));assert(await ball.evaluate(c=>c===window.originalBall));
  await page.locator('.header-inner nav a[href="#/portfolio"]').click();await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='false');assert(equalPose(await pose(),before));assert.deepEqual(await geometry(),anchored);
  await page.emulateMedia({reducedMotion:'reduce'});const reduced=await pose();await page.evaluate(()=>window.scrollTo({top:300,behavior:'instant'}));await page.waitForTimeout(200);assert(equalPose(await pose(),reduced),'reduced motion disables scroll rotation');
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-gravity',{detail:'zero'})));const world=page.locator('.gravity-world');await world.waitFor();assert.equal(await world.locator('[data-source=ball-canvas]').count(),1);assert.equal(await holder.evaluate(e=>getComputedStyle(e).visibility),'hidden');await page.getByRole('button',{name:'Reset page',exact:true}).click();await world.waitFor({state:'detached'});assert(await ball.evaluate(c=>c===window.originalBall));
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('PASS '+name+': one persistent canvas, tilted scroll rotation, reversal, fixed geometry, text mask, route continuity, noninteractive background, reduced motion and gravity handoff');
 }finally{await browser.close();}
}
