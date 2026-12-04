import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('artifacts/ui',{recursive:true});
const base='http://127.0.0.1:4173/portfolio/';
const sameGeometry=(actual,expected)=>{for(const k of ['x','y','diameter'])assert(Math.abs(actual[k]-expected[k])<1.5,k+' geometry drift: '+actual[k]+' vs '+expected[k]);};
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
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);const initial=await geometry();assert(Math.abs(initial.x-viewport.width/2)<10&&Math.abs(initial.y-viewport.height/2)<2,'ball is centered on both viewport axes');assert(await page.evaluate(()=>document.querySelector('.intro-copy').getBoundingClientRect().bottom<=document.querySelector('.home .ball-slot').getBoundingClientRect().top),'identity precedes the empty window');assert.equal(await holder.getAttribute('data-background'),'true','identity is foreground before the ball window');assert(initial.diameter>(touch?320:500),'larger physical ball');
  const travel=await page.locator('.home .ball-slot').evaluate(el=>Math.max(0,scrollY+el.getBoundingClientRect().top-(document.querySelector('.site-header')?.getBoundingClientRect().bottom??0)));await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),travel);await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='false');await page.waitForTimeout(400);const anchored=await geometry();sameGeometry(anchored,initial);await ball.evaluate(c=>window.originalBall=c);
  await holder.getByRole('button',{name:'Rotate right',exact:true}).click();await holder.getByRole('button',{name:'Rotate right',exact:true}).click();await page.waitForTimeout(120);
  const before=await pose();assert(!equalPose(before,[0,0,0,1]),'start from a deliberately rotated pose');
  const passed=travel+await page.locator('.home .ball-slot').evaluate(el=>el.offsetHeight)+100;await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),passed);await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='true'&&Number(document.querySelector('.persistent-ball')?.dataset.scrollDistance)>=190);
  await page.waitForTimeout(400);sameGeometry(await geometry(),anchored);assert(!equalPose(await pose(),before),'scroll changes pose');assert(Math.abs(Number(await holder.evaluate(e=>getComputedStyle(e).opacity))-.43)<.025,'background stays visible');assert(Math.abs(Number(await holder.evaluate(e=>getComputedStyle(e).opacity))-Number(await page.locator('.cursor-trace').evaluate(e=>getComputedStyle(e).opacity)))<.025,'trail shares ball opacity');
  assert.equal(await ball.getAttribute('tabindex'),'-1');assert(await holder.evaluate(e=>e.inert));assert.equal(await ball.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  await page.waitForFunction(()=>Number(document.querySelector('.persistent-ball')?.dataset.maskRects)>0);
  await page.screenshot({path:'artifacts/ui/persistent-background-'+name+'.png'});
  const mid=await pose();await page.waitForTimeout(200);assert(equalPose(await pose(),mid),'scroll-linked rotation rests when scrolling stops');
  await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),travel);await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='false');await page.waitForTimeout(400);assert(equalPose(await pose(),before),'reverse scroll returns to the user pose, not identity');sameGeometry(await geometry(),anchored);
  await page.locator('.header-inner nav a[href="#/chat"]').click();await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.context==='ai');await page.waitForTimeout(350);assert(await ball.evaluate(c=>c===window.originalBall));sameGeometry(await geometry(),anchored);assert(equalPose(await pose(),before),'route preserves orientation');
  const composer=page.locator('.rpg-input input'),chat=page.locator('.chat-scroll');assert(await composer.isVisible());await page.getByRole('button',{name:'[ball]',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='false');const aiBefore=await ball.getAttribute('data-q');await holder.getByRole('button',{name:'Rotate right',exact:true}).click();await page.waitForFunction(q=>document.querySelector('.persistent-ball canvas')?.dataset.q!==q,aiBefore);await holder.getByRole('button',{name:'Rotate left',exact:true}).click();await page.waitForTimeout(150);
  await page.screenshot({path:'artifacts/ui/persistent-ai-'+name+'.png'});
  await composer.fill('Who is Eric?');await composer.press('Enter');await page.locator('.rpg-message.assistant').waitFor();
  for(let i=0;i<5;i++){await composer.fill('What is his experience?');await composer.press('Enter');}
  await chat.evaluate(el=>el.scrollTop=el.scrollHeight);await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='true');await page.waitForTimeout(350);
  sameGeometry(await geometry(),anchored);assert(await holder.evaluate(e=>e.inert));assert(Number(await holder.evaluate(e=>getComputedStyle(e).opacity))<.6);assert(await composer.isVisible());
  await page.screenshot({path:'artifacts/ui/persistent-ai-conversation-'+name+'.png'});
  await chat.evaluate(el=>el.scrollTop=0);await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='false');sameGeometry(await geometry(),anchored);
  if(touch){await composer.focus();await page.setViewportSize({width:viewport.width,height:viewport.height-280});await page.waitForTimeout(250);sameGeometry(await geometry(),anchored);assert(await composer.isVisible());await page.setViewportSize(viewport);await composer.blur();await page.waitForTimeout(250);sameGeometry(await geometry(),anchored);}
  await page.locator('.header-inner nav a[href="#/portfolio"]').click();await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.context==='home');
  await page.locator('.header-inner nav a[href="#/chat"]').click();await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.context==='ai');assert.equal(await page.locator('.rpg-message.assistant').count(),6,'conversation survives returning home');
  await chat.evaluate(el=>el.scrollTop=0);
  await page.locator('.header-inner nav a[href="#/weekly"]').click();await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='true');await page.waitForTimeout(350);sameGeometry(await geometry(),anchored);assert(await holder.evaluate(e=>e.inert));assert(await ball.evaluate(c=>c===window.originalBall));
  await page.locator('.header-inner nav a[href="#/portfolio"]').click();await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='true');await page.waitForTimeout(350);assert(await ball.evaluate(c=>c===window.originalBall));sameGeometry(await geometry(),initial);assert(equalPose(await pose(),before));
  await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),travel);await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.background==='false');await page.emulateMedia({reducedMotion:'reduce'});await ball.dblclick({position:{x:await ball.evaluate(c=>Number(c.dataset.ballCenterX)),y:await ball.evaluate(c=>Number(c.dataset.ballCenterY))}});await page.waitForFunction(()=>{const q=document.querySelector('.persistent-ball canvas')?.dataset.q?.split(',').map(Number);return q&&(Math.abs(q[1])>.999||Math.abs(q[3])>.999);});const reduced=await pose();await page.evaluate(y=>window.scrollTo({top:y+300,behavior:'instant'}),travel);await page.waitForTimeout(200);assert(equalPose(await pose(),reduced),'reduced motion disables scroll rotation');
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-gravity',{detail:'zero'})));const world=page.locator('.gravity-world');await world.waitFor();assert.equal(await world.locator('[data-source=ball-canvas]').count(),1);assert.equal(await holder.evaluate(e=>getComputedStyle(e).visibility),'hidden');await page.getByRole('button',{name:'Reset page',exact:true}).click();await world.waitFor({state:'detached'});assert(await ball.evaluate(c=>c===window.originalBall));
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('PASS '+name+': one persistent canvas, tilted scroll rotation, reversal, fixed geometry, text mask, route continuity, noninteractive background, reduced motion and gravity handoff');
 }finally{await browser.close();}
}
