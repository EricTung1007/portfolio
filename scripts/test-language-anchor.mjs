import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.PORTFOLIO_TEST_URL||'http://127.0.0.1:4173/portfolio/';
const browser=await chromium.launch({headless:true});
const BLOCKS='main :is(h1,h2,h3,p,pre,table,li,.record,.publication)';
// The block a reader is on must stay where it is when the language changes length, on every route and both ways.
async function check(name,viewport,options,hash,scrollTo){
 const page=await browser.newPage({viewport,...options});
 await page.goto(base+hash);await page.locator('.portrait,.article-body,main').first().waitFor();await page.waitForTimeout(4500);
 await page.evaluate(y=>scrollTo(0,Math.min(y,document.documentElement.scrollHeight-innerHeight)),scrollTo);await page.waitForTimeout(500);
 for(const turn of ['en to zh','zh to en']){
  const before=await page.evaluate(sel=>{const line=Math.max(60,document.querySelector('.site-header').getBoundingClientRect().bottom)+4,list=[...document.querySelectorAll(sel)],i=list.findIndex(b=>{const r=b.getBoundingClientRect();return r.height>0&&r.bottom>line;});window.__held=list[i];return {i,top:list[i].getBoundingClientRect().top,y:scrollY};},BLOCKS);
  assert.ok(before.y>200,name+': page was scrolled');
  // Sample the first frames after the click: the held block never leaves its place, not even for one frame.
  const shifts=await page.evaluate(async()=>{const out=[],held=window.__held,top=held.getBoundingClientRect().top;document.querySelector('.preferences button').click();for(let i=0;i<8;i++){await new Promise(r=>requestAnimationFrame(r));out.push(held.isConnected?held.getBoundingClientRect().top-top:NaN);}return out;});
  await page.waitForTimeout(700);
  const worst=Math.max(...shifts.filter(Number.isFinite).map(Math.abs));
  assert.ok(worst<=2,`${name} ${turn}: reading block moved ${worst.toFixed(1)} px after the language change`);
 }
 await page.close();
}
// Words that change pass through random characters of the new script, then settle exactly. Same words stay still.
async function scramble(){
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 await page.goto(base);await page.locator('.intro-description').waitFor();await page.waitForTimeout(4500);
 const probe=await page.evaluate(async()=>{
  const el=document.querySelector('.intro-description'),doc=document.documentElement,en=el.textContent;
  document.querySelector('.preferences button').click();
  await new Promise(r=>requestAnimationFrame(r));
  const first=el.textContent,flag=doc.dataset.languageScramble;
  const frames=[];for(let i=0;i<40;i++){await new Promise(r=>requestAnimationFrame(r));frames.push(el.textContent);}
  return {en,first,flag,frames};
 });
 assert.equal(probe.flag,'1','scramble is flagged while it runs');
 assert.notEqual(probe.first,probe.en);assert.match(probe.first,/\p{Script=Han}/u);
 assert.ok(probe.first.includes('AI'),'a word that is the same in both languages stays still');
 assert.ok(probe.frames.every(f=>f.includes('AI')),'AI never scrambles');
 await page.waitForFunction(()=>!document.documentElement.dataset.languageScramble,null,{timeout:3000});
 const settled=await page.evaluate(()=>({desc:document.querySelector('.intro-description').textContent,nav:[...document.querySelectorAll('.site-header nav a')].map(a=>a.textContent),button:document.querySelector('.preferences button').textContent}));
 // The settled page equals a page that loaded in Chinese: no stray noise is left behind.
 const control=await browser.newPage({viewport:{width:1280,height:800}});
 await control.addInitScript(()=>{try{localStorage.setItem('eric_language','zh');}catch{}});
 await control.goto(base);await control.locator('.intro-description').waitFor();await control.waitForTimeout(4500);
 const want=await control.evaluate(()=>({desc:document.querySelector('.intro-description').textContent,nav:[...document.querySelectorAll('.site-header nav a')].map(a=>a.textContent),button:document.querySelector('.preferences button').textContent}));
 assert.deepEqual(settled,want);await control.close();
 // A second switch in the middle of the first lands on the right language, with clean text.
 const quick=await page.evaluate(async()=>{
  const b=document.querySelector('.preferences button');b.click();await new Promise(r=>setTimeout(r,120));b.click();
  await new Promise(r=>setTimeout(r,1800));
  return {flag:document.documentElement.dataset.languageScramble||'',desc:document.querySelector('.intro-description').textContent,lang:document.documentElement.lang};
 });
 assert.equal(quick.flag,'');assert.equal(quick.lang,'zh-Hant');assert.equal(quick.desc,want.desc);
 await page.close();
 // Reduced motion: no scramble, same final text at once.
 const calm=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
 await calm.goto(base);await calm.locator('.intro-description').waitFor();await calm.waitForTimeout(800);
 const instant=await calm.evaluate(async()=>{document.querySelector('.preferences button').click();await new Promise(r=>requestAnimationFrame(r));return {flag:document.documentElement.dataset.languageScramble||'',desc:document.querySelector('.intro-description').textContent};});
 assert.equal(instant.flag,'');assert.equal(instant.desc,want.desc);await calm.close();
}
try{
 await scramble();
 await check('desktop home',{width:1280,height:800},{},'',1200);
 await check('phone home',{width:390,height:844},{isMobile:true,hasTouch:true},'',1200);
 await check('desktop article',{width:1280,height:800},{},'#/writing/'+'eight-ball-on-device-decisions',600);
 console.log('PASS language change scrambles changed words only, settles exactly, and keeps the reader on the same block');
}finally{await browser.close();}
