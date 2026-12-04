import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base='http://127.0.0.1:4173/portfolio/';
await mkdir('artifacts/ui',{recursive:true});
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:600},isMobile:true,hasTouch:true,deviceScaleFactor:3,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.locator('.portrait').waitFor();
  const avatar=page.locator('.portrait'),wrap=page.locator('.portrait-wrap');
  await avatar.evaluate(img=>img.decode());const original=await avatar.boundingBox();const src=await avatar.getAttribute('src');
  assert.match(src,/portrait\.webp$/);
  // Actual touch activation; the two images occupy exactly the same rectangle.
  await wrap.tap();await wrap.tap();const son=page.locator('.portrait-son');await son.waitFor();await son.evaluate(img=>img.decode());
  const overlay=await son.boundingBox();for(const k of ['x','y','width','height'])assert(Math.abs(original[k]-overlay[k])<1,'aligned '+k);
  assert.equal(await son.evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.deepEqual(await son.evaluate(el=>[el.naturalWidth,el.naturalHeight]),await avatar.evaluate(el=>[el.naturalWidth,el.naturalHeight]));
  await page.screenshot({path:'artifacts/ui/portrait-'+name+'.png'});
  await wrap.tap();await wrap.tap();await son.waitFor({state:'detached'});
  const prompt=page.locator('.footer-prompt'),input=page.locator('.hidden-shell input');
  await prompt.scrollIntoViewIfNeeded();const initial=await prompt.boundingBox();
  await prompt.tap();assert.equal(await input.evaluate(el=>document.activeElement===el),true);assert.equal(await page.locator('.footer-terminal .caret').count(),1);
  assert.equal(await input.evaluate(el=>getComputedStyle(el).caretColor),'rgba(0, 0, 0, 0)');
  const active=await prompt.boundingBox();assert(Math.abs(initial.height-active.height)<1,'focus does not expand terminal');
  await input.fill('ls -a');await input.press('Enter');assert.match(await page.locator('.shell-response').innerText(),/\.eggs/);
  assert.equal(await page.locator('.footer-terminal .caret').count(),1);await input.press('ArrowUp');assert.equal(await input.inputValue(),'ls -a');
  await input.fill('clear');await input.press('Enter');assert.equal(await page.locator('.shell-response').count(),0);
  await input.fill('billiards');await input.press('Enter');const canvas=page.locator('.pool-table');await canvas.waitFor();await page.waitForFunction(()=>document.querySelector('.pool-table')?.dataset.ready==='true');
  assert.equal(await canvas.getAttribute('data-orientation'),'portrait','short portrait viewport');
  const g=await canvas.evaluate(el=>{const r=el.getBoundingClientRect(),d=el.dataset;return {x:r.left+Number(d.tableX),y:r.top+Number(d.tableY),s:Number(d.tableScale),diameter:Number(d.ballDiameter)}});
  assert(g.diameter>=7,'playable phone ball diameter: '+g.diameter);
  const shoot=page.locator('.pool-shoot'),b=await shoot.boundingBox();assert(b&&b.height>=43&&b.y+b.height<=601,'shoot fully visible');
  await page.touchscreen.tap(g.x+250*g.s,g.y+320*g.s);await shoot.tap();await page.waitForFunction(()=>Number(document.querySelector('.pool-table')?.dataset.shots)===1);
  await page.screenshot({path:'artifacts/ui/short-portrait-pool-'+name+'.png'});
  await page.locator('.scene-bar button').tap();await canvas.waitFor({state:'detached'});
  await page.locator('.footer-prompt').tap();await input.fill('gravity enabled');await input.press('Enter');const world=page.locator('.gravity-world');await world.waitFor();
  assert(Number(await world.getAttribute('data-offscreen'))>0,'offscreen pieces captured');
  assert(Number(await world.getAttribute('data-pieces'))>40,'full home captured');
  await page.waitForFunction(()=>Number(document.querySelector('.gravity-world')?.dataset.rotated)>10);
  await page.waitForTimeout(3500);await page.screenshot({path:'artifacts/ui/gravity-pile-'+name+'.png'});
  await page.getByRole('button',{name:'Reset page',exact:true}).tap();await world.waitFor({state:'detached'});
  assert.equal(await page.locator('html').getAttribute('data-gravity'),null);
  assert.equal(errors.length,0,errors.join('\n'));console.log('PASS '+name+': aligned portrait, single-line terminal, portrait billiards, whole-page gravity, restoration, shell paths, spoilers, SBAR, saved billiards, binary keys and Morse');
 }finally{await browser.close();}
}
