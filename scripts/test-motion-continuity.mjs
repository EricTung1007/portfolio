import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base='http://127.0.0.1:4173/portfolio/';
await mkdir('artifacts/ui',{recursive:true});
for(const [name,engine,viewport,touch] of [['desktop',chromium,{width:1440,height:900},false],['phone',webkit,{width:390,height:740},true]]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.locator('.persistent-ball canvas').waitFor({state:'attached'});await page.waitForFunction(()=>+document.querySelector('.persistent-ball canvas')?.dataset.ballDiameter>0);
  const dispatch=(event,detail)=>page.evaluate(({event,detail})=>window.dispatchEvent(new CustomEvent(event,{detail})),{event,detail});
  const go=async(hash,view)=>{await page.evaluate(h=>location.hash=h,hash);await page.waitForFunction(v=>document.documentElement.dataset.routeView===v&&!document.documentElement.dataset.routeTransition,view);};
  const sample=()=>page.evaluate(()=>{window.motionFrames=[];window.motionStop=false;const loop=()=>{if(window.motionStop)return;const c=document.querySelector('.pool-transition'),d=c?.dataset;if(d?.active==='true'&&d.progress!==undefined){const last=window.motionFrames.at(-1),p=+d.progress,closing=document.querySelector('.billiards-scene')?.dataset.closing==='true';if(!last||last.p!==p||last.closing!==closing)window.motionFrames.push({t:performance.now(),p,x:+d.focusX,y:+d.focusY,r:+d.focusRadius,hx:+d.homeX,hy:+d.homeY,hr:+d.homeRadius,q:d.returnQ?.split(',').map(Number),opacity:+d.returnOpacity,target:+d.targetOpacity,closing,renderer:d.poseRenderer});}requestAnimationFrame(loop);};requestAnimationFrame(loop);});
  const exercise=async(label,mode=null)=>{
   const origin=await page.evaluate(()=>{const o=document.querySelector('.gravity-orbit canvas'),c=document.querySelector('.persistent-ball canvas'),g=document.querySelector('.gravity-world');window.motionWorld=g;window.motionBall=o??c;return {opacity:g?1:Number(getComputedStyle(c.closest('.persistent-ball')).opacity)};});
   await sample();const start=Date.now();await dispatch('portfolio-scene','billiards');
   await page.locator('.pool-transition').waitFor();assert(Date.now()-start<1800,label+' immediate camera acquisition');
   if(mode){assert.equal(await page.locator('html').getAttribute('data-gravity'),mode);assert.equal(await page.locator('html').getAttribute('data-gravity-suspended'),'true');}
   await page.waitForFunction(()=>{const p=+document.querySelector('.pool-transition')?.dataset.progress;return p>.17&&p<.48;});
   await page.screenshot({path:'artifacts/ui/motion-'+name+'-'+label+'-entry.png'});
   await page.waitForFunction(()=>document.querySelector('.pool-table')?.dataset.ready==='true');
   await page.keyboard.press('Escape');await page.waitForFunction(()=>{const p=+document.querySelector('.pool-transition')?.dataset.progress;return p>.17&&p<.48&&document.querySelector('.billiards-scene')?.dataset.closing==='true';});
   await page.screenshot({path:'artifacts/ui/motion-'+name+'-'+label+'-exit.png'});
   await page.waitForFunction(()=>!document.querySelector('.secret-scene')&&!document.documentElement.dataset.gravitySuspended);
   const frames=await page.evaluate(()=>{window.motionStop=true;return window.motionFrames;});
   const entering=frames.filter(f=>!f.closing),leaving=frames.filter(f=>f.closing);
   assert(entering.length>8&&leaving.length>8,label+' intermediate camera frames in both directions');
   for(const seq of [entering,leaving])for(let i=1;i<seq.length;i++){const a=seq[i-1],b=seq[i];assert([b.x,b.y,b.r,b.opacity,...(b.q??[])].every(Number.isFinite));assert(b.r>0);assert(Math.abs(a.p-b.p)<.25,label+' no large progress step');if(a.q&&b.q)assert(Math.abs(a.q.reduce((n,x,j)=>n+x*b.q[j],0))>.75,label+' no quaternion reset');}
   const first=entering[0],last=leaving.at(-1);assert(first.p<.08&&last.p<.08,label+' both physical endpoints sampled');
   assert(Math.hypot(first.x-first.hx,first.y-first.hy)<Math.max(24,first.hr*.35),label+' entry matches source center');
   assert(Math.hypot(last.x-last.hx,last.y-last.hy)<Math.max(24,last.hr*.35),label+' exit matches source center');
   assert(Math.abs(first.opacity-origin.opacity)<.20,label+' no sudden brightness promotion');
   assert(Math.abs(last.opacity-last.target)<.12,label+' return brightness');
   assert(await page.evaluate(()=>window.motionWorld===document.querySelector('.gravity-world')&&window.motionBall===(document.querySelector('.gravity-orbit canvas')??document.querySelector('.persistent-ball canvas'))),label+' same origin objects');
   if(mode)assert.equal(await page.locator('html').getAttribute('data-gravity'),mode);
   console.log('PASS '+name+' '+label+' normal-motion pool frames: '+entering.length+'/'+leaving.length);
  };
  for(const [hash,view] of [['#/portfolio','home'],['#/chat','chat'],['#/weekly','weekly']]){await go(hash,view);await exercise(view);}
  await go('#/portfolio','home');
  for(const mode of ['earth','moon','zero','reverse']){await dispatch('portfolio-gravity',mode);await page.waitForFunction(m=>document.querySelector('.gravity-world')?.dataset.mode===m,mode);await page.waitForFunction(()=>document.documentElement.dataset.gravityDock==='compact');if(mode==='zero')await page.waitForFunction(()=>document.querySelector('.gravity-orbit')?.dataset.phase==='settled');await exercise(mode,mode);await page.emulateMedia({reducedMotion:'reduce'});await dispatch('portfolio-gravity-restore');await page.waitForFunction(()=>!document.querySelector('.gravity-world'),null,{timeout:20000});await page.emulateMedia({reducedMotion:'no-preference'});}
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
