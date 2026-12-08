import {chromium} from 'playwright';
import assert from 'node:assert/strict';
// The Santa hat is on the head in the portrait, not on the ball. It scales with the portrait at every size and stays on through every face.
const base='http://127.0.0.1:4173/portfolio/';
const browser=await chromium.launch({headless:true});
try{
 const sizes=[[1440,1000],[820,1180],[844,390],[390,844],[320,700],[2560,1000]];
 for(const [width,height] of sizes){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  await page.clock.setFixedTime(new Date('2026-12-15T12:00:00Z'));
  await page.goto(base+'?season=christmas');await page.locator('.portrait').waitFor();
  const hat=page.locator('.portrait-wrap .portrait-hat');await hat.waitFor();
  assert.equal(await page.locator('.persistent-ball .ball-accessory').count(),0,'the hat is not on the ball ('+width+'x'+height+')');
  const read=()=>page.evaluate(()=>{const w=document.querySelector('.portrait-wrap').getBoundingClientRect(),h=document.querySelector('.portrait-hat').getBoundingClientRect();return {w,h:{x:h.x,y:h.y,width:h.width,height:h.height,right:h.right,bottom:h.bottom},wrap:{x:w.x,y:w.y,width:w.width,height:w.height}};});
  const check=async(label)=>{const {h,wrap}=await read();
   const mid=(h.x+h.width*.39-wrap.x)/wrap.width;
   assert(mid>.4&&mid<.6,label+': brim centre is over the middle of the head ('+mid.toFixed(2)+')');
   const rel=(h.bottom-wrap.y)/wrap.height;assert(rel>.1&&rel<.26,label+': brim sits on the top of the hair ('+rel.toFixed(2)+')');
   assert(h.y<wrap.y,label+': the hat rises above the frame');
   assert(Math.abs(h.width/wrap.width-.57)<.02,label+': hat scales with the portrait ('+(h.width/wrap.width).toFixed(2)+')');
   assert(h.right<=wrap.x+wrap.width+1,label+': the pompom stays inside the frame width');};
  await check(width+'x'+height+' drawing');
  await page.locator('.portrait-wrap').click();await page.waitForFunction(()=>document.querySelector('.portrait-wrap').dataset.covered==='true');
  await check(width+'x'+height+' ball face');
  assert.equal(await hat.count(),1,'one hat, kept through the face change');
  await page.close();
 }
 // The actual month wins over URL and terminal previews, independent of the runner's date.
 const page=await browser.newPage({viewport:{width:1280,height:800},timezoneId:'Asia/Taipei'});
 await page.clock.setFixedTime(new Date('2026-11-30T15:59:59Z'));
 await page.goto(base+'?season=christmas');await page.locator('.portrait').waitFor();
 const hat=page.locator('.portrait-hat');
 assert.equal(await hat.count(),0,'November cannot wear the hat even in a Christmas preview');
 await page.clock.setFixedTime(new Date('2026-11-30T16:00:00Z'));
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await hat.waitFor();
 await page.goto(base+'?season=pi');await hat.waitFor();
 await page.evaluate(()=>window.scrollTo(0,0));
 const command=page.locator('.hidden-shell input');if(!await command.isVisible())await page.locator('.footer-prompt').click();
 await command.fill('season christmas');await command.press('Enter');await hat.waitFor();
 await command.fill('season pi');await command.press('Enter');await hat.waitFor();
 await page.clock.setFixedTime(new Date('2026-12-31T16:00:00Z'));
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
 await hat.waitFor({state:'detached'});
 await page.close();
 console.log('portrait hat ok');
}finally{await browser.close();}
