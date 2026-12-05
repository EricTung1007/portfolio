import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base='http://127.0.0.1:4173/portfolio/';
await mkdir('artifacts/ui',{recursive:true});
for(const [name,engine,viewport,touch] of [['desktop',chromium,{width:1440,height:1000},false],['phone',webkit,{width:390,height:700},true]]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.locator('.portrait').waitFor();
  const footer=page.locator('.site-footer'),input=footer.locator('.hidden-shell input'),world=page.locator('.gravity-world');
  const run=async cmd=>{await input.fill(cmd);await input.press('Enter');};
  await run('pwd');const font=await input.evaluate(el=>{const c=getComputedStyle(el);return [c.fontFamily,c.fontSize,c.lineHeight,c.fontWeight];});for(const selector of ['.shell-command','.shell-response pre','.footer-prompt','.shell-measure','.shell-underline']){const actual=await footer.locator(selector).first().evaluate(el=>{const c=getComputedStyle(el);return [c.fontFamily,c.fontSize,c.lineHeight,c.fontWeight];});assert.deepEqual(actual,font,'same terminal type metrics: '+selector);}
  await run('help');await input.scrollIntoViewIfNeeded();await input.evaluate(el=>{window.originalShell=el;window.originalFooter=el.closest('footer');});
  const before=await footer.boundingBox(),documentHeight=await page.evaluate(()=>document.documentElement.scrollHeight);
  await run('gravity zero');await world.waitFor();
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.site-footer')).position==='fixed');
  assert(await footer.isVisible());assert(await input.isVisible());assert.equal(await footer.evaluate(el=>getComputedStyle(el).boxShadow),'none','gravity does not create an opaque full-width footer slab');assert.equal(await footer.evaluate(el=>getComputedStyle(el).clipPath),'none');await page.waitForFunction(()=>document.documentElement.dataset.gravityDock==='compact');const compact=await footer.boundingBox();assert(compact.height<before.height&&compact.height<85,'history folds into a compact command row');assert.equal(await footer.locator('.gravity-transcript').evaluate(el=>el.getBoundingClientRect().height),0);assert.equal(await footer.locator('.gravity-transcript').evaluate(el=>getComputedStyle(el).display),'none');assert.equal(await world.getAttribute('data-floor'),await world.getAttribute('data-world-height'),'hidden history does not subtract a physical region');assert.equal(await world.getAttribute('data-world-height'),String(documentHeight));
  assert(await input.evaluate(el=>el===window.originalShell&&el.closest('footer')===window.originalFooter),'live original terminal and footer');
  assert.equal(await world.locator('[data-source=footer-prompt],[data-source=shell-response],[data-source=shell-history-entry]').count(),0,'footer is never captured as a falling object');
  const scroll=await page.evaluate(()=>scrollY);
  await page.waitForFunction(()=>{const o=document.querySelector('.gravity-orbit');return o?.dataset.phase==='settled'&&o.dataset.painted==='true';});
  const orbitFits=()=>page.evaluate(()=>{const o=document.querySelector('.gravity-orbit'),c=o.querySelector('canvas'),v=visualViewport,d=o.dataset,r=Number(d.radius),x=Number(d.x),y=Number(d.y),box=c.getBoundingClientRect(),footer=document.querySelector('.site-footer').getBoundingClientRect(),bar=document.querySelector('.gravity-bar').getBoundingClientRect();return {fit:Math.abs(box.width-o.clientWidth)<1&&Math.abs(box.height-o.clientHeight)<1&&x-r>=-1&&x+r<=innerWidth+1&&y-r>=bar.bottom-1&&y+r<=footer.top+1,ring:Number(c.dataset.ringTyped),q:c.dataset.q};});
  assert((await orbitFits()).fit,'orbit canvas and sphere share the live viewport and clear the command dock');
  if(touch){for(const height of [480,740,700]){await page.setViewportSize({width:390,height});await page.waitForFunction(()=>document.querySelector('.gravity-orbit')?.dataset.phase==='settled');await page.waitForTimeout(500);assert((await orbitFits()).fit,'phone keyboard-height change keeps the orbital ball in the available viewport');assert(await input.evaluate(el=>el===window.originalShell));}}
  await page.waitForFunction(y=>Math.abs(scrollY-y)<1,scroll);await run('pwd');assert.match(await page.locator('.gravity-bar').innerText(),/\/home\/eric|~|eric/);
  await run('gravity moon');await page.waitForFunction(()=>document.querySelector('.gravity-world')?.dataset.mode==='moon');
  await page.waitForFunction(()=>Math.abs(+document.querySelector('.gravity-world').dataset.gravityY-260)<1);
  await run('gravity aus');await page.waitForFunction(()=>document.querySelector('.gravity-world')?.dataset.mode==='reverse');
  await input.fill('draft');await input.press('ArrowUp');assert.equal(await input.inputValue(),'gravity aus');await input.press('ArrowUp');assert.equal(await input.inputValue(),'gravity moon');await input.press('ArrowDown');assert.equal(await input.inputValue(),'gravity aus');await input.press('ArrowDown');assert.equal(await input.inputValue(),'draft');
  assert.equal((await footer.boundingBox()).height,compact.height,'command history cannot expand the compact dock');
  await run('gravity zero');await page.waitForFunction(()=>Math.abs(+document.querySelector('.gravity-world').dataset.gravityY)<1);
  assert.equal(await page.evaluate(()=>scrollY),scroll,'commands do not scroll underlying document');
  await world.evaluate(el=>{
   window.repairRecord={phases:new Set(),complete:false,restored:0,exact:false};
   const record=()=>{for(const c of el.querySelectorAll('.gravity-repair-cursor'))window.repairRecord.phases.add(c.dataset.phase);
    window.repairRecord.restored=Math.max(window.repairRecord.restored,Number(el.dataset.restored)||0);
    if(el.dataset.repair==='complete'){window.repairRecord.complete=true;window.repairRecord.exact=el.dataset.repairExact==='true';}};
   new MutationObserver(record).observe(el,{subtree:true,attributes:true,attributeFilter:['data-phase','data-restored','data-repair','data-repair-exact'],childList:true});
  });
  const count=Number(await world.getAttribute('data-pieces'));
  await run('gravity reset');await page.waitForFunction(()=>document.querySelector('.gravity-world')?.dataset.repair==='active');
  assert.equal(await world.locator('.gravity-repair-cursor').count(),4);
  const author=world.locator('.gravity-repair-cursor[data-agent=profile]');assert.match(await author.locator('b').textContent(),/^eric(?: [↑↓])?(?: ×\d+)?$/,'author label includes an optional off-screen direction');
  const ownership=await world.locator('[data-repair-owner=profile]').evaluateAll(nodes=>nodes.map(n=>n.dataset.source));assert(ownership.includes('identity-name')&&ownership.includes('portrait')&&ownership.includes('ball-canvas'),'author owns identity and oracle');
  assert.equal(await author.evaluate(el=>getComputedStyle(el).color),await page.locator('html').evaluate(el=>getComputedStyle(el).getPropertyValue('--ink').trim().startsWith('#')?(()=>{const c=document.createElement('span');c.style.color='var(--ink)';document.body.append(c);const v=getComputedStyle(c).color;c.remove();return v;})():getComputedStyle(el).color));
  await page.waitForFunction(()=>document.querySelector('.gravity-repair-cursor[data-phase=drag]'));
  await page.screenshot({path:'artifacts/ui/gravity-repair-'+name+'.png'});
  await run('cat .dream');
  await world.waitFor({state:'detached',timeout:12000});
  const record=await page.evaluate(()=>({...window.repairRecord,phases:[...window.repairRecord.phases]}));
  assert(record.phases.includes('seek')&&record.phases.includes('drag')&&record.phases.includes('drop'),'agents seek, drag, place');
  assert(record.complete&&record.exact&&record.restored===count,'every body restored to exact original position');
  assert.equal(await page.locator('.gravity-repair-cursor').count(),0);
  assert(await input.evaluate(el=>el===window.originalShell),'shell survives repair');
  assert.equal(await footer.evaluate(el=>getComputedStyle(el).position),'fixed','the terminal stays docked after repair');assert.equal(await footer.getAttribute('data-dock-phase'),null);assert(await footer.locator('.gravity-transcript').evaluate(el=>el.getBoundingClientRect().height>0),'history restored');
  await footer.locator('.shell-response a[href="#/writing/.dream"]').waitFor();assert.match(await footer.locator('.shell-response').innerText(),/cat \.dream/);
  assert.notEqual(await page.locator('html').evaluate(el=>el.style.overflow),'hidden');
  await page.emulateMedia({reducedMotion:'reduce'});
  await run('gravity zero');await world.waitFor();await run('gravity off');await world.waitFor({state:'detached'});assert.equal(await page.locator('.gravity-repair-cursor').count(),0);
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('PASS '+name+': live footer, shell mode changes, all repair agents, exact restoration and reduced motion');
 }finally{await browser.close();}
}
