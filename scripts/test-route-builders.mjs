import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
for(const [name,engine,viewport,mobile] of [['desktop',chromium,{width:1280,height:900},false],['phone',webkit,{width:390,height:740},true]]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
  await page.goto(base);await page.waitForFunction(()=>document.querySelectorAll('.build-agent-cursor').length===4&&document.querySelector('.persistent-ball canvas')?.dataset.q);
  await page.evaluate(()=>{window.nodes=Array.from(document.querySelectorAll('.build-agent-cursor'));window.ball=document.querySelector('.persistent-ball canvas');window.input=document.querySelector('.hidden-shell input');});
  const go=async(hash,view,allowed)=>{
   await page.evaluate(()=>{window.frames=[];window.sampleRoute=()=>{const d=document.documentElement.dataset.routeTransition;if(!d)return;const units=Array.from(document.querySelectorAll('[data-route-carry]')).map(el=>{const r=el.getBoundingClientRect();return {owner:el.dataset.routeOwner,offset:el.dataset.routeCarry.split(',').map(Number),opacity:Number(getComputedStyle(el).opacity),outside:r.right<=0||r.left>=innerWidth||r.bottom<=0||r.top>=innerHeight};});const cursors=Array.from(document.querySelectorAll('.build-agent-cursor[data-route-stage=carry]')).map(c=>c.dataset.agent);window.frames.push({d,units,cursors,q:window.ball.dataset.q});};window.addEventListener('portfolio-route-frame',window.sampleRoute);});
   await page.evaluate(h=>location.hash=h,hash);
   await page.waitForFunction(v=>document.documentElement.dataset.routeView===v&&!document.documentElement.dataset.routeTransition,view);
   const samples=await page.evaluate(()=>{window.removeEventListener('portfolio-route-frame',window.sampleRoute);return window.frames;});
   assert(samples.some(f=>f.d==='out'&&f.units.some(u=>u.outside)),name+' outgoing material reaches the screen edge');
   assert(samples.some(f=>f.d==='in'&&f.units.some(u=>u.outside)),name+' incoming material starts outside');
   assert(samples.some(f=>f.d==='in'&&f.cursors.length&&f.units.some(u=>u.offset.some(x=>Math.abs(x)>5))),name+' actual cursors carry displaced blocks');
   assert(samples.filter(f=>f.d==='in').every(f=>f.units.every(u=>allowed.includes(u.owner))),name+' semantic role assignment');
   assert(samples.every(f=>f.units.every(u=>u.opacity===1)),name+' no opacity disappearance');
   const qs=samples.map(f=>f.q).filter(Boolean);assert(qs.every(q=>q===qs[0]),name+' ball pose held during transition');
   assert(await page.evaluate(()=>window.nodes.every(n=>n.isConnected)&&window.ball===document.querySelector('.persistent-ball canvas')&&window.input===document.querySelector('.hidden-shell input')&&!document.querySelector('[data-route-carry],[data-route-reservation]')),'original actors and clean handoff');
  };
  await go('#/chat','chat',['profile','eng']);
  await go('#/weekly','weekly',['profile','eng','research']);
  await go('#/portfolio','home',['profile','eng','care','research']);
  console.log('PASS '+name+' route carriers: real material, semantic roles, frozen ball and persistent workers');
 }finally{await browser.close();}
}
