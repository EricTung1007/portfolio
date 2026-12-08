// The tab: a favicon that is the live ball, a title that writes itself, a dial that clicks.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.PORTFOLIO_TEST_URL||'http://127.0.0.1:4173/portfolio/';
const browser=await chromium.launch({headless:true});
const INIT=`
 window.__ua={hasBeenActive:false};Object.defineProperty(navigator,'userActivation',{configurable:true,get:()=>window.__ua});
 window.__v=[];navigator.vibrate=p=>{window.__v.push(p);return true;};
 window.__t=[];let last='';setInterval(()=>{if(document.title!==last){last=document.title;window.__t.push(last);}},6);
 window.__hide=h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'));};`;
async function open(extra='',desktop=false){
 const ctx=await browser.newContext(desktop?{viewport:{width:1280,height:800},reducedMotion:'no-preference'}:{viewport:{width:390,height:800},hasTouch:true,isMobile:true,reducedMotion:'no-preference'});
 await ctx.addInitScript(INIT+extra);
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.locator('.portrait').waitFor();
 return {ctx,page,errors};
}
const settled=page=>page.waitForFunction(()=>!document.title.endsWith('_')&&document.title.length>3,null,{timeout:8000});
const key=page=>page.evaluate(()=>document.documentElement.dataset.faviconKey||'');
const qOf=k=>k.split('|')[0].split(',').map(Number);
const dot=(a,b)=>Math.abs(a.reduce((s,v,i)=>s+v*b[i],0));
try{
 // ---- Title: written on load, then rewritten on a route change, never swapped.
 {
  const {ctx,page,errors}=await open('',true);
  await settled(page);
  const seen=await page.evaluate(()=>window.__t.slice());
  const final=await page.title();
  assert.match(final,/^eric\.\w+ \| Software engineer \/ Registered nurse$/,'final title is the plain title: '+final);
  assert(seen.length>20,'the title was written a letter at a time: '+seen.length+' states');
  assert(seen.slice(0,-1).some(s=>s.endsWith('_')),'underline caret shows while the pen moves');
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.visibleTitle),final,'the final title is published at once, before the pen finishes');
  await page.evaluate(()=>{window.__t.length=0;});
  await page.locator('.header-inner nav a[href="#/chat"]').click();
  await page.waitForFunction(()=>/^Local AI \| eric\./.test(document.title)&&!document.title.endsWith('_'),null,{timeout:8000});
  const route=await page.evaluate(()=>window.__t.slice());
  assert(route.some(s=>/^eric\.\w+ \| Software/.test(s)&&s.endsWith('_')&&s.length<40),'the old title is backspaced: '+route.slice(0,3));
  assert(route.some(s=>/^Local A_?$|^Local AI \| er_?$/.test(s)||/^Local AI \| eri_$/.test(s)),'the new title is typed');
  // ---- Hidden: the line is set at once. Back: the real title is written again.
  const frozenIcon=await page.evaluate(()=>{const state=[document.documentElement.dataset.faviconKey,document.querySelector('link[rel~=icon]').href];window.__hide(true);return state;});
  assert.equal(await page.title(),'ceci n’est pas un portfolio');
  await page.waitForTimeout(350);
  assert.deepEqual(await page.evaluate(()=>[document.documentElement.dataset.faviconKey,document.querySelector('link[rel~=icon]').href]),frozenIcon,'hidden: the actual icon and pose stay unchanged');
  await page.evaluate(()=>{window.__t.length=0;window.__hide(false);});
  await page.waitForFunction(()=>/^Local AI \| eric\./.test(document.title)&&!document.title.endsWith('_'),null,{timeout:8000});
  const back=await page.evaluate(()=>window.__t.slice());
  assert(back.some(s=>s.startsWith('ceci')&&s.endsWith('_')),'coming back backs out of the hidden line');
  await page.waitForTimeout(350);
  await page.waitForFunction(before=>document.documentElement.dataset.faviconKey!==before,frozenIcon[0]);
  assert((await key(page)).length>0,'visible: the icon resumes the live ball');
  assert.deepEqual(errors,[]);await ctx.close();
 }
 // ---- The portrait hat uses the actual local December, including both midnight boundaries.
 {
  const ctx=await browser.newContext({timezoneId:'Asia/Taipei',reducedMotion:'reduce'});
  const page=await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-11-30T15:59:59Z'));
  await page.goto(base+'?season=christmas');await page.locator('.portrait').waitFor();
  assert.equal(await page.locator('.portrait-hat').count(),0,'November: Christmas preview cannot show the hat');
  await page.clock.setFixedTime(new Date('2026-11-30T16:00:00Z'));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await page.locator('.portrait-hat').waitFor({state:'attached'});
  await page.goto(base+'?season=pi');await page.locator('.portrait-hat').waitFor({state:'attached'});
  await page.clock.setFixedTime(new Date('2026-12-31T16:00:00Z'));
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await page.locator('.portrait-hat').waitFor({state:'detached'});
  await ctx.close();
 }
 // ---- Favicon is the real ball: scrolling turns the icon with the page's ball.
 {
  const {ctx,page,errors}=await open('',true);await settled(page);await page.waitForTimeout(350);
  const href=await page.evaluate(()=>document.querySelector('link[rel~=icon]').href);
  assert(href.startsWith('data:image/png;base64,'),'the live icon is a 32 px PNG');
  const before=await key(page);
  await page.evaluate(()=>scrollBy(0,700));await page.waitForTimeout(900);
  const after=await key(page);
  assert.notEqual(after,before,'scrolling changes the icon');
  const live=await page.evaluate(()=>document.querySelector('.persistent-ball canvas').dataset.q.split(',').map(Number));
  assert(dot(qOf(after),live)>.995,'the icon shows the ball\'s own pose: '+qOf(after)+' vs '+live);
  assert.notEqual(await page.evaluate(()=>document.querySelector('link[rel~=icon]').href),href,'the link changed');
  // Theme change: the icon follows the palette.
  const palette=await page.evaluate(()=>document.documentElement.dataset.faviconKey.split('|').slice(1,4).join('|'));
  await page.getByRole('button',{name:'Switch theme'}).click();await page.waitForTimeout(900);
  assert.notEqual(await page.evaluate(()=>document.documentElement.dataset.faviconKey.split('|').slice(1,4).join('|')),palette,'theme change recolours the icon');
  assert.deepEqual(errors,[]);await ctx.close();
 }
 // ---- The icon mirrors what the ball paints, not only its stored pose: a page change turns the ball once round on screen.
 {
  const {ctx,page,errors}=await open('',true);await settled(page);await page.waitForTimeout(500);
  const sample=()=>page.evaluate(()=>{const c=document.querySelector('.persistent-ball canvas');return {k:(document.documentElement.dataset.faviconKey||'').split('|')[0].split(',').map(Number),q:c.dataset.q.split(',').map(Number),spin:Number(c.dataset.routeSpin||0)};});
  await page.locator('.header-inner nav a[href="#/chat"]').click();
  const seen=[];for(let i=0;i<40;i++){seen.push(await sample());await page.waitForTimeout(30);}
  const turning=seen.filter(o=>o.spin>.15&&o.spin<.85);
  assert(turning.length>=3,'the page-change turn was sampled: '+turning.length);
  assert(new Set(turning.map(o=>o.k.join(','))).size>=3,'the icon turns with the ball during the page change');
  assert(turning.some(o=>dot(o.k,o.q)<.9),'the icon shows the painted pose, which differs from the stored pose while the ball turns');
  assert.deepEqual(errors,[]);await ctx.close();
 }
 // ---- Dial. Before any tap Chrome blocks vibration: nothing is played. After a tap the dial clicks.
 {
  const {ctx,page,errors}=await open();await settled(page);await page.waitForTimeout(300);
  const step=async(total,each)=>{for(let y=0;y<total;y+=each){await page.evaluate(d=>scrollBy(0,d),each);await page.waitForTimeout(70);}await page.waitForTimeout(400);};
    await step(600,60);
  assert.equal((await page.evaluate(()=>window.__v)).length,0,'no vibration before the first tap');
  await page.evaluate(()=>{window.__ua.hasBeenActive=true;});await page.evaluate(()=>{window.__v.length=0;scrollTo(0,0);});await page.waitForTimeout(500);
  await page.evaluate(()=>{window.__v.length=0;});
  const slotNow=()=>page.evaluate(()=>+document.querySelector('.persistent-ball canvas').dataset.dialSlot||0);
  const slot0=await slotNow();
  await step(2700,60);// 45 slots of free travel; the upright guide holds the eight for part of it, so the dial rests there
  const v=await page.evaluate(()=>window.__v);
  const flat=v.map(p=>JSON.stringify(p));
  const clicks=flat.filter(p=>p==='7').length,marks=flat.filter(p=>p==='12').length,zeros=flat.filter(p=>p==='[22,36,10]').length;
  const slot1=await slotNow(),zerosDue=Math.floor(slot1/30)-Math.floor(slot0/30);
  assert(clicks>=15,'light clicks while scrolling: '+clicks);assert(marks>=3,'a mark every 300 px: '+marks);assert.equal(zeros,zerosDue,'one zero per 30 slots crossed ('+slot0+' to '+slot1+'): '+flat.join(' '));assert(zerosDue>=1,'the run crosses a zero');
  assert(flat.every(p=>['7','12','[22,36,10]'].includes(p)),'only dial patterns: '+[...new Set(flat)]);
  const dial=await page.evaluate(()=>{const c=document.querySelector('.persistent-ball canvas');return {clicks:+c.dataset.dialClicks};});
  assert(slot1-slot0<=45&&slot1-slot0>=25,'at most 45 slots of 60 px, fewer while the guide holds the eight: '+(slot1-slot0));assert(dial.clicks>=clicks);
  // End stop: scrolling to the bottom after a long run plays the stop once.
  await page.evaluate(()=>{window.__v.length=0;});
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await page.waitForTimeout(800);
  const bottom=(await page.evaluate(()=>window.__v)).map(p=>JSON.stringify(p));
  assert.equal(bottom.filter(p=>p==='[26,44,26]').length,1,'one stop at the bottom: '+bottom.join(' '));
  // Hidden tab: no vibration.
  await page.evaluate(()=>{window.__v.length=0;window.__hide(true);scrollBy(0,-300);});await page.waitForTimeout(400);
  assert.equal((await page.evaluate(()=>window.__v)).length,0,'a hidden tab never vibrates');
  assert.deepEqual(errors,[]);await ctx.close();
 }
 // ---- The AI page turns the ball on its own. That must never click.
 {
  const {ctx,page}=await open();await settled(page);
  // A touch-only device shows no tab strip: the static icon stays and nothing redraws it.
  await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(()=>[document.querySelector('link[rel~=icon]').getAttribute('href'),document.documentElement.dataset.faviconKey||'']),['./eight.svg',''],'touch-only keeps the static icon');
  await page.evaluate(()=>{window.__ua.hasBeenActive=true;});
  await page.locator('.header-inner nav a[href="#/chat"]').click();
  await page.waitForFunction(()=>document.querySelector('.persistent-ball')?.dataset.context==='ai');
  await page.evaluate(()=>{window.__v.length=0;});
  const q0=await page.evaluate(()=>document.querySelector('.persistent-ball canvas').dataset.q);
  await page.waitForTimeout(2500);
  const q1=await page.evaluate(()=>document.querySelector('.persistent-ball canvas').dataset.q);
  assert.notEqual(q0,q1,'the AI motor really turns the ball');
  assert.equal((await page.evaluate(()=>window.__v)).length,0,'the AI motor does not click');
  await ctx.close();
 }
 // ---- Off switch: the stored choice mutes vibration. The needle still clicks on screen.
 {
  const {ctx,page}=await open(`localStorage.setItem('eric_haptics_v1','0');`);await settled(page);
  await page.evaluate(()=>{window.__ua.hasBeenActive=true;});await page.evaluate(()=>{window.__v.length=0;});
  for(let i=0;i<20;i++){await page.evaluate(()=>scrollBy(0,60));await page.waitForTimeout(70);}
  await page.waitForTimeout(300);
  assert.equal((await page.evaluate(()=>window.__v)).length,0,'haptics off: no vibration');
  assert(+(await page.evaluate(()=>document.querySelector('.persistent-ball canvas').dataset.dialClicks))>=10,'the dial still clicks on screen');
  await ctx.close();
 }
 // ---- Reduced motion: the title is set at once and the ball does not turn with scroll, so nothing clicks.
 {
  const ctx=await browser.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  await ctx.addInitScript(INIT);const page=await ctx.newPage();await page.goto(base);await page.locator('.portrait').waitFor();
  await page.waitForFunction(()=>/^eric\.\w+ \| Software/.test(document.title));
  const seen=await page.evaluate(()=>window.__t.filter(s=>s.endsWith('_')));
  assert.equal(seen.length,0,'reduced motion: no caret states');
  await page.evaluate(()=>{window.__ua.hasBeenActive=true;});for(let i=0;i<10;i++){await page.evaluate(()=>scrollBy(0,100));await page.waitForTimeout(60);}
  assert.equal((await page.evaluate(()=>window.__v)).length,0,'reduced motion: no clicks');await ctx.close();
 }
 console.log('PASS tab identity: favicon is the live ball, title writes itself, scroll dial clicks and stops');
}finally{await browser.close();}
