import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base='http://127.0.0.1:4173/portfolio/';
await mkdir('artifacts/ui',{recursive:true});
for(const [name,engine,viewport,touch] of [
 ['chromium-desktop',chromium,{width:1440,height:1000},false],
 ['webkit-phone',webkit,{width:390,height:600},true]
]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.zoomFrames=[];
   let old='';
   const capture=()=>{const c=document.querySelector('.pool-transition');if(c?.dataset.progress&&c.dataset.active==='true'){const d=c.dataset,p=d.progress;if(p!==old){old=p;window.zoomFrames.push({p:+p,x:+d.focusX,y:+d.focusY,r:+d.focusRadius,hx:+d.homeX,hy:+d.homeY,hr:+d.homeRadius,tx:+d.tableX,ty:+d.tableY,tr:+d.tableRadius,spin:+d.returnSpin,q:d.returnQ?.split(',').map(Number),poseRenderer:d.poseRenderer,opacity:+d.returnOpacity,targetOpacity:+d.targetOpacity,closing:document.querySelector('.billiards-scene')?.dataset.closing==='true'});}}requestAnimationFrame(capture);};requestAnimationFrame(capture);
  });
  await page.goto(base);await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);
  const input=page.locator('.hidden-shell input'),run=async cmd=>{await input.fill(cmd);await input.press('Enter');};
  await input.scrollIntoViewIfNeeded();const initialBox=await page.locator('.site-footer').boundingBox();const initialHeight=await page.evaluate(()=>document.documentElement.scrollHeight);
  await run('gravity zero');const world=page.locator('.gravity-world');await world.waitFor();
  const mode=page.getByRole('combobox',{name:'Gravity mode'});
  await page.waitForFunction(()=>document.querySelector('.gravity-world')?.dataset.mode==='zero');
  const initial=await world.evaluate(el=>({camera:el.dataset.camera,scroll:scrollY,count:el.dataset.pieces}));
  const capturedHeight=Number(await world.getAttribute('data-world-height'));assert(Math.abs(capturedHeight-initialHeight)<=24,'pre-entry layout settled within one terminal line');assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight),capturedHeight,'actual DOM document height fixed at capture');await page.waitForFunction(()=>document.documentElement.dataset.gravityDock==='compact');assert((await page.locator('.site-footer').boundingBox()).height<85,'compact footer independent of reserved document height');
  await page.waitForFunction(()=>{const o=document.querySelector('.gravity-orbit');return o&&+o.dataset.ring>0&&+o.dataset.ring<.95;});
  await page.waitForFunction(()=>document.querySelector('.gravity-orbit')?.dataset.phase==='settled');
  assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.gravity-piece[data-source=ball-canvas]')).opacity),'0','space: the orbiting ball is the only ball; the held rigid-body copy stays hidden');
  await world.evaluate(el=>{window.testGravityWorld=el;window.testGravityPiece=el.querySelector('.gravity-piece');});
  if(!touch){await page.mouse.wheel(0,-700);await page.mouse.wheel(0,700);}else{assert(await world.evaluate(el=>getComputedStyle(el).touchAction==='none'),'mobile world disables native panning');assert(await world.evaluate(el=>{const e=new Event('touchmove',{bubbles:true,cancelable:true});el.dispatchEvent(e);return e.defaultPrevented;}),'touch scrolling is cancelled');}
  await page.evaluate(()=>{window.scrollTo(0,0);window.dispatchEvent(new WheelEvent('wheel',{deltaY:800,cancelable:true}));});
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(()=>scrollY),initial.scroll,'document scroll stays locked');
  assert.equal(await world.getAttribute('data-camera'),initial.camera,'wheel cannot pan zero-gravity world');
  const empty=await world.evaluate(el=>{const e=el.getBoundingClientRect();for(let y=20;y<e.height-70;y+=25)for(let x=10;x<e.width;x+=25)if(document.elementFromPoint(x,y)===el)return {x,y};return null;});
  if(empty){await page.mouse.move(empty.x,empty.y);await page.mouse.down();await page.mouse.move(empty.x,Math.min(viewport.height-60,empty.y+100),{steps:4});await page.mouse.up();assert.equal(await world.getAttribute('data-camera'),initial.camera,'empty drag does not pan');}
  await mode.selectOption('moon');
  await page.waitForFunction(()=>{const d=document.querySelector('.gravity-world')?.dataset;return d?.mode==='moon'&&+d.gravityY>0&&+d.gravityY<259;});
  assert(await world.evaluate(el=>el===window.testGravityWorld&&el.querySelector('.gravity-piece')===window.testGravityPiece),'same physical scene and same body elements');
  await page.waitForFunction(()=>Math.abs(+document.querySelector('.gravity-world').dataset.gravityY-260)<1);
  await run('gravity australia');
  await page.waitForFunction(()=>{const d=document.querySelector('.gravity-world')?.dataset;return d?.mode==='reverse'&&+d.gravityY<260&&+d.gravityY>-1499;});
  await page.waitForFunction(()=>Math.abs(+document.querySelector('.gravity-world').dataset.gravityY+1500)<1);
  assert.equal(await world.getAttribute('data-camera'),initial.camera,'Australia never follows falling objects');
  assert.equal(await world.getAttribute('data-world-height'),String(capturedHeight));assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight),capturedHeight,'actual DOM height after Australia');
  await mode.selectOption('earth');await page.waitForFunction(()=>Math.abs(+document.querySelector('.gravity-world').dataset.gravityY-1500)<1);
  if(!touch){await page.mouse.move(30,100);await page.mouse.move(200,150,{steps:12});await page.waitForFunction(()=>{const d=document.querySelector('.cursor-trace')?.dataset;return +d?.cells>0&&+d?.meanVY>0&&+d?.fall>0;});await page.waitForFunction(()=>document.querySelector('.cursor-trace')?.dataset.cells==='0');}
  assert.equal(await world.getAttribute('data-pieces'),initial.count);
  await mode.selectOption('zero');await page.waitForFunction(()=>Math.abs(+document.querySelector('.gravity-world').dataset.gravityY)<1);
  await page.screenshot({path:'artifacts/ui/gravity-mode-'+name+'.png'});
  await page.waitForFunction(()=>document.querySelector('.gravity-orbit')?.dataset.phase==='settled');
  await page.evaluate(()=>{window.savedGravity=document.querySelector('.gravity-world');window.savedOrbit=document.querySelector('.gravity-orbit canvas');});
  const begin=Date.now();await run('billiards');
  const overlay=page.locator('.pool-transition'),table=page.locator('.pool-table');await overlay.waitFor();assert(Date.now()-begin<1800,'pool begins without repairing the page');assert.equal(await world.getAttribute('data-suspended'),'true');assert(await world.evaluate(el=>el===window.savedGravity));
  const frozen=await world.locator('.gravity-piece').evaluateAll(nodes=>nodes.map(n=>n.style.transform));
  const q1=(await page.locator('.gravity-orbit canvas').getAttribute('data-q')).split(',').map(Number);
  await page.waitForFunction(()=>window.zoomFrames.some(f=>f.p>0));
  assert.deepEqual(await world.locator('.gravity-piece').evaluateAll(nodes=>nodes.map(n=>n.style.transform)),frozen,'world remains frozen while camera owns ball');
  await page.waitForFunction(()=>{const p=+document.querySelector('.pool-transition').dataset.progress;return p>=.43&&p<=.56;});
  await page.screenshot({path:'artifacts/ui/zoom-in-'+name+'.png'});
  await page.waitForFunction(()=>document.querySelector('.pool-table')?.dataset.ready==='true');
  assert.equal(await overlay.getAttribute('data-renderer'),'ascii-glyphs','zoom redraws ASCII glyphs, not a bitmap');
  const entered=await page.evaluate(()=>window.zoomFrames.filter(f=>!f.closing));
  assert(entered.length>5,'transition rendered intermediate frames');
  const first=entered[0],peak=entered.reduce((a,b)=>a.r>b.r?a:b),end=entered[entered.length-1];
  assert(Math.hypot(first.x-first.hx,first.y-first.hy)<12,'begins on actual homepage ball');
  assert(peak.r>first.hr*1.4,'zooms in before revealing table');
  assert(Math.hypot(peak.x-viewport.width/2,peak.y-viewport.height/2)<25,'zoom is centered in viewport');
  assert(Math.abs(end.r-end.tr)<3,'ends on table eight ball');
  const entryDot=(a,b)=>Math.abs(a.reduce((n,v,i)=>n+v*b[i],0)),upright=[0,0,0,1];
  assert(first.q&&entryDot(first.q,q1)>.9999,'entry begins at the actual captured orientation');
  assert(entered.some(f=>f.poseRenderer==='spherical'&&f.spin>.15&&f.spin<.85&&f.q?.every(Number.isFinite)&&entryDot(f.q,upright)<.99),'the visible entry shell actually rotates');
  assert(end.q&&entryDot(end.q,upright)>.99999&&end.spin===0,'the table eight is upright and faces the viewer');
  const beforeTable=entered.find(f=>f.p>=.48&&f.p<.63);
  assert(beforeTable&&entryDot(beforeTable.q,upright)>.99999,'orientation settles at zoom peak');assert(entered.some(f=>f.p>.12&&f.p<.40&&f.r>first.r&&f.spin>.1&&f.spin<.9&&entryDot(f.q,upright)<.99),'zoom and physical rotation overlap on approach');
  assert.equal(await table.getAttribute('data-orientation'),touch?'portrait':'landscape');
  if(!touch){await page.mouse.move(35,100);await page.mouse.move(200,180,{steps:12});assert.equal(await page.locator('.cursor-trace').getAttribute('data-cells'),'0');assert.equal(await page.locator('.cursor-trace').evaluate(el=>getComputedStyle(el).display),'none');}
  const capturedPose=await page.locator('.gravity-orbit canvas').getAttribute('data-q');
  await page.locator('.pool-shoot').click();await page.waitForFunction(()=>+document.querySelector('.pool-table').dataset.shots===1);
  await page.locator('.scene-bar button').click();
  await page.waitForFunction(()=>{const p=+document.querySelector('.pool-transition').dataset.progress;return p>=.43&&p<=.56;});
  await page.screenshot({path:'artifacts/ui/zoom-out-'+name+'.png'});
  await table.waitFor({state:'detached'});
  const returned=await page.evaluate(()=>window.zoomFrames.filter(f=>f.closing));
  assert(returned.length>5,'exit rendered intermediate frames');
  const startOut=returned[0],peakOut=returned.reduce((a,b)=>a.r>b.r?a:b),lastOut=returned[returned.length-1];
  assert(Math.hypot(startOut.x-startOut.tx,startOut.y-startOut.ty)<15,'exit zoom starts on table eight ball');
  assert(peakOut.r>startOut.tr*10,'exit zooms into table eight ball');
  assert(Math.hypot(lastOut.x-lastOut.hx,lastOut.y-lastOut.hy)<12&&Math.abs(lastOut.r-lastOut.hr)<8,'returns to actual homepage eight ball');
  assert(returned.some(f=>f.spin>.15&&f.spin<.85&&f.q?.every(Number.isFinite)),'visible 3D rotational return');const expected=capturedPose.split(',').map(Number);assert(lastOut.q&&Math.abs(lastOut.q.reduce((n,v,i)=>n+v*expected[i],0))>.9999&&Math.abs(lastOut.opacity-lastOut.targetOpacity)<.02,'return ends at original facing and light');assert(await world.evaluate(el=>el===window.savedGravity&&el.querySelector('.gravity-orbit canvas')===window.savedOrbit),'same world and same orbital ball on return');await page.waitForFunction(()=>!document.documentElement.dataset.gravitySuspended);assert.equal(await world.getAttribute('data-mode'),'zero');assert(capturedPose,'captured ball pose exists');
  assert.equal(await page.locator('#root').getAttribute('inert'),null);assert.equal(await page.locator('html').getAttribute('data-scene-handoff'),null);assert.equal(await page.locator('body').evaluate(el=>el.style.overflow),'hidden');await page.emulateMedia({reducedMotion:'reduce'});await run('gravity off');await world.waitFor({state:'detached'});await page.emulateMedia({reducedMotion:'no-preference'});
  if(!touch){for(const route of ['#/chat','#/weekly','#/writing/.answer','#/portfolio']){await page.goto(base+route);await page.locator('.cursor-trace').waitFor();await page.mouse.move(20,100);await page.mouse.move(180,135,{steps:10});await page.waitForFunction(()=>+document.querySelector('.cursor-trace')?.dataset.cells>0);await page.waitForFunction(()=>document.querySelector('.cursor-trace')?.dataset.cells==='0');}}
  await page.emulateMedia({reducedMotion:'reduce'});await run('billiards');await table.waitFor();await page.waitForFunction(()=>document.querySelector('.pool-table').dataset.ready==='true');await page.keyboard.press('Escape');await table.waitFor({state:'detached'});
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('PASS '+name+': locked scrolling, uninterrupted gravity modes, zoom-in/zoom-out anchors, gameplay, reduced motion');
 }finally{await browser.close();}
}
