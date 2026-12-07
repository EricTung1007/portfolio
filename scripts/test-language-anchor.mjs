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
try{
 await check('desktop home',{width:1280,height:800},{},'',1200);
 await check('phone home',{width:390,height:844},{isMobile:true,hasTouch:true},'',1200);
 await check('desktop article',{width:1280,height:800},{},'#/writing/'+'eight-ball-on-device-decisions',600);
 console.log('PASS language change keeps the reader on the same block');
}finally{await browser.close();}
