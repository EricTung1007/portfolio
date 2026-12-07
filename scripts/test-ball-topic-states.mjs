// Any state to any state. The ball opens on a topic (an article, or the weekly stage), and every other owner of the page (a route,
// a scene, gravity, the terminal) can take over at any moment, even half way through an opening. This test visits every pair of
// states, then every scene and gravity from every topic state, then interrupts the opening and closing clock and swaps topics fast.
// What must hold everywhere: one canvas for the whole visit, the contents of the ball change only while it is shut, a scene or
// gravity never sees an open ball, the open ball comes back after a scene, a terminal command works after a reload, no page errors.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
const OURO='#/writing/ouroboros-auto-experimentation',MINERVA='#/writing/minervas-den-architecture',PLAIN='#/writing/rag-without-the-buzzwords';
const SCENES=['billiards','disassemble','forty-two','pong','pendulum','minerva','ouroboros'];
const STATES={
 home:{hash:'#/portfolio',view:'home',topic:''},
 chat:{hash:'#/chat',view:'chat',topic:''},
 weekly:{hash:'#/weekly',view:'weekly',topic:'',search:''},
 'stage-minerva':{hash:'#/weekly',view:'weekly',topic:'minerva',search:'minerva'},
 'stage-ouroboros':{hash:'#/weekly',view:'weekly',topic:'ouroboros',search:'ouroboros'},
 'post-ouroboros':{hash:OURO,view:'post:ouroboros-auto-experimentation',topic:'ouroboros'},
 'post-minerva':{hash:MINERVA,view:'post:minervas-den-architecture',topic:'minerva'},
 'post-plain':{hash:PLAIN,view:'post:rag-without-the-buzzwords',topic:''},
};
const names=Object.keys(STATES),topicStates=names.filter(n=>STATES[n].topic);
for(const [name,width,height,touch] of [['desktop',1440,900,false],['phone',390,740,true]]){
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});window.__rec=[];const tick=()=>{requestAnimationFrame(tick);const c=document.querySelector('.persistent-ball canvas');if(c&&c.dataset.topicOpen!==undefined)window.__rec.push([+c.dataset.topicOpen,c.dataset.topic,document.documentElement.dataset.secretScene||document.documentElement.dataset.gravity||'']);};tick();});
  await page.goto(base);await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>{window.matrixBall=document.querySelector('.persistent-ball canvas');});
  const tag=name+': ';
  const one=async label=>assert(await page.evaluate(()=>window.matrixBall===document.querySelector('.persistent-ball canvas')&&document.querySelectorAll('.persistent-ball canvas').length===1),tag+label+': one canvas for the whole visit');
  const route=async hash=>{await page.evaluate(h=>{location.hash=h;},hash);};
  const topicOf=()=>page.evaluate(()=>{const c=document.querySelector('.persistent-ball canvas');return {topic:c.dataset.topic,open:+c.dataset.topicOpen};});
  const settled=async(topic)=>page.waitForFunction(t=>{const c=document.querySelector('.persistent-ball canvas'),r=document.documentElement.dataset;return c&&!r.routeTransition&&!r.secretScene&&!r.gravity&&(t?c.dataset.topic===t&&+c.dataset.topicRest>.2&&+c.dataset.topicOpen>=+c.dataset.topicRest-.002:+c.dataset.topicOpen===0);},topic,{timeout:15000});
  const enter=async key=>{
   const s=STATES[key];
   if(s.search!==undefined){
    if(await page.evaluate(()=>document.documentElement.dataset.routeView)!=='weekly'){await route('#/weekly');await page.waitForFunction(()=>document.documentElement.dataset.routeView==='weekly'&&!document.documentElement.dataset.routeTransition);}
    await page.locator('.search-line input').fill(s.search);
   }else await route(s.hash);
   await page.waitForFunction(v=>document.documentElement.dataset.routeView===v&&!document.documentElement.dataset.routeTransition,s.view,{timeout:15000});
   await settled(s.topic);
  };
  const input=page.locator('.site-footer input, .site-footer textarea').first();
  const run=async cmd=>{await input.click();await page.keyboard.press('Control+a');await page.keyboard.type(cmd);await page.keyboard.press('Enter');};
  const sceneUp=async scene=>page.waitForFunction(s=>document.documentElement.dataset.secretScene===s,scene,{timeout:15000});
  const sceneDown=async()=>{await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.documentElement.dataset.secretScene&&!document.querySelector('.secret-scene'),null,{timeout:15000});};
  let visits=0;

  // 1. Every state to every other state, in the instant (reduced motion) clock: the end state is the right one.
  for(const a of names)for(const b of names){
   if(a===b)continue;
   await enter(a);await enter(b);await one(a+' → '+b);visits++;
   const s=await topicOf();assert.equal(s.topic,STATES[b].topic?STATES[b].topic:s.topic,tag+a+' → '+b+': the topic is right');
   if(!STATES[b].topic)assert.equal(s.open,0,tag+a+' → '+b+': the ball is shut where there is no topic');
  }

  // 2. Every scene from every topic state: the scene never sees an open ball, and the topic returns when the scene leaves.
  const scenes=touch?['billiards','minerva']:SCENES;
  for(const key of topicStates)for(const scene of scenes){
   await enter(key);
   await page.evaluate(s=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:s})),scene);
   await sceneUp(scene);
   assert.equal((await topicOf()).open,0,tag+key+' → '+scene+': the ball is whole while the scene owns it');
   await sceneDown();await settled(STATES[key].topic);await one(key+' → '+scene+' → back');visits++;
  }

  // 3. Gravity from a topic state: the ball is whole while the page falls, and the topic returns when it is restored.
  for(const key of ['post-minerva','stage-ouroboros']){
   await enter(key);
   await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-gravity',{detail:'earth'})));
   await page.waitForFunction(()=>!!document.documentElement.dataset.gravity,null,{timeout:15000});
   assert.equal((await topicOf()).open,0,tag+key+' → gravity: the ball is whole while the page falls');
   await page.evaluate(()=>window.dispatchEvent(new Event('portfolio-gravity-restore')));
   await page.waitForFunction(()=>!document.documentElement.dataset.gravity,null,{timeout:20000});await settled(STATES[key].topic);await one(key+' → gravity → back');visits++;
  }

  // 4. The terminal, from a topic state.
  //    minerva: the scene for it. Esc returns to the same page, the ball opens again.
  await enter('post-minerva');await run('minerva');await sceneUp('minerva');assert.equal((await topicOf()).open,0,tag+'minerva (scene) from the Minerva page starts from a whole ball');
  //    a different command while a scene is up: the scene leaves first, then the command runs.
  //    On an article cover the topic only swaps the art: the page stays, the ball closes and opens on the other object.
  await run('topic ouroboros');await page.waitForFunction(()=>!document.documentElement.dataset.secretScene,null,{timeout:20000});await settled('ouroboros');
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.routeView),'post:minervas-den-architecture',tag+'topic ouroboros on a cover keeps the article');
  //    On the weekly list it fills the search line.
  await page.evaluate(()=>{location.hash='#/weekly';});await page.waitForFunction(()=>document.documentElement.dataset.routeView==='weekly',null,{timeout:5000});await page.locator('.search-line input').fill('');await settled('');
  await run('topic ouroboros');await settled('ouroboros');
  assert.equal(await page.locator('.search-line input').inputValue(),'ouroboros',tag+'topic ouroboros puts the word in the search line');
  //    topic and words: the ball opens on the topic, the list narrows to the related posts.
  await run('topic minerva linux');await settled('minerva');
  const shown=await page.locator('.post-row').count(),count=await page.locator('.search-count').textContent();
  assert.equal(String(shown),count,tag+'the list shows exactly the counted posts');assert.equal(await page.locator('.search-line input').inputValue(),'minerva linux',tag+'the words are in the search line');
  //    clearing the search puts the ball away.
  await page.locator('.search-line input').fill('');await settled('');
  //    topic none shuts the ball on a topic page; topic off gives it back.
  await enter('post-ouroboros');await run('topic none');await settled('');await run('topic off');await settled('ouroboros');
  await one('terminal');visits++;

  // 5. A new session: reload on a topic page opens the ball by itself; a command typed after a reload works.
  await page.reload();await page.locator('.persistent-ball canvas').waitFor();await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>{window.matrixBall=document.querySelector('.persistent-ball canvas');});
  await settled('ouroboros');
  await run('topic minerva');await settled('minerva');assert.equal(await page.evaluate(()=>document.documentElement.dataset.routeView),'post:ouroboros-auto-experimentation',tag+'after a reload the topic swaps the cover art in place');
  await page.goto(base+'#/portfolio');await page.locator('.persistent-ball canvas').waitFor();await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>{window.matrixBall=document.querySelector('.persistent-ball canvas');});
  await run('topic ouroboros');await settled('ouroboros');await one('after reload');visits++;

  // 6. Interrupt the opening and closing clock (normal motion): the ball keeps one clock, never jumps and never changes contents while open.
  await page.emulateMedia({reducedMotion:'no-preference'});
  await enter('home');
  await page.evaluate(()=>{window.__rec.length=0;});
  const flip=async(hash,wait)=>{await route(hash);await page.waitForTimeout(wait);};
  await flip(OURO,350);await flip(MINERVA,300);await flip(OURO,250);await flip(PLAIN,200);await flip(MINERVA,500);await flip('#/portfolio',180);await flip(OURO,2600);
  await page.waitForFunction(()=>document.documentElement.dataset.routeView==='post:ouroboros-auto-experimentation'&&!document.documentElement.dataset.routeTransition,null,{timeout:15000});await settled('ouroboros');
  const rec=await page.evaluate(()=>window.__rec);
  assert(rec.length>60,tag+'frames were recorded');
  for(let i=1;i<rec.length;i++){
   const jump=Math.abs(rec[i][0]-rec[i-1][0]);assert(jump<.2,tag+'the openness never jumps ('+jump.toFixed(3)+' at frame '+i+')');
   if(rec[i][1]!==rec[i-1][1])assert(Math.max(rec[i][0],rec[i-1][0])<.02,tag+'the contents changed while the ball was open ('+rec[i-1][1]+' → '+rec[i][1]+' at '+rec[i-1][0].toFixed(3)+')');
  }
  //    a scene asked for half way through an opening: the ball finishes closing fast, the scene sees a whole ball.
  await enter('home');await route(MINERVA);await page.waitForTimeout(500);
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'billiards'})));
  await sceneUp('billiards');assert.equal((await topicOf()).open,0,tag+'a scene asked for mid-opening sees a whole ball');
  await sceneDown();await page.waitForFunction(()=>document.documentElement.dataset.routeView==='post:minervas-den-architecture'&&!document.documentElement.dataset.routeTransition,null,{timeout:15000});await settled('minerva');
  //    a scene asked for from a fully open topic page in normal motion: the bowls swing shut first (one closing clock), then the scene.
  await enter('post-minerva');await page.evaluate(()=>{window.__rec.length=0;});
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'minerva'})));
  await sceneUp('minerva');
  const shut=await page.evaluate(()=>window.__rec.map(r=>r[0]));
  assert(shut.length>5&&shut[0]>.3&&shut[shut.length-1]===0,tag+'the ball was open when the scene was asked for and whole when it started');
  for(let i=1;i<shut.length;i++)assert(shut[i]<=shut[i-1]+1e-9,tag+'the ball only closes on the way into a scene (frame '+i+')');
  await sceneDown();await settled('minerva');
  await one('interrupts');
  assert.deepEqual(errors,[],tag+'no page errors');
  console.log('PASS '+name+' any state to any state: '+names.length+' states, '+visits+' visits, '+scenes.length+' scenes, gravity, terminal, reload, interrupts');
 }finally{await browser.close();}
}
