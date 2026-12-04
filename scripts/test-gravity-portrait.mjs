import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
for(const [name,engine,viewport,touch] of [['desktop',chromium,{width:1440,height:1000},false],['phone',webkit,{width:390,height:700},true]]){
 const browser=await engine.launch({headless:true});
 try{
  for(const offscreen of [false,true]){
   const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
   await page.goto(base);const avatar=page.locator('.portrait');await avatar.waitFor();await avatar.evaluate(img=>img.decode());await page.evaluate(()=>document.fonts.ready);
   const measure=img=>{const r=img.getBoundingClientRect(),cs=getComputedStyle(img);return {rectW:r.width,rectH:r.height,w:img.offsetWidth,h:img.offsetHeight,contentW:img.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),contentH:img.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom),fit:cs.objectFit,position:cs.objectPosition,background:cs.backgroundColor,border:[cs.borderTopWidth,cs.borderRightWidth,cs.borderBottomWidth,cs.borderLeftWidth],src:img.currentSrc||img.src,y:r.top,bottom:r.bottom};};
   const original=await avatar.evaluate(measure);
   if(offscreen){await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));assert(await avatar.evaluate(img=>img.getBoundingClientRect().bottom<0),'portrait must be outside viewport');}
   await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-gravity',{detail:'zero'})));
   const world=page.locator('.gravity-world');await world.waitFor();
   const piece=world.locator('[data-source=portrait]');assert.equal(await piece.count(),1,'one physical portrait');
   assert.equal(await piece.getAttribute('data-offscreen'),String(offscreen));
   assert(Math.abs(Number(await piece.getAttribute('data-original-width'))-original.rectW)<.1,'preserve fractional CSS-pixel width');
   assert(Math.abs(Number(await piece.getAttribute('data-original-height'))-original.rectH)<.1,'preserve fractional CSS-pixel height');
   const image=piece.locator('img');await image.evaluate(img=>img.decode());
   const check=async()=>{
    const actual=await image.evaluate(measure);
    for(const k of ['w','h','contentW','contentH','fit','position','background','border','src'])assert.deepEqual(actual[k],original[k],name+' '+(offscreen?'offscreen':'visible')+' portrait '+k);
    assert.equal(await piece.evaluate(el=>getComputedStyle(el).borderTopWidth),'0px','no duplicated border');
    assert.equal(await piece.evaluate(el=>el.offsetWidth),original.w);
    assert.equal(await piece.evaluate(el=>el.offsetHeight),original.h);
   };
   await check();
   for(const mode of ['moon','earth','reverse','zero']){await page.getByRole('combobox',{name:'Gravity mode'}).selectOption(mode);await page.waitForTimeout(120);await check();}
   await page.getByRole('button',{name:'Reset page',exact:true}).click();await world.waitFor({state:'detached'});
   assert.equal(await avatar.evaluate(img=>img.offsetWidth),original.w);
   await avatar.scrollIntoViewIfNeeded();const wrap=page.locator('.portrait-wrap');if(touch){await wrap.focus();await wrap.press('Enter');}else await wrap.click();const covered=page.locator('.portrait-selected');assert.equal(await wrap.getAttribute('data-covered'),'true');await covered.waitFor();const alternate=await covered.evaluate(measure);
   await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-gravity',{detail:'zero'})));await world.waitFor();const coveredPiece=world.locator('[data-source=portrait-selected]');assert.equal(await coveredPiece.count(),1);assert.equal(await world.locator('[data-source=portrait]').count(),0,'one selected portrait in physics world');assert.equal(await coveredPiece.locator('img').evaluate(img=>img.currentSrc||img.src),alternate.src);
   await page.getByRole('button',{name:'Reset page',exact:true}).click();await world.waitFor({state:'detached'});assert.equal(await wrap.getAttribute('data-covered'),'true');assert(await covered.isVisible());await wrap.focus();await wrap.press('Enter');assert.equal(await wrap.getAttribute('data-covered'),'false');
   await page.close();
  }
  console.log('PASS '+name+': visible and offscreen portrait preserve frame, content size, source, fit and borders across gravity modes');
 }finally{await browser.close();}
}
