import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.PORTFOLIO_TEST_URL||'http://127.0.0.1:4173/portfolio/';
const browser=await chromium.launch({headless:true});
const RECORD=()=>{window.__theme=[];let on=true;(function f(){if(!on)return;const s=getComputedStyle(document.documentElement),b=getComputedStyle(document.body);window.__theme.push({t:performance.now(),bg:b.backgroundColor,ink:b.color,header:getComputedStyle(document.querySelector('.site-header')).backgroundColor,shift:document.documentElement.hasAttribute('data-theme-shift'),theme:document.documentElement.dataset.theme});requestAnimationFrame(f)})();window.__themeStop=()=>{on=false;return window.__theme};};
const rgb=c=>c.match(/\d+/g).slice(0,3).map(Number);
const lum=c=>{const [r,g,b]=rgb(c);return .2126*r+.7152*g+.0722*b;};
async function open(options={}){
 const page=await browser.newPage({viewport:{width:1280,height:800},...options});
 await page.goto(base);await page.locator('.portrait').waitFor();await page.waitForTimeout(2500);
 return page;
}
const palette=(page)=>page.evaluate(()=>{const html=document.documentElement;const s=['--paper','--ink','--sub','--line','--accent','--tint','--well','--trace-ink'].filter(n=>html.style.getPropertyValue(n)).join(',');return {style:s,theme:html.dataset.theme,shift:html.hasAttribute('data-theme-shift'),meta:document.querySelector('meta[name=theme-color]')?.getAttribute('content'),paper:getComputedStyle(html).getPropertyValue('--paper').trim()};});
try{
 // 1. One toggle: the palette travels over several frames, in order, and lands on the stylesheet value.
 const page=await open();
 await page.evaluate(`(${RECORD})()`);
 await page.getByRole('button',{name:'Switch theme'}).click();await page.waitForTimeout(900);
 const frames=await page.evaluate('window.__themeStop()');
 const steps=[...new Set(frames.map(f=>f.bg))];
 assert.ok(steps.length>=5,'page background must travel through intermediate colors, got '+steps.length);
 const lums=steps.map(lum);for(let i=1;i<lums.length;i++)assert.ok(lums[i]<=lums[i-1]+.5,'background moves one way only (light to dark)');
 // No single frame carries more than 60 percent of the whole change: no hidden flash.
 const total=lum(steps[0])-lum(steps[steps.length-1]);let biggest=0;for(let i=1;i<frames.length;i++)biggest=Math.max(biggest,Math.abs(lum(frames[i].bg)-lum(frames[i-1].bg)));
 assert.ok(biggest<=total*.6,`largest one-frame step ${biggest.toFixed(1)} of ${total.toFixed(1)}`);
 // Header follows the page directly: never lighter than the page by more than a few levels once moving.
 for(const f of frames)assert.ok(Math.abs(lum(f.header)-lum(f.bg))<=12,'header stays with the page palette: '+f.header+' vs '+f.bg);
 const first=frames.findIndex(f=>f.theme==='dark'),last=frames.findLastIndex(f=>f.shift);
 assert.ok(first>=0&&frames[first].shift,'attribute and palette travel start together');
 const duration=frames[last+1].t-frames[first].t;assert.ok(duration>300&&duration<700,'travel takes about 420 ms, got '+duration.toFixed(0));
 let end=await palette(page);assert.equal(end.style,'','no inline palette left behind');assert.equal(end.shift,false);assert.equal(end.meta,end.paper,'browser chrome color is the new paper');
 assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(32, 34, 31)','dark paper reached');
 // 2. Reversal in the middle starts from the color on screen: no jump.
 await page.evaluate(`(${RECORD})()`);
 await page.getByRole('button',{name:'Switch theme'}).click();await page.waitForTimeout(150);
 await page.getByRole('button',{name:'Switch theme'}).click();await page.waitForTimeout(900);
 const rev=await page.evaluate('window.__themeStop()');
 const ls=rev.map(f=>lum(f.bg));let worst=0;for(let i=1;i<ls.length;i++)worst=Math.max(worst,Math.abs(ls[i]-ls[i-1]));
 const full=lum('rgb(248, 247, 243)')-lum('rgb(32, 34, 31)');
 assert.ok(worst<=full*.45,`reversal is continuous, worst step ${worst.toFixed(1)} of ${full.toFixed(1)}`);
 assert.ok(Math.max(...ls)<lum('rgb(248, 247, 243)')-10,'reversal turned around before reaching light');assert.ok(Math.max(...ls)>lum('rgb(32, 34, 31)')+10,'reversal did start toward light');
 end=await palette(page);assert.equal(end.theme,'dark');assert.equal(end.style,'');assert.equal(end.paper,'#20221f');
 await page.close();
 // 3. Reduced motion: the state changes at once, nothing travels.
 const calm=await open({reducedMotion:'reduce'});
 await calm.evaluate(`(${RECORD})()`);
 await calm.getByRole('button',{name:'Switch theme'}).click();await calm.waitForTimeout(500);
 const still=await calm.evaluate('window.__themeStop()');
 assert.ok(new Set(still.map(f=>f.bg)).size<=2,'reduced motion switches in one step');assert.ok(!still.some(f=>f.shift));
 await calm.close();
 // 4. The ball is lit with the page: after the palette lands its glyphs use the new ink, not the old one.
 const ball=await open();
 const glyphInk=()=>ball.evaluate(()=>{const c=document.querySelector('.ball-canvas'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data;let r=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>40){r+=d[i];n++;}return n?r/n:-1;});
 const before=await glyphInk();
 await ball.getByRole('button',{name:'Switch theme'}).click();await ball.waitForTimeout(1200);
 const after=await glyphInk();
 assert.ok(before>=0&&after>=0&&after>before+60,`ball glyphs turn light with the dark page (${before.toFixed(0)} -> ${after.toFixed(0)})`);
 await ball.close();
 // 5. Existing trail pixels recolour while the same theme clock runs, without a new pointer stroke.
 const trail=await open();
 const samples=await trail.evaluate(async()=>{
  const c=document.querySelector('.cursor-trace'),root=document.documentElement;
  const stroke=(x,y)=>document.body.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:x,clientY:y,pointerType:'mouse'}));
  stroke(35,240);for(let i=1;i<=5;i++){await new Promise(r=>setTimeout(r,32));stroke(35+i*5,240);}
  const read=()=>{const d=c.getContext('2d').getImageData(0,0,Math.ceil(c.width*.15),c.height).data;let sum=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>35){sum+=d[i];n++;}return {ink:n?sum/n:-1,cells:+c.dataset.cells,palette:getComputedStyle(root).getPropertyValue('--trace-ink').trim()};};
  await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
  const out=[read()];document.querySelector('button[aria-label="Switch theme"]').click();
  const start=performance.now();while(performance.now()-start<470){await new Promise(requestAnimationFrame);out.push(read());}
  return out;
 });
 assert(samples[0].cells>0&&samples[0].ink>=0,'real trail pixels exist before toggle');
 assert(samples.slice(1).every(s=>s.cells>0),'theme switch preserves existing trail cells');
 const colored=samples.filter(s=>s.ink>=0);
 assert(colored.some(s=>s.ink>samples[0].ink+30&&s.ink<180),'trail uses intermediate palette colors');
 assert(colored.some(s=>s.ink>210),'the same existing trail becomes light');
 await trail.close();
 console.log('PASS theme travels as one palette on the lamp clock, reverses from the screen, and snaps under reduced motion');
}finally{await browser.close();}
