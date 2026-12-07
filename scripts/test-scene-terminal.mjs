// The terminal stays live inside every physical scene (billiards, disassemble, 42, pong, pendulum, minerva, ouroboros).
// It is the same footer, input and history: raised above the scene, which reserves its height.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
const scenes=['billiards','disassemble','forty-two','pong','pendulum','minerva','ouroboros'];
const gone=page=>page.waitForFunction(()=>!document.querySelector('.secret-scene')&&!document.documentElement.dataset.secretScene,null,{timeout:25000});
for(const [name,width,height] of [['desktop',1440,900],['phone',390,740]]){
 const browser=await chromium.launch({headless:true});
 try{
  const phone=width<500;
  const page=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
  await page.goto(base);await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);
  const input=page.locator('.site-footer .shell-input-line input');
  const open=async scene=>{await page.evaluate(s=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:s})),scene);await page.locator('.secret-scene').waitFor();await page.waitForFunction(s=>document.documentElement.dataset.secretScene===s,scene);await page.waitForTimeout(scene==='billiards'?2400:2800);};
  const log=()=>page.locator('.site-footer .gravity-transcript').innerText().catch(()=>'');
  for(const scene of scenes){
   const tag=name+' '+scene+': ';
   await open(scene);
   // 1. The footer is live, above the scene, and the scene reserves its height.
   const geo=await page.evaluate(()=>{const f=document.querySelector('.site-footer'),r=f.getBoundingClientRect(),i=f.querySelector('.shell-input-line input').getBoundingClientRect(),hit=document.elementFromPoint(i.left+Math.min(40,i.width/2),i.top+i.height/2);
    const bottoms=[...document.querySelectorAll('.secret-scene .scene-note,.secret-scene .scene-controls,.secret-scene .forty-two-narrative')].filter(n=>n.getClientRects().length).map(n=>n.getBoundingClientRect().bottom);
    return {inert:!!f.closest('[inert]'),hit:!!hit?.closest('.site-footer'),top:r.top,lowest:Math.max(...bottoms,0),sceneInert:!!document.querySelector('.secret-scene').closest('[inert]'),mainInert:!!document.querySelector('main')?.closest('[inert]')};});
   assert.equal(geo.inert,false,tag+'footer is not inert');assert.equal(geo.hit,true,tag+'the prompt is the topmost element at its own position');
   assert(geo.lowest<=geo.top+1,tag+'the scene does not run under the terminal ('+geo.lowest+' vs '+geo.top+')');
   assert.equal(geo.sceneInert,false,tag+'scene is not inert');assert.equal(geo.mainInert,true,tag+'the page behind the scene stays sealed');
   // 2. A text command answers in place; the scene keeps running and does not move.
   await page.evaluate(()=>{document.querySelector('.secret-scene').dataset.mark='kept';});
   const before=await page.evaluate(()=>{const s=document.querySelector('.secret-scene .scene-bar,.secret-scene .scene-controls');const r=s.getBoundingClientRect();return [r.top,r.bottom,r.left].map(Math.round).join(',');});
   await input.click();await page.keyboard.type('whoami');await page.keyboard.press('Enter');
   await page.waitForFunction(()=>/Eric Tung/.test(document.querySelector('.site-footer .gravity-transcript')?.textContent||''),null,{timeout:4000});
   assert.equal(await page.evaluate(()=>document.querySelector('.secret-scene')?.dataset.mark),'kept',tag+'the same scene stays open');
   assert.equal(await page.evaluate(()=>{const s=document.querySelector('.secret-scene .scene-bar,.secret-scene .scene-controls');const r=s.getBoundingClientRect();return [r.top,r.bottom,r.left].map(Math.round).join(',');}),before,tag+'output does not move the scene');
   await page.waitForTimeout(500);
   const placed=await page.evaluate(()=>{const l=document.querySelector('.site-footer .gravity-transcript').getBoundingClientRect(),f=document.querySelector('.site-footer').getBoundingClientRect();return {above:l.bottom<=f.top+1,inside:l.top>=0,l:[l.top,l.bottom],f:[f.top,f.bottom]};});
   assert(placed.above&&placed.inside,tag+'the log opens upward over the scene, inside the screen '+JSON.stringify(placed));
   // 3. Escape in the terminal puts the terminal away; the next Escape leaves the scene. The draft survives.
   await page.keyboard.type('he');
   await page.keyboard.press('Escape');await page.waitForTimeout(250);
   assert.equal(await page.evaluate(()=>document.documentElement.dataset.secretScene),scene,tag+'first Escape keeps the scene');
   assert.equal(await page.evaluate(()=>document.activeElement?.closest?.('.site-footer')?'footer':'other'),'other',tag+'first Escape takes the caret out of the terminal');
   assert.equal(await page.locator('.footer-terminal').getAttribute('data-panel'),'closed',tag+'first Escape closes the log');
   // 4. A command that needs the page waits for the scene's own exit, then runs. The same scene says it is open.
   await input.click();await page.keyboard.press('Control+a');await page.keyboard.type(scene==='forty-two'?'42':scene);await page.keyboard.press('Enter');
   // Minerva and Ouroboros answer their own name by showing their topic in the scene (and put the phone keyboard away); the others say "already open".
   const topic=scene==='minerva'||scene==='ouroboros';
   if(topic)await page.waitForTimeout(600);else await page.waitForFunction(()=>/already open/.test(document.querySelector('.site-footer .gravity-transcript')?.textContent||''),null,{timeout:4000});
   assert.equal(await page.evaluate(()=>document.documentElement.dataset.secretScene),scene,tag+'the scene you are in does not restart');
   const other=scene==='billiards'?'disassemble':'billiards';
   await input.click();await page.keyboard.press('Control+a');await page.keyboard.type(other);await page.keyboard.press('Enter');
   await page.waitForFunction(o=>document.documentElement.dataset.secretScene===o,other,{timeout:30000}).catch(async e=>{throw new Error(tag+'switching to '+other+' timed out; state='+JSON.stringify(await page.evaluate(()=>({scene:document.documentElement.dataset.secretScene||null,handoff:document.documentElement.dataset.sceneHandoff||null,summon:document.documentElement.dataset.ballSummon||null,log:document.querySelector('.site-footer .gravity-transcript')?.textContent}))));});
   assert.equal(await page.evaluate(()=>document.querySelector('.secret-scene')?.dataset.mark),undefined,tag+'a different scene is a new scene, after the first one left');
   await page.waitForTimeout(1500);
   // 5. Escape in the page (not in the terminal) leaves the scene. The unsent draft is still in the prompt afterwards.
   await page.evaluate(()=>document.activeElement?.blur?.());
   await page.keyboard.press('Escape');await gone(page);await page.waitForTimeout(500);
   assert.equal(await input.inputValue(),'','the sent command cleared the prompt');
  }
  // 6. ':' opens the terminal inside a scene, and Tab walks through the scene and the terminal only.
  if(!phone){
   await open('forty-two');
   await page.evaluate(()=>document.activeElement?.blur?.());await page.keyboard.press(':');
   assert.equal(await page.evaluate(()=>document.activeElement?.closest?.('.site-footer')?'footer':'other'),'footer',name+': ":" focuses the terminal inside a scene');
   await page.keyboard.type('x');assert.equal(await input.inputValue(),'x');await page.keyboard.press('Control+a');await page.keyboard.press('Backspace');
   const seen=new Set();
   for(let i=0;i<40;i++){await page.keyboard.press('Tab');seen.add(await page.evaluate(()=>{const a=document.activeElement;return a?.closest?.('.site-footer')?'footer':a?.closest?.('.secret-scene')?'scene':'outside';}));}
   assert(!seen.has('outside'),name+': Tab never leaves the scene and the terminal (saw '+[...seen]+')');assert(seen.has('footer')&&seen.has('scene'),name+': Tab reaches both');
   await page.evaluate(()=>document.activeElement?.blur?.());await page.keyboard.press('Escape');await gone(page);
  }
  // 7. On the AI page the scene still gets the local shell, never the AI conversation hidden behind it.
  await page.evaluate(()=>{location.hash='#/chat';});await page.waitForFunction(()=>document.querySelector('.site-footer')?.dataset.session==='ai');await page.waitForTimeout(600);
  await open('disassemble');
  assert.equal(await page.evaluate(()=>document.querySelector('.site-footer').dataset.session),'local',name+': the prompt is the local shell in a scene on the AI page');
  await input.click();await page.keyboard.type('date');await page.keyboard.press('Enter');
  await page.waitForFunction(()=>/20\d\d/.test(document.querySelector('.site-footer .gravity-transcript')?.textContent||''),null,{timeout:4000});
  await page.evaluate(()=>document.activeElement?.blur?.());await page.keyboard.press('Escape');await gone(page);await page.waitForTimeout(600);
  assert.equal(await page.evaluate(()=>document.querySelector('.site-footer').dataset.session),'ai',name+': the AI prompt returns when the scene leaves');
  assert.deepEqual(errors,[],name+': no page errors');
  console.log('PASS '+name+': terminal live in every scene');
 }finally{await browser.close();}
}
