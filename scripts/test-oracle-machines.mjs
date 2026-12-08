// Pong, Pendulum, Minerva and Ouroboros: real state, input, interruption and cleanup.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
for(const [name,width,height] of [['desktop',1440,900],['phone',390,740]]){
 const browser=await chromium.launch({headless:true});
 try{
  const phone=width<500;
  const page=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
  await page.goto(base);await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(5500);
  const open=async s=>{await page.evaluate(s=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:s})),s);await page.locator('.oracle-machine-scene').waitFor();await page.waitForFunction(()=>document.querySelector('.oracle-machine-scene')?.dataset.settled==='true',null,{timeout:15000});};
  const gone=()=>page.waitForFunction(()=>!document.querySelector('.secret-scene')&&!document.documentElement.dataset.secretScene,null,{timeout:25000});
  const read=()=>page.locator('.machine-readout').textContent();
  const tag=s=>name+' '+s+': ';
  // Escape while the ball is still travelling in leaves cleanly and gives the ball back.
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'pong'})));
  await page.locator('.oracle-machine-scene').waitFor();await page.waitForTimeout(250);await page.keyboard.press('Escape');await gone();
  assert.equal(await page.evaluate(()=>!!document.querySelector('.persistent-ball')&&!document.getElementById('root').hasAttribute('inert')),true,tag('pong')+'page restored after an early exit');
  // Every scene shows real, changing state, and pause freezes it.
  for(const s of ['pong','pendulum','minerva','ouroboros']){
   await open(s);
   if(s==='minerva'||s==='ouroboros'){const canvas=page.locator('.oracle-machine-canvas');assert.equal(await canvas.getAttribute('data-split-axis'),phone?'y':'x');const n=(await canvas.getAttribute('data-seam-normal')).split(',').map(Number);assert(Math.abs(n[phone?1:0])>.99,tag(s)+'physical seam follows viewport orientation');}
   const a=await read();await page.waitForTimeout(1600);const b=await read();assert.notEqual(a,b,tag(s)+'the readout follows the running simulation');
   await page.keyboard.press('Escape');
   // Escape from the [esc] button focus must still leave; reopen to continue.
   await gone();
  }
  // Keys steer the scene from the first frame, with focus on [esc]. Space pauses and the readout stops.
  await open('minerva');
  const thinker=page.locator('.oracle-machine-canvas');await page.waitForFunction(()=>+document.querySelector('.oracle-machine-canvas').dataset.sculptureCells>150);
  assert.equal(await thinker.getAttribute('data-sculpture-renderer'),'shared-3d-sdf');
  const initialThinkerPose=await thinker.getAttribute('data-sculpture-pose');await thinker.focus();await page.keyboard.press('ArrowRight');await page.waitForFunction(q=>document.querySelector('.oracle-machine-canvas').dataset.sculpturePose!==q,initialThinkerPose);
  assert(+await thinker.getAttribute('data-sculpture-cells')>100,'the same 3D sculpture remains visible when rotated');
  // Space on a focused button is that button's own click, handled once (not also as the scene's pause key).
  await page.locator('.research-toolbar button').nth(1).focus();await page.keyboard.press(' ');await page.waitForTimeout(250);
  assert.match(await page.locator('.research-toolbar button').nth(1).innerText(),/resume|play|繼續|播放/,name+': Space on [pause] pauses once');
  await page.keyboard.press(' ');await page.waitForTimeout(250);
  assert.match(await page.locator('.research-toolbar button').nth(1).innerText(),/pause|暫停/,name+': Space on [resume] resumes once');
  await page.evaluate(()=>document.activeElement?.blur?.());await page.keyboard.press(' ');
  await page.waitForFunction(()=>/resume|play|繼續|播放/.test(document.querySelector('.research-toolbar button:nth-child(2)')?.textContent||''));
  await page.waitForTimeout(400);const frozen=await read();await page.waitForTimeout(1200);assert.equal(await read(),frozen,'paused scene does not advance');
  await page.locator('.research-toolbar button').filter({hasText:/inspect|檢視/}).click();await page.locator('.scene-controls button',{hasText:/step|單步/}).click();await page.waitForTimeout(400);assert.notEqual(await read(),frozen,'[step] advances a paused scene');
  await page.keyboard.press('Escape');await gone();
  // Disassembly keeps the captured pose, presents its real seam, and returns.
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'disassemble'})));
  await page.locator('.split-canvas').waitFor();
  await page.waitForFunction(()=>+document.querySelector('.persistent-ball canvas').dataset.splitAmount>.99);
  const split=await page.locator('.persistent-ball canvas').evaluate(c=>({q:c.dataset.splitPose,n:c.dataset.splitSeamNormal,axis:c.dataset.splitAxis,spread:+c.dataset.splitSpread}));
  const q=split.q.split(',').map(Number),n=split.n.split(',').map(Number);
  const [x,y,z,w]=q,expected=[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)];
  assert(expected.every((v,i)=>Math.abs(v-n[i])<1e-4),'material seam uses the actual rendered quaternion');
  assert.equal(split.axis,phone?'y':'x');assert(Math.abs(n[split.axis==='y'?1:0])>.99,'presentation aligns the seam to available space');
  assert((await page.locator('.persistent-ball canvas').getAttribute('data-bowl-facing')).split(',').map(Number).every(v=>Math.abs(v-.43)<.02),'both disassembly bowls face the viewer by the reference tilt (.43)');
  await page.keyboard.press('Escape');await gone();
  assert.equal(await page.locator('.persistent-ball canvas').getAttribute('data-split-pose'),null,'split ownership released');
  // Pong: the paddle follows a drag; keys move it; the ball is returned or scored.
  await open('pong');
  const box=await page.locator('.oracle-machine-canvas').boundingBox();
  await page.evaluate(()=>document.activeElement?.blur?.());
  await page.mouse.move(box.x+box.width*.15,box.y+box.height*.2);await page.mouse.down();await page.mouse.move(box.x+box.width*.15,box.y+box.height*.7,{steps:6});await page.mouse.up();
  await page.waitForTimeout(7000);assert.match(await read(),/^\d+ : \d+/,tag('pong')+'score shown');
  await page.keyboard.press('Escape');await gone();
  // Pendulum: held while dragged, released into a real swing, gravity sign changes the physics.
  await open('pendulum');
  const pb=await page.locator('.oracle-machine-canvas').boundingBox();
  await page.mouse.move(pb.x+pb.width*.5,pb.y+pb.height*.5);await page.mouse.down();await page.mouse.move(pb.x+pb.width*.5+120,pb.y+pb.height*.5,{steps:5});await page.waitForTimeout(250);
  assert.match(await read(),/ω = 0\.00/,tag('pendulum')+'a held pendulum does not swing');await page.mouse.up();await page.waitForTimeout(1200);
  assert.doesNotMatch(await read(),/ω = 0\.00/,tag('pendulum')+'released, it swings');
  await page.locator('.oracle-machine-scene select').selectOption('reverse');await page.waitForTimeout(400);assert.match(await read(),/g = -9\.81/,tag('pendulum')+'signed gravity');
  await page.keyboard.press('Escape');await gone();
  // Leaving by navigation in normal motion closes the scene first, then changes route.
  for(const s of ['minerva','ouroboros','pong','pendulum']){
   await open(s);await page.evaluate(()=>{location.hash='#/weekly';});
   await page.waitForFunction(()=>!document.querySelector('.secret-scene')&&document.documentElement.dataset.routeView==='weekly'&&!document.documentElement.dataset.routeTransition,null,{timeout:25000});
   await page.evaluate(()=>{location.hash='#/portfolio';});await page.waitForFunction(()=>document.documentElement.dataset.routeView==='home'&&!document.documentElement.dataset.routeTransition,null,{timeout:25000});await page.waitForTimeout(400);
  }
  // The research link closes the scene, then opens the article.
  await open('ouroboros');await page.locator('.research-toolbar button').filter({hasText:/documents|文件/}).click();await page.locator('.research-topic-panel a[href="#/writing/ouroboros-auto-experimentation"]').click();await gone();
  await page.waitForFunction(()=>location.hash==='#/writing/ouroboros-auto-experimentation',null,{timeout:8000});
  // Discovery is remembered across visits.
  const found=await page.evaluate(()=>JSON.parse(localStorage.getItem('eric_eggs_v1')||'[]'));
  for(const [s,id] of [['pong','33'],['pendulum','34'],['minerva','35'],['ouroboros','36']])assert(found.includes(id),tag(s)+'discovery saved to local memory');
  assert.deepEqual(errors,[],name+': no page errors');
  console.log('PASS '+name+': oracle machines');
 }finally{await browser.close();}
}
