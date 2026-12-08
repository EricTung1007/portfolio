// disassemble: the ball glides into the free band and opens there, every face carries its answer, and the loose twenty-first
// piece (42) rises out of the die. Touching it, or its button, closes the ball and starts the 42 story.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
for(const [name,width,height] of [['desktop',1440,900],['laptop',1366,768],['landscape phone',844,390],['tablet',768,1024],['phone',390,740]]){
 const browser=await chromium.launch({headless:true});
 try{
  const mobile=width<800&&height<800||width===768;
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
  await page.goto(base);await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);
  const enter=async()=>{await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'disassemble'})));await page.locator('.split-canvas').waitFor();};
  const ready=async()=>{await page.waitForFunction(()=>{const c=document.querySelector('.split-canvas');return c&&+c.dataset.splitAmount>.99&&c.dataset.tile;},null,{timeout:15000});};
  await enter();await ready();
  // The idle motor turns the actual three-dimensional die, not a canvas overlay.
  const die=page.locator('.split-canvas'),pose=()=>die.evaluate(c=>c.dataset.diePose);
  const initial=await pose();await page.waitForFunction(p=>document.querySelector('.split-canvas')?.dataset.diePose!==p,initial);
  assert.equal(await die.getAttribute('data-idle-spin'),'true',name+': idle spin is active');
  await die.focus();await die.press('ArrowRight');
  await page.waitForFunction(()=>document.querySelector('.split-canvas')?.dataset.idleSpin==='false');
  const stopped=await pose();await page.waitForTimeout(300);assert.equal(await pose(),stopped,name+': manual turn takes ownership');
  assert.equal(await die.getAttribute('data-tile-shape'),'triangle');
  const tri=(await die.getAttribute('data-tile-points')).split(';').map(p=>p.split(',').map(Number));
  assert.equal(tri.length,3);assert(tri.every(p=>p.every(Number.isFinite)));
  // 1. The pair sits inside the band between the title bar and the controls: nothing runs under a bar.
  const m=await page.evaluate(()=>{const c=document.querySelector('.split-canvas'),r=c.getBoundingClientRect(),[x,y,R,spread,axis]=c.dataset.center.split(',').map((v,i)=>i<4?+v:v),bar=document.querySelector('.scene-bar').getBoundingClientRect(),ctl=document.querySelector('.scene-controls').getBoundingClientRect();
   const v=axis==='y';return {top:y-R-(v?spread:0),bottom:y+R+(v?spread:0),left:x-R-(v?0:spread),right:x+R+(v?0:spread),bar:bar.bottom,ctl:ctl.top,w:innerWidth};});
  assert(m.top>=m.bar-1,name+': ball clear of the title bar ('+m.top.toFixed(0)+' vs '+m.bar.toFixed(0)+')');assert(m.bottom<=m.ctl+1,name+': ball clear of the controls ('+m.bottom.toFixed(0)+' vs '+m.ctl.toFixed(0)+')');assert(m.left>=-1&&m.right<=m.w+1,name+': ball inside the width');
  // 2. The loose piece is out, answers the pointer, and starts 42 when touched.
  const tile=await page.evaluate(()=>{const c=document.querySelector('.split-canvas'),r=c.getBoundingClientRect(),[x,y,h]=c.dataset.tile.split(',').map(Number);return {x:r.left+x,y:r.top+y,h};});
  assert(tile.y-tile.h>=m.bar-1,name+': the loose piece is clear of the title bar');
  if(!mobile){await page.mouse.move(tile.x,tile.y);await page.waitForTimeout(150);assert.equal(await page.locator('.split-canvas').evaluate(c=>c.style.cursor),'pointer',name+': the piece answers the pointer');await page.mouse.move(5,height/2);await page.waitForTimeout(80);assert.equal(await page.locator('.split-canvas').evaluate(c=>c.style.cursor),'',name+': empty space does not');}
  await page.mouse.click(tile.x,tile.y);
  await page.locator('.forty-two-canvas').waitFor({timeout:20000});
  assert.equal(await page.locator('.split-canvas').count(),0,name+': the die scene is gone when 42 starts');
  await page.keyboard.press('Escape');await page.locator('.forty-two-canvas').waitFor({state:'detached',timeout:20000});
  // 3. The button does the same for keyboard users.
  await enter();await ready();await page.getByRole('button',{name:/42 ↗/}).click();await page.locator('.forty-two-canvas').waitFor({timeout:20000});
  await page.keyboard.press('Escape');await page.locator('.forty-two-canvas').waitFor({state:'detached',timeout:20000});
  // 4. Closing with Escape: the pair closes step by step and the ball is back on the page where it was.
  await enter();await ready();await page.evaluate(()=>{window.__rec=[];const tick=()=>{requestAnimationFrame(tick);const c=document.querySelector('.split-canvas');if(c)window.__rec.push(+c.dataset.splitAmount);};tick();});
  await page.keyboard.press('Escape');await page.locator('.split-canvas').waitFor({state:'detached',timeout:15000});
  const rec=await page.evaluate(()=>window.__rec);let rises=0;for(let i=1;i<rec.length;i++)if(rec[i]>rec[i-1]+.02)rises++;
  assert.equal(rises,0,name+': closing never reopens');assert(rec.length>40,name+': closing takes many frames');
  assert.notEqual(await page.evaluate(()=>getComputedStyle(document.querySelector('.persistent-ball')).opacity),'0',name+': the ball on the page is back');
  assert.deepEqual(errors,[],name+': no page errors');
  console.log('PASS '+name+' disassemble: band layout, words, loose 42 piece');
 }finally{await browser.close();}
}
