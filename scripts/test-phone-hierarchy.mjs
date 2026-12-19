// Phone pass and heading hierarchy (2026-12-16, from the design review W3, W5 and the 390px check the review skipped).
// - A section title (h2) is larger than the record titles (h3) under it, on a laptop and on a phone.
// - The weekly list keeps its arrows in one right column, level with the first line of a title that wraps.
// - No page scrolls sideways on a phone; every button and stand-alone link is at least 24px (WCAG 2.5.8).
// - "load model" sits at the right edge of the local AI bar.
// - The ball's controls rest quieter (still AA) until the first use, then return to full strength; hover and focus also bring them back.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.BASE||'http://127.0.0.1:4173/portfolio/';
const browser=await chromium.launch({headless:true});
const sizes=[['laptop',{width:1280,height:800},false],['phone',{width:390,height:844},true],['small phone',{width:320,height:640},true]];
const ratio=(a,b)=>{const L=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2];};const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
try{
 for(const theme of ['light','dark']) for(const [name,vp,mobile] of sizes){
  const ctx=await browser.newContext({viewport:vp,isMobile:mobile,hasTouch:mobile});
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(t=>{localStorage.setItem('eric_terminal_theme',t);localStorage.setItem('eric_boot_v1','1');},theme);
  const tag=theme+' '+name+': ';
  // Hierarchy on the home page.
  await page.goto(base+'#/portfolio');await page.waitForSelector('.section-heading h2');await page.waitForTimeout(1500);
  const sizesOf=await page.evaluate(()=>{const f=s=>[...document.querySelectorAll(s)].map(e=>parseFloat(getComputedStyle(e).fontSize));return {h2:f('.section-heading h2'),h3:f('.record-content h3,.publication h3')};});
  assert(sizesOf.h2.length>=3&&sizesOf.h3.length>=4,tag+'found the headings');
  assert(Math.min(...sizesOf.h2)>=Math.max(...sizesOf.h3)+2,tag+'section titles are larger than record titles '+JSON.stringify(sizesOf));
  // Weekly list.
  await page.goto(base+'#/weekly');await page.waitForSelector('.post-row');await page.waitForTimeout(1500);
  const rows=await page.evaluate(()=>[...document.querySelectorAll('.post-row')].slice(0,12).map(r=>{const arrow=r.lastElementChild.getBoundingClientRect(),box=r.getBoundingClientRect(),t=r.children[1],range=document.createRange();range.selectNodeContents(t.firstChild?.nodeType===1?t.firstElementChild:t);const first=range.getClientRects()[0];return {right:Math.round(box.right-arrow.right),arrowTop:arrow.top,firstTop:first.top,firstBottom:first.bottom};}));
  assert(rows.length>=5,tag+'weekly rows');
  assert(new Set(rows.map(r=>r.right)).size===1,tag+'arrows share one right column '+JSON.stringify(rows.map(r=>r.right)));
  for(const r of rows)assert(r.arrowTop<r.firstBottom&&r.arrowTop>r.firstTop-8,tag+'arrow is level with the first line of the title');
  // Phone: nothing scrolls sideways, targets are big enough.
  if(mobile){
   for(const hash of ['#/portfolio','#/chat','#/weekly','#/writing/minervas-den-architecture','#/zzz']){
    await page.goto(base+hash);await page.waitForTimeout(1800);
    const r=await page.evaluate(()=>{const small=[];for(const e of document.querySelectorAll('a,button,input,select,textarea')){if(e.closest('[hidden],.persistent-ball[data-background=true]'))continue;const b=e.getBoundingClientRect(),c=getComputedStyle(e);if(c.visibility==='hidden'||c.display==='none'||!b.width)continue;if(e.tagName==='A'&&c.display==='inline'&&e.closest('p,li,.article-body,.sources'))continue;if(b.height<23.5||b.width<23.5)small.push((e.className||e.tagName)+' '+Math.round(b.width)+'x'+Math.round(b.height));}return {over:document.documentElement.scrollWidth-document.documentElement.clientWidth,small};});
    assert(r.over<=0,tag+hash+' scrolls sideways by '+r.over);
    assert.deepEqual(r.small,[],tag+hash+' small targets');
   }
   await page.goto(base+'#/chat');await page.waitForSelector('.oracle-actions button');await page.waitForTimeout(1200);
   const gap=await page.evaluate(()=>{const bar=document.querySelector('.oracle-status').getBoundingClientRect(),last=[...document.querySelectorAll('.oracle-actions button')].pop().getBoundingClientRect();return Math.round(bar.right-last.right);});
   assert(gap<=2,tag+'"load model" reaches the right edge of the bar ('+gap+'px short)');
  }
  // Ball controls: find a scroll position where the ball is in front.
  await page.goto(base+'#/portfolio');await page.waitForSelector('.persistent-ball');await page.waitForTimeout(1500);
  let front=false;for(let y=0;y<900&&!front;y+=100){await page.evaluate(y=>scrollTo(0,y),y);await page.waitForTimeout(450);front=await page.evaluate(()=>document.querySelector('.persistent-ball')?.dataset.background==='false');}
  assert(front,tag+'the ball comes to the front on the home page');
  const state=()=>page.evaluate(()=>{const c=document.querySelector('.persistent-ball .ball-controls'),b=c.querySelector('button'),s=getComputedStyle(b),paper=getComputedStyle(document.body).backgroundColor,rgb=x=>x.match(/[\d.]+/g).slice(0,3).map(Number);return {engaged:c.dataset.engaged,color:rgb(s.color),paper:rgb(paper),vis:getComputedStyle(c).visibility,op:getComputedStyle(c).opacity,sub:rgb(getComputedStyle(document.documentElement).getPropertyValue('--sub').trim().startsWith('#')?(()=>{const h=getComputedStyle(document.documentElement).getPropertyValue('--sub').trim().slice(1);return 'rgb('+[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)).join(',')+')';})():'rgb(0,0,0)')};});
  const wasEngaged=await page.evaluate(()=>document.querySelector('.persistent-ball .ball-controls').dataset.engaged);
  if(wasEngaged==='0'){
   const rest=await state();
   assert.equal(rest.vis,'visible',tag+'controls are not hidden');
   assert.notDeepEqual(rest.color,rest.sub,tag+'controls rest quieter than the normal text colour');
   assert(ratio(rest.color,rest.paper)>=4.5,tag+'resting controls keep AA contrast ('+ratio(rest.color,rest.paper).toFixed(2)+')');
   if(!mobile){await page.hover('.persistent-ball .ball-controls button');await page.waitForTimeout(450);const h=await state();assert.deepEqual(h.color,h.sub,tag+'hover brings the text back');await page.mouse.move(5,5);}
   await page.click('.persistent-ball .ball-controls button[aria-pressed]');
   await page.waitForTimeout(500);
   const used=await state();
   assert.equal(used.engaged,'1',tag+'the first use engages the controls');
   assert.equal(await page.evaluate(()=>document.querySelector('.persistent-ball .ball-controls button[aria-pressed]').getAttribute('aria-pressed')),'true',tag+'pause answered');
  }
  assert.deepEqual(errors,[],tag+'no page errors');
  await ctx.close();
 }
}finally{await browser.close();}
console.log('PASS phone layout, heading hierarchy and quiet ball controls');
