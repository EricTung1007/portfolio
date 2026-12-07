// Every common screen can scroll to an upright eight, and the ball is interactive exactly there.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
const sizes=[['phone portrait',390,844,true],['small phone',320,568,true],['phone landscape',844,390,true],['tiny landscape',640,360,true],['tablet portrait',820,1180,true],['tablet landscape',1180,820,true],['laptop',1440,900,false],['short desktop',1366,650,false],['1080p',1920,1080,false],['ultrawide',3440,1440,false],['tall',1080,1920,false]];
const equalPose=(a,b,t=.0002)=>Math.abs(a.reduce((sum,v,i)=>sum+v*b[i],0))>1-t;
const upright=[0,0,0,1];
for(const [name,width,height,touch] of sizes){
 const browser=await (touch&&width<500&&process.env.WEBKIT!=="0"?webkit:chromium).launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.locator('.persistent-ball canvas').waitFor();
  await page.waitForFunction(()=>+document.querySelector('.persistent-ball canvas')?.dataset.ballDiameter>0);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);
  const pose=()=>page.evaluate(()=>document.querySelector('.persistent-ball canvas').dataset.q.split(',').map(Number));
  const start=await pose();
  // Sweep down the page the way a visitor scrolls, and look for a place that is both upright and interactive.
  const found=await page.evaluate(async()=>{
   const holder=document.querySelector('.persistent-ball'),canvas=holder.querySelector('canvas'),max=document.documentElement.scrollHeight-innerHeight,hits=[];
   const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,40))));
   for(let y=0;y<=Math.min(max,900);y+=12){scrollTo(0,y);await frame();const q=canvas.dataset.q.split(',').map(Number);
    if(Math.abs(q[3])>.9999&&holder.dataset.background==='false'&&!holder.inert&&holder.dataset.maskRects==='0'&&getComputedStyle(canvas).pointerEvents!=='none')hits.push(y);}
   return {max,hits};
  });
  assert(found.hits.length>=3,name+': no scroll position shows an upright, interactive ball ('+found.hits.length+' hits, max scroll '+found.max+')');
  // Land in the middle of that place and use the ball.
  const y=found.hits[Math.floor(found.hits.length/2)];
  await page.evaluate(y=>scrollTo(0,y),y);await page.waitForTimeout(400);
  assert(equalPose(await pose(),upright),name+': upright where interactive');
  const box=await page.evaluate(()=>{const c=document.querySelector('.persistent-ball canvas'),r=c.getBoundingClientRect();return {x:r.left+Number(c.dataset.ballCenterX),y:r.top+Number(c.dataset.ballCenterY),d:Number(c.dataset.ballDiameter)};});
  assert(box.x>0&&box.y>0&&box.x<width&&box.y<height,name+': ball centre is on screen');
  // The visitor takes the ball: the guide lets go and the drag owns it.
  await page.mouse.move(box.x-box.d*.15,box.y);await page.mouse.down();await page.mouse.move(box.x+box.d*.15,box.y+box.d*.1,{steps:8});await page.mouse.up();await page.mouse.move(2,2);await page.waitForTimeout(500);
  assert(!equalPose(await pose(),upright,.002),name+': a drag turns the ball and it is not pulled back upright');
  // A thrown ball keeps its own spin; the guide waits until the ball is at rest again.
  await page.waitForFunction(()=>Math.hypot(...document.querySelector('.persistent-ball canvas').dataset.spinVector.split(',').map(Number))<.03,null,{timeout:15000});
  // Back at the top the page shows the pose it started with; scrolling down again returns the upright eight.
  await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(500);
  await page.evaluate(y=>scrollTo(0,y),y);await page.waitForTimeout(500);
  assert(equalPose(await pose(),upright),name+': the upright eight comes back on the next pass');
  assert.deepEqual(errors,[],name+': page errors');
  console.log('PASS '+name+' '+width+'x'+height+': upright and interactive over '+found.hits[0]+'-'+found.hits[found.hits.length-1]+' px of '+found.max);
 }finally{await browser.close();}
}
