import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch({headless:true});
 try{
  // English names are wider than Chinese ones. On a desktop header they must still fit, so the dock shows names, not bare arrows.
  const wide=await browser.newPage({viewport:{width:1440,height:800}});await wide.goto(base);
  await wide.waitForFunction(()=>document.querySelectorAll('.build-agent-cursor').length===4);
  await wide.waitForFunction(()=>document.documentElement.lang==='en'&&[...document.querySelectorAll('.build-agent-cursor')].every(c=>c.dataset.compact==='false'),null,{timeout:8000});
  assert.deepEqual(await wide.evaluate(()=>[...document.querySelectorAll('.build-agent-cursor b')].map(b=>b.textContent)),['eric','engineering','nursing','academia'],name+': English dock shows every name at 1440 px');
  await wide.close();
  const page=await browser.newPage({viewport:{width:1080,height:650},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base);
  await page.waitForFunction(()=>document.querySelectorAll('.build-agent-cursor').length===4);
  await page.evaluate(()=>{window.originalBuilders=Array.from(document.querySelectorAll('.build-agent-cursor'));});
  const profile=page.locator('.build-agent-cursor[data-agent=profile]');
  await page.waitForFunction(()=>document.querySelector('.build-agent-cursor[data-agent=profile]')?.dataset.phase==='typing');
  const following=await page.evaluate(async()=>{const samples=[];for(let i=0;i<8;i++){scrollBy(0,12);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const c=document.querySelector('.build-agent-cursor[data-agent=profile]');if(c?.dataset.phase!=='typing')continue;const task=Array.from(document.querySelectorAll('.build-text')).find(t=>t.dataset.buildTask===c.dataset.task),ink=task?.querySelector('.build-typed');if(!ink?.textContent)continue;const range=document.createRange();range.selectNodeContents(ink);const r=Array.from(range.getClientRects()).pop(),header=document.querySelector('.site-header').getBoundingClientRect().bottom;if(r){const y=Math.max(header+3,Math.min(innerHeight-24,r.top)),x=Math.max(2,Math.min(innerWidth-14,r.right));samples.push(Math.hypot(x-parseFloat(c.style.left),y-parseFloat(c.style.top)));}}return samples;});
  assert(following.every(d=>d<2),'profile cursor follows actual typed insertion while scrolling');
  await page.evaluate(()=>scrollTo(0,0));
  const agent=page.locator('.build-agent-cursor[data-agent=eng]');
  const tasks=page.locator('.build-text.build-eng');
  await page.waitForFunction(()=>{const c=document.querySelector('.build-agent-cursor[data-agent=eng]'),t=document.querySelector('.intro .build-text.build-eng');return c&&(c.dataset.phase==='typing'||t?.dataset.buildPhase==='done');});
  await agent.evaluate(el=>{window.engPointer=el;});
  await page.waitForFunction(()=>document.querySelector('.intro .build-text.build-eng')?.dataset.buildPhase==='done');
  await page.waitForFunction(()=>['waiting','moving','typing','returning'].includes(document.querySelector('.build-agent-cursor[data-agent=eng]')?.dataset.phase));
  assert.equal(await agent.count(),1);assert(await agent.evaluate(el=>el===window.engPointer),'same agent after finishing first chunk');
  const target=page.locator('#projects .record h3 .build-text').first();
  await target.evaluate(el=>window.scrollTo({top:scrollY+el.getBoundingClientRect().top-170,behavior:'instant'}));
  await page.waitForFunction(()=>{const e=document.querySelector('#projects .record h3 .build-text');return e?.dataset.buildPhase==='done'||e?.dataset.buildPhase==='typing';});
  assert(await agent.evaluate(el=>el===window.engPointer));
  // Keep the insertion in view while scrolling continuously. Text must advance
  // before scrolling stops, and the same worker must remain in the viewport.
  const detail=page.locator('#projects .record p .build-text.build-eng').first();
  await detail.evaluate(el=>window.scrollTo({top:scrollY+el.getBoundingClientRect().top-235,behavior:'instant'}));
  await page.waitForFunction(()=>{const c=document.querySelector('.build-agent-cursor[data-agent=eng]');return c&&Number(c.dataset.backlog)>0&&Number(c.dataset.pace)>1;});
  const during=await detail.evaluate(async el=>{
   const total=()=>Array.from(document.querySelectorAll('#projects .build-text.build-eng')).reduce((n,t)=>n+(t.dataset.buildPhase==='done'?t.querySelector('.build-reserve').textContent.length:t.querySelector('.build-typed')?.textContent?.length??0),0);const initial=total();
   const samples=[];for(let i=0;i<9||i<80&&!samples.some(s=>s.scrolling==='true'&&s.count>initial);i++){window.scrollBy(0,4);await new Promise(r=>setTimeout(r,22));const c=document.querySelector('.build-agent-cursor[data-agent=eng]');samples.push({phase:c?.dataset.phase,scrolling:c?.dataset.scrolling,y:parseFloat(c?.style.top??'0'),count:total(),pace:Number(c?.dataset.pace),backlog:Number(c?.dataset.backlog)});}
   return {initial,samples};
  });
  assert(during.samples.some(s=>s.scrolling==='true'&&s.count>during.initial),'typing advances during scroll');assert(during.samples.filter(s=>s.backlog>900).every(s=>s.pace>1),'visible unfinished queue keeps workers accelerated');assert(during.samples.every(s=>s.y>=0&&s.y<650),'cursor stays in viewport while following work');assert(await agent.evaluate(el=>el===window.engPointer));
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await page.waitForFunction(()=>document.querySelector('.build-agent-cursor[data-agent=eng]')?.dataset.phase==='waiting');
  for(const width of [1080,390,320,1080]){await page.setViewportSize({width,height:650});await page.waitForTimeout(150);const parked=await agent.evaluate(el=>{const r=el.getBoundingClientRect(),h=document.querySelector('.site-header').getBoundingClientRect();return getComputedStyle(el).visibility==='visible'&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=h.bottom+1;});assert(parked,'idle parking stays docked inside the header and clear of viewport edges');}
  const offscreen=await detail.getAttribute('data-build-phase');if(offscreen!=='done'){const partial=await detail.locator('.build-typed').textContent();await page.waitForTimeout(300);assert.equal(await detail.locator('.build-typed').textContent(),partial,'offscreen work pauses');}
  await target.evaluate(el=>window.scrollTo({top:scrollY+el.getBoundingClientRect().top-170,behavior:'instant'}));
  await page.waitForFunction(()=>document.querySelector('#projects .record h3 .build-text')?.dataset.buildPhase==='done');
  assert(await agent.evaluate(el=>el===window.engPointer),'resuming does not replace pointer');
  await page.evaluate(()=>{window.returnFrames=[];const sample=()=>{const c=document.querySelector('.build-agent-cursor[data-agent=eng]');if(c?.dataset.phase==='returning')window.returnFrames.push([parseFloat(c.style.left),parseFloat(c.style.top)]);};new MutationObserver(sample).observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-phase','style']});});
  // Visit every engineering chunk. No agent departs before all its chunks are complete.
  for(let i=0;i<await tasks.count();i++){
   const task=tasks.nth(i);if(await task.getAttribute('data-build-phase')==='done')continue;
   await task.evaluate(el=>window.scrollTo({top:Math.max(0,scrollY+el.getBoundingClientRect().top-145),behavior:'instant'}));
   await task.waitFor();await page.waitForFunction(el=>el.dataset.buildPhase==='done',await task.elementHandle(),{timeout:15000});
  }
  await page.waitForFunction(()=>document.querySelector('.build-agent-cursor[data-agent=eng]')?.dataset.parked==='true');
  const frames=await page.evaluate(()=>window.returnFrames);assert(frames.length>3&&Math.hypot(frames.at(-1)[0]-frames[0][0],frames.at(-1)[1]-frames[0][1])>10,'visible continuous return to dock');
  assert(await agent.evaluate(el=>el===window.engPointer),'completed worker remains mounted');
  await page.evaluate(()=>location.hash='#/weekly');await page.waitForFunction(()=>document.documentElement.dataset.routeView==='weekly'&&!document.documentElement.dataset.routeTransition&&Array.from(document.querySelectorAll('.build-agent-cursor')).every(c=>c.dataset.parked==='true'));
  assert(await page.evaluate(()=>window.originalBuilders.every(el=>el.isConnected&&el.dataset.parked==='true'&&getComputedStyle(el).visibility==='visible')&&document.querySelectorAll('.build-agent-cursor').length===4),'all four original workers stay parked on a route without tasks');
  await page.evaluate(()=>location.hash='#/portfolio');await page.waitForFunction(()=>document.documentElement.dataset.routeView==='home'&&!document.documentElement.dataset.routeTransition);assert(await page.evaluate(()=>window.originalBuilders.every(el=>el.isConnected)),'return navigation retains workers');
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('PASS '+name+': persistent agent identity, task handoff, offscreen pause/resume, continuous return and route-persistent dock');
 }finally{await browser.close();}
}
