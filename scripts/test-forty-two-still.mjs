// 42 on a phone: the closed ball turns to lay its seam across the screen, but the face the visitor reads must not turn. The "42" is upright, so the window
// frame around it stays upright too. Compare the window area just before and just after that turn: the pixels must be the same.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:740},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
 await page.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
 await page.goto('http://127.0.0.1:4173/portfolio/');await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'forty-two'})));
 const canvas=page.locator('.forty-two-canvas');await canvas.waitFor();
 const grab=async t=>{
  await page.waitForFunction(t=>+document.querySelector('.forty-two-canvas').dataset.storyTime>=t,t,{timeout:20000});
  return page.evaluate(()=>{
   const c=document.querySelector('.forty-two-canvas'),[x,y,R]=c.dataset.ball.split(',').map(Number),k=c.width/c.getBoundingClientRect().width;
   const d=c.getContext('2d').getImageData(Math.round((x-R*.55)*k),Math.round((y-R*.45)*k),Math.round(R*1.1*k),Math.round(R*.9*k));
   return {green:Array.from(d.data).filter((_,i)=>i%4===1),seam:c.dataset.seamNormal.split(',').map(Number)};
  });
 };
 const before=await grab(2.3),after=await grab(3.4);
 assert(Math.abs(before.seam[0])>.9,'before the turn the seam runs up and down the screen ('+before.seam+')');
 assert(Math.abs(after.seam[1])>.9,'after the turn the seam lies across the screen ('+after.seam+')');
 assert.equal(before.green.length,after.green.length);
 let ink=0,changed=0;
 for(let i=0;i<before.green.length;i++){const a=before.green[i],b=after.green[i];if(a<200||b<200){ink++;if(Math.abs(a-b)>40)changed++;}}
 assert(ink>200,'the window area has ink to compare ('+ink+')');
 assert(changed/ink<.01,'the window frame does not turn with the shell: '+changed+' of '+ink+' marks moved');
 console.log('PASS 42 phone: the window frame stays upright while the shell turns ('+(changed/ink*100).toFixed(1)+'% moved)');
}finally{await browser.close();}
