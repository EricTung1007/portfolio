// 42: one physical oracle. The bowls open, Deep Thought was inside, the bowls close, and only then does the ball become Earth.
// Everything can be turned: the sealed ball, whatever is inside the open ball, and the Earth.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
const quat=s=>s.split(',').map(Number);
const angle=(a,b)=>{const p=quat(a),q=quat(b);return 2*Math.acos(Math.min(1,Math.abs(p.reduce((s,v,i)=>s+v*q[i],0))));};
// The ball and its bowls never run under the title bar or the narration, at any screen size, open or sealed.
for(const [name,width,height] of [['laptop',1366,768],['short desktop',1280,600],['landscape phone',844,390],['tablet',768,1024],['small phone',360,640],['ultrawide',3440,1440]]){
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width,height},isMobile:width<800&&height<800,hasTouch:width<800&&height<800,reducedMotion:'no-preference'});
  await page.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
  await page.goto(base);await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'forty-two'})));
  const canvas=page.locator('.forty-two-canvas');await canvas.waitFor();
  const measure=()=>page.evaluate(()=>{const c=document.querySelector('.forty-two-canvas'),[x,y,R,spread,top,bottom,w,h,axis]=c.dataset.ball.split(',').map((v,i)=>i<8?+v:v),vertical=axis==='y',rect=c.getBoundingClientRect(),n=document.querySelector('.forty-two-narrative').getBoundingClientRect(),b=document.querySelector('.scene-bar').getBoundingClientRect();
   return {top:y-R-(vertical?spread:0),bottom:y+R+(vertical?spread:0),left:x-R-(vertical?0:spread),right:x+R+(vertical?0:spread),bar:b.bottom-rect.top,narration:n.left<rect.left+w*.5?n.top-rect.top:h,w,open:+c.dataset.open};});
  for(const chapter of [0,2]){
   if(chapter)await page.getByText('[next]').click();
   await page.waitForFunction(c=>c===0?+document.querySelector('.forty-two-canvas').dataset.storyTime>2:+document.querySelector('.forty-two-canvas').dataset.open>.99,chapter,{timeout:20000});
   const m=await measure();
   assert(m.top>=m.bar-1,name+': ball clear of the title bar ('+m.top.toFixed(0)+' vs '+m.bar.toFixed(0)+')');assert(m.bottom<=m.narration+1,name+': ball clear of the narration ('+m.bottom.toFixed(0)+' vs '+m.narration.toFixed(0)+')');
   assert(m.left>=-1&&m.right<=m.w+1,name+': ball inside the width');
  }
  console.log('PASS',name,'42 layout');
 }finally{await browser.close();}
}
for(const [name,width,height] of [['desktop',1440,900],['phone',390,740]]){
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
  await page.goto(base);await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'forty-two'})));
  const canvas=page.locator('.forty-two-canvas');await canvas.waitFor();
  const read=()=>page.evaluate(()=>{const c=document.querySelector('.forty-two-canvas');return {t:+c.dataset.storyTime,open:+c.dataset.open,earth:+c.dataset.earth,target:c.dataset.spinTarget,shell:c.dataset.shellPose,machine:c.dataset.machinePose};});
  const jump=async chapter=>{const at=()=>canvas.getAttribute('data-story-chapter').then(Number);while(await at()<chapter){const before=await at();await page.getByText('[next]').click();await page.waitForFunction(n=>+document.querySelector('.forty-two-canvas').dataset.storyChapter>n,before,{timeout:6000});}};
  // Record the whole story at its own pace; no frame may hold an open ball and an Earth at once.
  await page.evaluate(()=>{window.__rec=[];const tick=()=>{requestAnimationFrame(tick);const c=document.querySelector('.forty-two-canvas');if(c)window.__rec.push([+c.dataset.storyTime,+c.dataset.open,+c.dataset.earth]);};tick();});
  const box=await canvas.boundingBox(),cx=box.x+box.width/2,cy=box.y+box.height*.43;
  // 1. The sealed ball turns when dragged (and the machine does not exist yet).
  await page.waitForTimeout(1900);
  let a=await read();assert.equal(a.target,'oracle');assert.equal(a.open,0);
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.scene-bar,.scene-controls,.scene-note')].map(e=>getComputedStyle(e).clipPath)),['none','none','none'],name+': settled controls are not clipped (a clip cuts off the focus ring and border)');
  await page.mouse.move(cx,cy);await page.mouse.down();for(let i=1;i<=10;i++){await page.mouse.move(cx+i*10,cy+i*2);await page.waitForTimeout(16);}
  await page.waitForTimeout(40);let b=await read();assert(angle(a.shell,b.shell)>.15,name+': dragging the sealed ball turns it');assert.equal(b.machine,a.machine,name+': Deep Thought does not turn while sealed');
  await page.mouse.up();
  // 2. Open: the drag turns Deep Thought and leaves the shell where it is.
  await jump(2);await page.waitForTimeout(500);
  a=await read();assert.equal(a.open,1);assert.equal(a.target,'machine');
  const seam=quat(await canvas.getAttribute('data-seam-normal'));assert(Math.abs(seam[height>width?1:0])>.99,name+': opening axis follows orientation');
  {const tilt=height>width?.43:1;assert(quat(await canvas.getAttribute('data-bowl-facing')).every(v=>Math.abs(v-tilt)<(tilt===1?.01:.02)),name+': both open bowls face the viewer'+(tilt===1?'':' by the phone reference tilt (.43), the shell dome stays visible'));}
  {const [,,R,spread]=(await canvas.getAttribute('data-ball')).split(',').map(Number);if(height>width)assert(Math.abs(spread/R-.66)<.02,name+': the phone opening keeps the bowls .66 radii from the centre ('+(spread/R).toFixed(2)+')');else assert(Math.abs(spread/R-1.12)<.03||spread/R<1.12,name+': the bowls never open wider than 1.12 radii');}
  await page.mouse.move(cx,cy);await page.mouse.down();for(let i=1;i<=10;i++){await page.mouse.move(cx+i*12,cy-i*3);await page.waitForTimeout(16);}
  await page.waitForTimeout(40);b=await read();assert(angle(a.machine,b.machine)>.2,name+': dragging the open ball turns Deep Thought');assert.equal(b.shell,a.shell,name+': the open bowls stay put');
  await page.mouse.up();
  // arrow keys turn the same object
  await canvas.focus();a=await read();await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowDown');await page.waitForTimeout(60);b=await read();assert(angle(a.machine,b.machine)>.1,name+': arrow keys turn Deep Thought');
  // 42 has no cursors at all: the page's work cursors take no part, and their layer is hidden.
  await jump(3);await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.builder-layer')).visibility),'hidden',name+': no cursors in 42');
  // 3. Closing comes first: the ball is sealed before any Earth appears.
  await jump(5);await page.waitForFunction(()=>+document.querySelector('.forty-two-canvas').dataset.storyTime>=35.2,null,{timeout:12000});
  a=await read();assert.equal(a.open,0,name+': sealed again by 35.2 s');assert.equal(a.earth,0,name+': no Earth before the bowls are closed');
  // 4. Earth grows slowly from the sealed ball and can be turned.
  await page.waitForFunction(()=>+document.querySelector('.forty-two-canvas').dataset.earth>.05,null,{timeout:12000});
  a=await read();assert.equal(a.open,0);assert.equal(a.target,'earth');
  assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.builder-layer')).visibility),'hidden',name+': still no cursors at Earth');
  await page.mouse.move(cx,cy);await page.mouse.down();for(let i=1;i<=10;i++){await page.mouse.move(cx-i*10,cy+i*4);await page.waitForTimeout(16);}
  await page.waitForTimeout(40);b=await read();assert(angle(a.shell,b.shell)>.12,name+': dragging the Earth turns it');await page.mouse.up();
  const rec=await page.evaluate(()=>window.__rec);
  assert(rec.length>30);assert(rec.every(([,o,e])=>!(o>0&&e>0)),name+': never an open ball and an Earth together');
  assert(rec.every(([t,o],i)=>i===0||t<rec[i-1][0]||Math.abs(o-rec[i-1][1])<.35),name+': the bowls move continuously, no frame jumps');
  // 5. Escape from the Earth: the ball un-turns, is already sealed, and flies home. Nothing is left behind.
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!document.querySelector('.secret-scene'),null,{timeout:8000});
  assert(await page.evaluate(()=>!document.documentElement.dataset.secretScene&&!document.querySelector('main')?.closest('[inert]')&&!document.querySelector('.forty-two-canvas')));
  // 6. Escape from the open ball: the bowls close on the way out.
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'forty-two'})));
  await canvas.waitFor();await jump(2);await page.waitForTimeout(400);
  await page.evaluate(()=>{window.__rec=[];const tick=()=>{requestAnimationFrame(tick);const c=document.querySelector('.forty-two-canvas');if(c)window.__rec.push(+c.dataset.open);};tick();});
  await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('.secret-scene'),null,{timeout:8000});
  const closing=await page.evaluate(()=>window.__rec);assert(closing[0]>.9&&closing.some(o=>o>.2&&o<.8),name+': the open bowls visibly close while leaving');
  // 7. 0x2A opens one bit wrong. A wrong click answers truthfully and plays nothing; the right byte plays 42.
  await page.evaluate(()=>{location.hash='#/writing/.answer';});
  await page.locator('.byte-lattice').waitFor();
  const byte=async()=>parseInt((await page.locator('.byte-lattice button span').allTextContents()).join(''),2);
  const ones=n=>n.toString(2).replace(/0/g,'').length;
  const start=await byte();assert.notEqual(start,42,name+': 0x2A does not open as 42');assert.equal(ones(start^42),1,name+': exactly one bit is wrong');
  assert.match(await page.locator('.byte-note').textContent(),/One bit is wrong/);assert.notEqual(await page.locator('h1').textContent(),'0x2A');
  const pick=bit=>page.getByRole('button',{name:'Bit '+bit,exact:true});
  const wrong=[0,1,2,3,4,5,6,7].find(k=>!((start^42)>>k&1)),right=[0,1,2,3,4,5,6,7].find(k=>(start^42)>>k&1);
  await pick(wrong).click();assert.match(await page.locator('.byte-note').textContent(),/Farther · 2 bits/,name+': a wrong digit says it is farther');
  await page.waitForTimeout(1200);assert(await page.evaluate(()=>!document.documentElement.dataset.secretScene),name+': a wrong byte plays nothing');
  await pick(wrong).click();assert.match(await page.locator('.byte-note').textContent(),/Closer · 1 bit /,name+': undoing it is closer');
  await pick(right).click();assert.equal(await byte(),42);assert.equal(await page.locator('h1').textContent(),'0x2A');assert.match(await page.locator('.byte-note').textContent(),/The universe answers/);
  await page.waitForFunction(()=>document.documentElement.dataset.secretScene==='forty-two'&&!!document.querySelector('.forty-two-canvas'),null,{timeout:6000});
  await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('.secret-scene'),null,{timeout:8000});
  assert.equal(await page.locator('h1').textContent(),'0x2A');assert(await page.locator('.byte-replay').isVisible(),name+': the solved page offers a replay');
  assert.deepEqual(errors,[]);
  console.log('PASS',name,'42 scene: open, close, Earth, turn, leave, 0x2A byte puzzle');
 }finally{await browser.close();}
}
