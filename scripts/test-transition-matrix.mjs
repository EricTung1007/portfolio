import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
// MATRIX_PART=<desktop|phone>[:<section>] runs one engine, or one section of it, in its own browser (CI retries a lost WebKit page per section).
// Sections: route:0-8, interrupt, gravity, scene:0-1, handoff, normal. No MATRIX_PART runs everything.
const [onlyEngine,...onlyRest]=(process.env.MATRIX_PART||'').split(':'),section=onlyRest.join(':'),want=part=>!section||section===part;
for(const [name,engine,viewport,touch] of [['desktop',chromium,{width:1440,height:900},false],['phone',webkit,{width:390,height:740},true]]){
 if(onlyEngine&&onlyEngine!==name)continue;
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>console.error('PAGE CRASHED',name));page.on('close',()=>console.error('PAGE CLOSED',name,new Date().toISOString()));browser.on('disconnected',()=>console.error('BROWSER DISCONNECTED',name,new Date().toISOString()));page.on('console',m=>{if(m.type()==='error')console.error('CONSOLE',name,m.text().slice(0,200));});
  await page.goto(base);await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);
  const go=async(hash,view)=>{await page.evaluate(h=>{location.hash=h;},hash);await page.waitForFunction(v=>document.documentElement.dataset.routeView===v&&!document.documentElement.dataset.routeTransition,view);if(view==='chat')await page.locator('.ai-guide').waitFor();};
  await go('#/weekly','weekly');const articleHash=await page.locator('.post-row').first().getAttribute('href');
  assert(articleHash?.startsWith('#/writing/'));
  const routes=[['#/portfolio','home'],['#/chat','chat'],['#/weekly','weekly'],[articleHash,'post:'+decodeURIComponent(articleHash.slice(10))],['#/writing/.answer','post:.answer'],['#/writing/.dream','post:.dream'],['#/writing/.history','post:.history'],['#/writing/__transition_missing_article__','post:__transition_missing_article__'],['#/__transition_missing_route__','missing:__transition_missing_route__']];
  await page.evaluate(()=>{window.matrixBall=document.querySelector('.persistent-ball canvas');window.matrixPrompt=document.querySelector('.hidden-shell input');});
  const shared=()=>page.evaluate(()=>window.matrixBall===document.querySelector('.persistent-ball canvas')&&window.matrixPrompt===document.querySelector('.hidden-shell input')&&document.querySelectorAll('.persistent-ball canvas').length===1&&!document.querySelector('[data-route-cut]'));
  const counts={route:0,gravity:0,scene:0,handoff:0,interrupt:0};
  for(const [fi,from] of routes.entries())for(const to of routes){if(from===to||!want('route:'+fi))continue;await go(...from);await go(...to);assert(await shared(),'route '+from[1]+' → '+to[1]);counts.route++;}
  if(want('interrupt')){
  // Cancel the outgoing assembly by returning to its actual current route.
  await go('#/portfolio','home');await page.evaluate(()=>{location.hash='#/chat';});
  await page.waitForFunction(()=>document.documentElement.dataset.routeTransition==='out');
  await page.evaluate(()=>{location.hash='#/portfolio';});
  await page.waitForFunction(()=>document.documentElement.dataset.routeView==='home'&&!document.documentElement.dataset.routeTransition);
  assert(await shared(),'cancelled navigation restores only the current route');counts.interrupt++;
  // Destination scroll restoration is tied to the route commit, not two frames.
  await go('#/weekly','weekly');await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-route-restore',{detail:{hash:'#/portfolio',scroll:200}})));
  await page.waitForFunction(()=>document.documentElement.dataset.routeView==='home'&&!document.documentElement.dataset.routeTransition);
  assert(Math.abs(await page.evaluate(()=>scrollY)-200)<3,'restore waits for actual route commit');counts.interrupt++;
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  const modes=['normal','earth','moon','zero','reverse'];
  const gravity=async mode=>{await page.evaluate(m=>{if(m==='normal')window.dispatchEvent(new Event('portfolio-gravity-restore'));else window.dispatchEvent(new CustomEvent('portfolio-gravity',{detail:m}));},mode);await page.waitForFunction(m=>m==='normal'?!document.documentElement.dataset.gravity&&!document.querySelector('.gravity-world'):document.querySelector('.gravity-world')?.dataset.mode===m,mode);};
  const assertClean=async()=>{assert(await shared());assert(await page.evaluate(()=>!document.documentElement.dataset.gravity&&!document.documentElement.dataset.secretScene&&!document.documentElement.dataset.sceneHandoff&&!document.documentElement.dataset.ballSummon&&!document.getElementById('root').hasAttribute('inert')&&document.body.style.overflow!=='hidden'&&document.documentElement.style.overflow!=='hidden'),'exclusive scene ownership and cleanup');};
  if(want('gravity')){
  for(const a of modes)for(const z of modes){if(a===z)continue;await gravity(a);if(a!=='normal')await page.evaluate(()=>{window.matrixWorld=document.querySelector('.gravity-world');});await gravity(z);if(a!=='normal'&&z!=='normal')assert(await page.evaluate(()=>window.matrixWorld===document.querySelector('.gravity-world')),'same gravity world on mode change');if(z==='normal')await assertClean();counts.gravity++;}
  await gravity('normal');
  }
  const enter=async scene=>{await page.evaluate(s=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:s})),scene);await page.waitForFunction(s=>document.documentElement.dataset.secretScene===s&&!!document.querySelector('.secret-scene'),scene);};
  const exit=async(clean=true)=>{await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.documentElement.dataset.secretScene&&!document.querySelector('.secret-scene')&&!document.documentElement.dataset.gravitySuspended);if(clean)await assertClean();};
  for(const [ri,route] of routes.entries()){if(!want('scene:'+ri%2))continue;await go(...route);for(const scene of ['billiards','disassemble','forty-two','pong','pendulum','minerva','ouroboros']){await enter(scene);assert(await page.evaluate(()=>document.querySelectorAll('.secret-scene').length===1&&!!document.querySelector('main')?.closest('[inert]')&&!document.querySelector('.site-footer')?.closest('[inert]')));await exit();assert.equal(await page.locator('html').getAttribute('data-route-view'),route[1]);counts.scene+=2;}}
  if(want('handoff')){
  await go('#/portfolio','home');
  for(const mode of modes.slice(1))for(const scene of ['billiards','disassemble','pendulum']){await gravity(mode);await page.evaluate(()=>{window.matrixWorld=document.querySelector('.gravity-world');});await enter(scene);if(scene==='billiards'){assert.equal(await page.locator('html').getAttribute('data-gravity'),mode);assert.equal(await page.locator('html').getAttribute('data-gravity-suspended'),'true');await exit(false);assert.equal(await page.locator('html').getAttribute('data-gravity'),mode);assert(await page.evaluate(()=>window.matrixWorld===document.querySelector('.gravity-world')));await gravity('normal');await assertClean();}else{assert.equal(await page.locator('html').getAttribute('data-gravity'),null);if(scene==='pendulum')assert.equal(await page.locator('.oracle-machine-scene select').inputValue(),mode,'the pendulum inherits the gravity it came from');await exit();}counts.handoff++;}
  }
  // Normal-motion interruption uses the actual closing animation, then the new route.
  if(want('normal')){
  await go('#/portfolio','home');await page.emulateMedia({reducedMotion:'no-preference'});await enter('billiards');await page.evaluate(()=>{location.hash='#/weekly';});await page.waitForFunction(()=>!document.documentElement.dataset.secretScene&&document.documentElement.dataset.routeView==='weekly'&&!document.documentElement.dataset.routeTransition);await assertClean();counts.interrupt++;
  await enter('disassemble');await page.evaluate(()=>{location.hash='#/portfolio';});await page.waitForFunction(()=>!document.documentElement.dataset.secretScene&&document.documentElement.dataset.routeView==='home'&&!document.documentElement.dataset.routeTransition).catch(async e=>{console.error('interrupted disassemble did not settle:',JSON.stringify(await page.evaluate(()=>({hash:location.hash,data:{...document.documentElement.dataset},scene:!!document.querySelector('.secret-scene'),scrollY}))));throw e;});await assertClean();counts.interrupt++;
  await gravity('moon');await page.evaluate(()=>{location.hash='#/chat';});await page.waitForFunction(()=>!document.documentElement.dataset.gravity&&document.documentElement.dataset.routeView==='chat'&&!document.documentElement.dataset.routeTransition,null,{timeout:20000});await assertClean();counts.interrupt++;
  await go('#/portfolio','home');await page.evaluate(()=>scrollTo(0,500));await page.locator('.brand').click();await page.waitForFunction(()=>scrollY===0);await go('#/weekly','weekly');await page.locator('.brand').click();await page.waitForFunction(()=>document.documentElement.dataset.routeView==='home'&&scrollY===0&&!document.documentElement.dataset.routeTransition);}
  if(!section){assert.equal(counts.route,72);assert.equal(counts.gravity,20);assert.equal(counts.scene,126);assert.equal(counts.handoff,12);assert.equal(counts.interrupt,5);}assert.deepEqual(errors,[]);
  console.log('PASS '+name+' transition matrix: '+JSON.stringify(counts));
 }finally{await browser.close();}
}
