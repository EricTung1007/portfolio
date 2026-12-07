import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.PORTFOLIO_TEST_URL||'http://127.0.0.1:4173/portfolio/';
const browser=await chromium.launch({headless:true});
await mkdir('artifacts/ui',{recursive:true});
const angleError=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
async function open(page){
 await page.goto(base);await page.locator('.portrait').waitFor();await page.locator('.footer-prompt').click();
 const cmd=page.locator('.hidden-shell input');await cmd.fill('billiards');await cmd.press('Enter');
 const canvas=page.locator('.pool-table');await canvas.waitFor();await page.waitForFunction(()=>document.querySelector('.pool-table')?.dataset.ready==='true');
 await assertSceneBackdrop(page);
 return canvas;
}
async function assertSceneBackdrop(page){
 const backdrop=await page.locator('.billiards-scene').evaluate(el=>{
  const r=el.getBoundingClientRect(),style=getComputedStyle(el),paper=getComputedStyle(el.querySelector('.scene-bar')).backgroundColor;
  // A fixed layer cannot paint under a classic scrollbar gutter (html keeps scrollbar-gutter:stable), so
  // measure coverage against the reachable fixed box. The page background paints the gutter itself.
  const probe=document.createElement('div');probe.style.cssText='position:fixed;inset:0;visibility:hidden;pointer-events:none';document.body.append(probe);
  const box=probe.getBoundingClientRect();probe.remove();
  const gutter=innerWidth-box.right;
  return {background:style.backgroundColor,paper,opaque:style.backgroundColor!=='rgba(0, 0, 0, 0)',covers:r.left<=box.left+1&&r.top<=box.top+1&&r.right>=box.right-1&&r.bottom>=box.bottom-1,gutter,gutterPaper:gutter<=0||getComputedStyle(document.body).backgroundColor===paper};
 });
 assert.ok(backdrop.opaque&&backdrop.covers,'settled billiards must cover the entire viewport: '+JSON.stringify(backdrop));
 assert.ok(backdrop.gutterPaper,'scrollbar gutter uses the theme paper: '+JSON.stringify(backdrop));
 assert.equal(backdrop.background,backdrop.paper,'scene backdrop matches the active theme');
}
async function geometry(canvas){
 return canvas.evaluate(el=>{const r=el.getBoundingClientRect(),d=el.dataset;return {left:r.left,top:r.top,width:r.width,height:r.height,scale:Number(d.tableScale),x:Number(d.tableX),y:Number(d.tableY),vertical:d.orientation==='portrait',diameter:Number(d.ballDiameter),angle:Number(d.aimAngle),shots:Number(d.shots),cue:d.cue.split(',').map(Number)};});
}
function screen(g,x,y){return {x:g.left+g.x+(g.vertical?y:x)*g.scale,y:g.top+g.y+(g.vertical?1000-x:y)*g.scale};}
async function fits(page,canvas,vertical,minDiameter){
 const g=await geometry(canvas);assert.equal(g.vertical,vertical);assert.ok(g.diameter>=minDiameter,'ball diameter '+g.diameter);
 for(const [x,y] of [[0,0],[1000,0],[0,500],[1000,500],[500,0],[500,500]]){
  const p=screen(g,x,y);assert.ok(p.x-g.scale*27>=g.left-1&&p.x+g.scale*27<=g.left+g.width+1&&p.y-g.scale*27>=g.top-1&&p.y+g.scale*27<=g.top+g.height+1,'pocket fits');
 }
 const box=await page.locator('.pool-shoot').boundingBox(),viewport=page.viewportSize();
 assert.ok(box&&(box.height>=43||await page.locator('.billiards-scene').getAttribute('data-touch')!=='true')&&box.y>=0&&box.y+box.height<=viewport.height+1,'shoot button fully visible');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow');
 const locked=await page.locator('.billiards-scene').evaluate(el=>{const controls=el.querySelector('.pool-controls');return {scene:el.scrollHeight<=el.clientHeight+1,controls:controls.scrollHeight<=controls.clientHeight+1,root:getComputedStyle(document.documentElement).overflowY,scroll:scrollY};});assert(locked.scene&&locked.controls,'no internal scene or sidebar scrolling '+JSON.stringify(locked));assert.equal(locked.root,'hidden');
 await page.mouse.wheel(0,500);assert.equal(await page.evaluate(()=>scrollY),locked.scroll,'wheel cannot move the underlying page');
 return g;
}
try{
 for(const [width,height,minDiameter] of [[390,844,11],[320,700,8],[430,932,13]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:2});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const canvas=await open(page);const g=await fits(page,canvas,true,minDiameter);
  assert.equal(await page.locator('.billiards-scene').getAttribute('data-touch'),'true');
  assert.ok(await page.evaluate(()=>document.activeElement?.tagName!=='INPUT'),'terminal keyboard dismissed');
  const target=screen(g,650,310);await page.touchscreen.tap(target.x,target.y);
  const expected=Math.atan2(310-g.cue[1],650-g.cue[0]);await page.waitForFunction(a=>Math.abs(Number(document.querySelector('.pool-table')?.dataset.aimAngle)-a)<.035,expected);
  assert.equal((await geometry(canvas)).shots,0,'tap aims, never fires');
  const client=await page.context().newCDPSession(page),from=screen(g,650,310),to=screen(g,680,250);
  const touch=async(type,p)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p.x,y:p.y,id:1}]:[]});
  await touch('touchStart',from);await touch('touchMove',{x:(from.x+to.x)/2,y:(from.y+to.y)/2});await touch('touchMove',to);await touch('touchEnd');
  await page.waitForFunction(()=>Math.abs(Number(document.querySelector('.pool-table')?.dataset.aimAngle))<.035);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.equal((await geometry(canvas)).shots,0,'drag aims without firing');
  const before=(await geometry(canvas)).angle;await page.getByRole('button',{name:'Aim clockwise',exact:true}).tap();
  await page.waitForFunction(a=>Math.abs(Number(document.querySelector('.pool-table')?.dataset.aimAngle)-a-Math.PI/360)<.004,before);
  const shotPower=page.getByRole('slider',{name:'Shot power'});assert.ok((await shotPower.boundingBox()).height>=43);
  // The native touch slider remains operable, and the explicit shot works.
  const powerBox=await shotPower.boundingBox();await page.touchscreen.tap(powerBox.x+powerBox.width*.85,powerBox.y+powerBox.height/2);
  await page.screenshot({path:'artifacts/ui/billiards-'+width+'x'+height+'.png'});
  await page.locator('.pool-shoot').tap();await page.waitForFunction(()=>Number(document.querySelector('.pool-table')?.dataset.shots)===1);
  if(width===390){
   await page.setViewportSize({width:844,height:390});await page.waitForFunction(()=>document.querySelector('.pool-table')?.dataset.orientation==='landscape');
   await fits(page,canvas,false,10);assert.equal((await geometry(canvas)).shots,1,'rotation does not reset game');
   await page.screenshot({path:'artifacts/ui/billiards-landscape.png'});
  }
  await page.locator('.scene-bar button').tap();await canvas.waitFor({state:'detached'});assert.equal(await page.locator('#root').getAttribute('inert'),null);
  assert.equal(errors.length,0,errors.join('\n'));await page.close();
 }
 const desktop=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const canvas=await open(desktop);const g=await geometry(canvas);assert.equal(g.vertical,false);assert.equal(await desktop.locator('.pool-fine-aim').isVisible(),false);
 // Check both palettes without changing the saved theme preference.
 const originalTheme=await desktop.evaluate(()=>document.documentElement.getAttribute('data-theme'));
 for(const theme of ['light','dark']){
  await desktop.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
  await assertSceneBackdrop(desktop);
 }
 await desktop.evaluate(theme=>{if(theme===null)delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=theme;},originalTheme);
 const target=screen(g,680,250);await desktop.mouse.move(target.x,target.y);await desktop.mouse.down();await desktop.mouse.move(target.x-80,target.y,{steps:5});await desktop.mouse.up();
 await desktop.waitForFunction(()=>Number(document.querySelector('.pool-table')?.dataset.shots)===1);await desktop.keyboard.press('Escape');await canvas.waitFor({state:'detached'});
 // Test the actual painted glyph and play a legal final-ball shot.
 for(const [width,height] of [[320,568],[667,320],[1024,768],[1440,900]]){
  const mobile=width<700,page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',deviceScaleFactor:mobile?2:1});
  await page.addInitScript(()=>{
   const balls=Array.from({length:16},(_,id)=>({id,x:id===0?500:id===8?500:700,y:id===0?280:id===8?180:250,vx:0,vy:0,down:id!==0&&id!==8}));
   localStorage.setItem('eric_pool_v1',JSON.stringify({balls,player:0,groups:['solid','stripe'],phase:'aim',breaking:false,first:null,rail:[],sunk:[],called:-1,winner:null,message:'aim',shots:0}));
   localStorage.setItem('eric_pool_v1:mode','local');
   const original=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...rest){if(this.canvas.classList.contains('pool-table')&&text==='8')this.canvas.dataset.testEightPaint=[x,y].join(',');return original.call(this,text,x,y,...rest);};
  });
  // The terminal now stays live under the scene, so the smallest phone gives a prompt row to it (about 50 px): 5 px balls there, 6 px elsewhere.
  const canvas=await open(page),g=await fits(page,canvas,height>width,width<=320&&height<=568?5:6);
  const eight=screen(g,500,180),paint=(await canvas.getAttribute('data-test-eight-paint')).split(',').map(Number);
  assert(Math.hypot(paint[0]+g.left-eight.x,paint[1]+g.top-eight.y)<1,'actual eight glyph at correct physical center');
  assert(await page.locator('.pool-shoot').isDisabled(),'call a pocket before firing');
  await page.locator('.pool-pocket select').selectOption({value:'1'});assert(await page.locator('.pool-shoot').isEnabled());
  const target=screen(g,500,180);
  if(mobile)await page.touchscreen.tap(target.x,target.y);else await page.mouse.move(target.x,target.y);
  await page.waitForFunction(()=>Math.abs(Number(document.querySelector('.pool-table')?.dataset.aimAngle)+Math.PI/2)<.035);
  await page.getByRole('slider',{name:'Shot power'}).fill('0.65');
  await page.screenshot({path:'artifacts/ui/billiards-final-'+width+'x'+height+'.png'});
  await page.locator('.pool-shoot').click();await page.waitForFunction(()=>document.querySelector('.pool-table')?.dataset.phase==='end',{},{timeout:30000});
  assert.equal(await canvas.getAttribute('data-eight-down'),'true');assert.match(await page.locator('.pool-score').innerText(),/P1 wins/);
  await page.keyboard.press('Escape');await canvas.waitFor({state:'detached'});assert.notEqual(await page.evaluate(()=>getComputedStyle(document.documentElement).overflowY),'hidden','page scroll restored');await page.close();
 }
 console.log('PASS touch portrait, landscape resize, no scroll, painted eight, called pocket and complete endgame shot');
}finally{await browser.close();}
