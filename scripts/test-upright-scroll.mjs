// On every common screen the eight is upright in the middle of the scroll range where the ball is interactive,
// and the ball keeps turning with the page at the ordinary rate (only the starting angle depends on the screen).
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
const sizes=[['phone portrait',390,844,true],['small phone',320,568,true],['phone landscape',844,390,true],['tiny landscape',640,360,true],['tablet portrait',820,1180,true],['tablet landscape',1180,820,true],['laptop',1440,900,false],['short desktop',1366,650,false],['1080p',1920,1080,false],['ultrawide',3440,1440,false],['tall',1080,1920,false]];
const dotUpright=q=>Math.abs(q[3]);
for(const [name,width,height,touch] of sizes){
 const browser=await (touch&&width<500&&process.env.WEBKIT!=='0'?webkit:chromium).launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.locator('.persistent-ball canvas').waitFor();
  await page.waitForFunction(()=>+document.querySelector('.persistent-ball canvas')?.dataset.ballDiameter>0);await page.evaluate(()=>document.fonts.ready);
  await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.uprightAt&&document.querySelector('.persistent-ball canvas')?.dataset.phase==='on',null,{timeout:10000});
  const pose=()=>page.evaluate(()=>document.querySelector('.persistent-ball canvas').dataset.q.split(',').map(Number));
  const at=Number(await page.locator('.persistent-ball').getAttribute('data-upright-at')),max=await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
  assert(at>=0&&at<=max,name+': the upright scroll position is reachable ('+at+' of '+max+')');
  const goTo=async y=>{await page.evaluate(y=>scrollTo(0,y),y);await page.waitForTimeout(700);};
  // The middle of the interactive range: upright, interactive, nothing cutting into the ball.
  await goTo(at);
  assert(dotUpright(await pose())>.99995,name+': upright eight at the middle of the interactive range');
  const state=await page.evaluate(()=>{const h=document.querySelector('.persistent-ball'),c=h.querySelector('canvas');return {bg:h.dataset.background,inert:h.inert,cuts:h.dataset.maskRects,pointer:getComputedStyle(c).pointerEvents};});
  assert.deepEqual(state,{bg:'false',inert:false,cuts:'0',pointer:'auto'},name+': the ball is interactive where it is upright');
  // The ball is not held there: it keeps turning with the page, at the ordinary rate, on both sides.
  const expected=Math.cos(Math.PI*120/1800);
  for(const y of [at+120,at-120].filter(v=>v>=0&&v<=max)){await goTo(y);const d=dotUpright(await pose());assert(Math.abs(d-expected)<.006,name+': 120 px away the ball has turned by the ordinary scroll rate ('+d.toFixed(4)+' vs '+expected.toFixed(4)+')');}
  await goTo(at);assert(dotUpright(await pose())>.99995,name+': the same scroll position gives the same upright eight again');
  // Taking the ball: the drag owns it, the start phase lets go, scrolling still turns it from where the visitor left it.
  const box=await page.evaluate(()=>{const c=document.querySelector('.persistent-ball canvas'),r=c.getBoundingClientRect();return {x:r.left+Number(c.dataset.ballCenterX),y:r.top+Number(c.dataset.ballCenterY),d:Number(c.dataset.ballDiameter)};});
  assert(box.x>0&&box.y>0&&box.x<width&&box.y<height,name+': ball centre is on screen');
  await page.mouse.move(box.x-box.d*.15,box.y);await page.mouse.down();await page.mouse.move(box.x+box.d*.15,box.y+box.d*.1,{steps:8});await page.mouse.up();await page.mouse.move(2,2);await page.waitForTimeout(400);
  assert(dotUpright(await pose())<.998,name+': a drag turns the ball');
  await page.waitForFunction(()=>Math.hypot(...document.querySelector('.persistent-ball canvas').dataset.spinVector.split(',').map(Number))<.03,null,{timeout:15000});
  assert.equal(await page.locator('.persistent-ball canvas').getAttribute('data-phase'),'released',name+': the start phase lets go once the visitor has turned the ball');
  const before=await pose();await goTo(Math.min(max,at+200));
  const after=await pose();assert(Math.abs(after.reduce((n,v,i)=>n+v*before[i],0))<.9995,name+': scrolling still turns the ball the visitor has turned');
  assert.deepEqual(errors,[],name+': page errors');
  console.log('PASS '+name+' '+width+'x'+height+': upright at '+Math.round(at)+' px of '+max+', turning with the page on both sides');
 }finally{await browser.close();}
}
