// The ball is one object: its size must not change from page to page, with or without the browser's own
// scrollbar, in a narrow window (a third of a screen) or a short one, and not during the page turn either.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.BASE||'http://127.0.0.1:4173/portfolio/';
// Classic (space-taking) scrollbars, as on Windows and Linux desktops, so a page that scrolls is narrower than one that does not.
const browser=await chromium.launch({headless:true,ignoreDefaultArgs:['--hide-scrollbars']});
try{
 const pages=[['home','#/portfolio'],['chat','#/chat'],['weekly','#/weekly'],['article','#/writing/ouroboros-envopt-stationary-environments-2026-11-23'],['home again','#/portfolio']];
 for(const [w,h] of [[640,1000],[640,700],[480,700],[455,900],[700,760],[1280,800],[1024,600]]){
  const context=await browser.newContext({viewport:{width:w,height:h}});
  await context.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}));
  const page=await context.newPage();await page.goto(base);
  await page.waitForFunction(()=>!document.documentElement.dataset.boot&&document.querySelector('.persistent-ball canvas')?.dataset.ballDiameter>0,null,{timeout:30000});await page.waitForTimeout(800);
  await page.evaluate(()=>{window.__size=[];const c=document.querySelector('.persistent-ball canvas');const loop=()=>{const r=c.getBoundingClientRect();window.__size.push([Number(c.dataset.ballDiameter),Math.round(r.width*10)/10,document.documentElement.dataset.routeTransition||'']);requestAnimationFrame(loop);};requestAnimationFrame(loop);});
  const settled=[];
  for(const [name,hash] of pages){
   await page.evaluate(x=>{location.hash=x;},hash);await page.waitForTimeout(500);
   await page.waitForFunction(()=>!document.documentElement.dataset.routeTransition,null,{timeout:30000});await page.waitForTimeout(900);
   const scrolls=await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight);
   settled.push({name,scrolls,d:await page.evaluate(()=>Number(document.querySelector('.persistent-ball canvas').dataset.ballDiameter))});
  }
  const sizes=await page.evaluate(()=>window.__size);
  const first=settled[0].d,tag=w+'x'+h+': ';
  for(const s of settled)assert(Math.abs(s.d-first)<=.5,tag+'ball keeps its size on '+s.name+(s.scrolls?' (page scrolls)':' (no scrollbar)')+': '+s.d+' against '+first+' on home. '+JSON.stringify(settled));
  // Not during the turns either (the scrollbar can come and go while the text is erased and typed).
  assert(sizes.every(([d])=>Math.abs(d-first)<=.5),tag+'ball size holds in every frame of every page turn: '+[...new Set(sizes.map(x=>x[0]))].join(', '));
  await context.close();
 }
 console.log('PASS ball keeps one size across pages, scrollbars, narrow and short windows and page turns');
}finally{await browser.close();}
