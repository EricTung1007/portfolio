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
   await page.evaluate(()=>{window.frames=[];window.sampleRoute=()=>{const d=document.documentElement.dataset.routeTransition;if(!d)return;const units=Array.from(document.querySelectorAll('[data-route-carry]')).map(el=>({owner:el.dataset.routeOwner,erased:Number(el.dataset.routeCarry),opacity:Number(getComputedStyle(el).opacity),text:el.textContent.length}));const cursors=Array.from(document.querySelectorAll('.build-agent-cursor[data-route-stage=carry]')).map(c=>c.dataset.agent);// A typing hand sits on the typed edge of the row it writes. A spring cannot do that on a short phone line, where the caret sweeps the row in a few frames.
      const bands=Array.from(document.querySelectorAll('[data-route-bands]')).map(n=>({r:n.getBoundingClientRect(),b:n.dataset.routeBands.split(';').filter(Boolean).map(v=>v.split(',').map(Number))}));let writing=0,onEdge=0;for(const c of document.querySelectorAll('.build-agent-cursor[data-route-stage=carry],.route-hand[data-ride=true]')){const x=parseFloat(c.style.left),y=parseFloat(c.style.top);writing++;if(bands.some(n=>n.b.some(e=>y>=n.r.top+e[0]-4&&y<=n.r.top+e[1]+4&&Math.abs(x-(n.r.left+e[2]))<=3)))onEdge++;}window.frames.push({d,units,cursors,writing,onEdge,q:window.ball.dataset.q,spin:Number(window.ball.dataset.routeSpin)});};window.addEventListener('portfolio-route-frame',window.sampleRoute);});
   await page.evaluate(h=>location.hash=h,hash);
   await page.waitForFunction(v=>document.documentElement.dataset.routeView===v&&!document.documentElement.dataset.routeTransition,view);
   const samples=await page.evaluate(()=>{window.removeEventListener('portfolio-route-frame',window.sampleRoute);return window.frames;});
   assert(samples.some(f=>f.d==='out'&&f.units.some(u=>u.erased>=.99)),name+' outgoing text is backspaced away');
   assert(samples.some(f=>f.d==='in'&&f.units.some(u=>u.erased>=.99)),name+' incoming material starts erased and is typed');
   assert(samples.some(f=>f.d==='in'&&f.cursors.length&&f.units.some(u=>u.erased>.05&&u.erased<.95)),name+' cursors work on partly typed or deleted blocks');
   assert(samples.filter(f=>f.d==='in').every(f=>f.units.every(u=>allowed.includes(u.owner))),name+' semantic role assignment');
   const writing=samples.filter(f=>f.d==='in').reduce((n,f)=>n+f.writing,0),onEdge=samples.filter(f=>f.d==='in').reduce((n,f)=>n+f.onEdge,0);
   // Between two blocks a hand legitimately seeks, so the share on the edge is about .7 even on a quiet machine (measured: .70-.74 on the weekly turn); .6 failed once at .594 on a slow WebKit runner. A detached hand would score near 0.
   assert(writing>0&&onEdge/writing>=.5,name+' writing hands follow the typed edge: '+onEdge+' of '+writing+' samples');
   assert(samples.every(f=>f.units.every(u=>u.opacity===1)),name+' no opacity disappearance');
   const qs=samples.map(f=>f.q).filter(Boolean);assert(qs.every(q=>q===qs[0]),name+' ball pose held during transition');
   // The page change turns the drawn ball one whole revolution; the stored pose never moves.
   const spins=samples.map(f=>f.spin),turn=Math.max(...spins)-Math.min(...spins);assert(turn>.85&&turn<1.15,name+' ball turns one revolution: '+turn.toFixed(3));
   for(let i=1;i<spins.length;i++)assert(Math.abs(spins[i]-spins[i-1])<.12,name+' spin never jumps: '+spins.map(s=>s.toFixed(3)).join(' '));
   await page.waitForFunction(()=>{const s=Number(document.querySelector('.persistent-ball canvas').dataset.routeSpin);return s===Math.round(s);});
   assert(await page.evaluate(()=>window.nodes.every(n=>n.isConnected)&&window.ball===document.querySelector('.persistent-ball canvas')&&window.input===document.querySelector('.hidden-shell input')&&!document.querySelector('[data-route-carry],[data-route-reservation]')),'original actors and clean handoff');
  };
  await go('#/chat','chat',['profile','eng']);
  await go('#/weekly','weekly',['profile','eng','research']);
  await go('#/portfolio','home',['profile','eng','care','research']);
  await page.emulateMedia({reducedMotion:'reduce'});
  const still=await page.evaluate(async()=>{const c=document.querySelector('.persistent-ball canvas'),seen=new Set([c.dataset.routeSpin]);location.hash='#/chat';for(let i=0;i<40;i++){await new Promise(r=>requestAnimationFrame(r));seen.add(c.dataset.routeSpin);}return [...seen];});
  assert(still.length===1,name+' reduced motion: no page turn ('+still.join(',')+')');
  console.log('PASS '+name+' route carriers: real material, semantic roles, stored ball pose, one whole page turn and persistent workers');
 }finally{await browser.close();}
}
