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
  const scrollPage=await browser.newPage({viewport:{width:1000,height:580},reducedMotion:'no-preference'});
  try{
   await scrollPage.goto(base);await scrollPage.locator('.portrait').waitFor();
   const target=scrollPage.locator('#projects .record h3 .build-text').first();
   await target.evaluate(el=>window.scrollTo({top:scrollY+el.getBoundingClientRect().top-180,behavior:'instant'}));
   await scrollPage.waitForFunction(()=>{const e=document.querySelector('#projects .record h3 .build-text');return e?.dataset.buildPhase==='typing'&&!!e.querySelector('.build-typed')?.textContent;});
   const aligned=await target.evaluate(el=>{const marker=el.querySelector('.build-cursor'),typed=el.querySelector('.build-typed'),range=document.createRange();range.selectNodeContents(typed);const rs=range.getClientRects(),last=rs[rs.length-1],r=el.getBoundingClientRect();return Math.abs(parseFloat(marker.style.left)-(last.right-r.left))<2&&Math.abs(parseFloat(marker.style.top)-(last.top-r.top))<2;});assert(aligned,'builder cursor at real text insertion point');
   await scrollPage.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
   await scrollPage.waitForFunction(()=>document.querySelector('#projects .record h3 .build-text')?.dataset.buildPhase==='waiting');
   const partial=await target.locator('.build-typed').textContent();assert(partial&&partial.length>0);await scrollPage.waitForTimeout(750);assert.equal(await target.locator('.build-typed').textContent(),partial,'offscreen typing pauses');assert.equal(await target.locator('.build-cursor').count(),0);
   await target.evaluate(el=>window.scrollTo({top:scrollY+el.getBoundingClientRect().top-180,behavior:'instant'}));
   await scrollPage.waitForFunction(()=>document.querySelector('#projects .record h3 .build-text')?.dataset.buildPhase==='done');
   assert.equal(await target.locator('.build-cursor').count(),0,'completed builder cursor disappears');
  }finally{await scrollPage.close();}
  await page.goto(base);await page.locator('.portrait').waitFor();
  const avatar=page.locator('.portrait'),wrap=page.locator('.portrait-wrap');
  await avatar.evaluate(img=>img.decode());const original=await avatar.boundingBox();const src=await avatar.getAttribute('src');
  assert.match(src,/portrait\.webp$/);
  // Fresh visit: no picture substitution or purposeless idle cursor.
  const son=page.locator('.portrait-son'),identity=page.locator('.identity-name');
  await son.evaluate(img=>img.decode());assert.equal(await son.isVisible(),false);
  assert.equal(await identity.locator('.identity-caret').count(),0);
  await wrap.tap();await wrap.tap();
  await page.waitForFunction(()=>document.querySelector('.identity-ink')?.textContent?.includes('董哲豪'));
  await page.waitForFunction(()=>document.querySelector('.identity-name')?.dataset.rewriting==='false');
  assert.equal(await son.isVisible(),false,'double tap rewrites name, not picture');
  assert.equal(await identity.locator('.identity-caret').count(),0);
  await wrap.tap();await wrap.tap();await page.waitForFunction(()=>document.querySelector('.identity-name')?.getAttribute('aria-label')==='Eric Tung'&&document.querySelector('.identity-name')?.dataset.rewriting==='false');
  await page.evaluate(()=>{window.portraitFrames=[];const el=document.querySelector('.portrait-wrap');new MutationObserver(()=>{if(el.dataset.afterimage==='true'){const a=el.querySelector('.portrait').getBoundingClientRect(),b=el.querySelector('.portrait-son').getBoundingClientRect();window.portraitFrames.push({at:performance.now(),visible:true,aligned:['x','y','width','height'].every(k=>Math.abs(a[k]-b[k])<1)});}else window.portraitFrames.push({at:performance.now(),visible:false});}).observe(el,{attributes:true,attributeFilter:['data-afterimage']});});
  await page.getByRole('button',{name:'Rotate right',exact:true}).tap();await wrap.evaluate(el=>window.scrollTo({top:Math.max(0,scrollY+el.getBoundingClientRect().top-innerHeight*.35),behavior:'instant'}));
  await page.waitForFunction(()=>window.portraitFrames.some(f=>f.visible));
  await page.waitForFunction(()=>window.portraitFrames.some(f=>!f.visible));
  const frames=await page.evaluate(()=>window.portraitFrames),on=frames.find(f=>f.visible),off=frames.find(f=>!f.visible&&f.at>=on.at);
  assert(on.aligned,'aligned portrait frames');assert(off.at-on.at>=100&&off.at-on.at<=400,'brief afterimage duration');
  assert.equal(await son.isVisible(),false);
  await wrap.tap();await wrap.tap();await page.waitForFunction(()=>document.querySelector('.ambiguous-role')?.textContent?.includes('Ceci n’est pas'));
  await page.waitForFunction(()=>document.querySelector('.identity-name')?.dataset.rewriting==='false');
  await page.waitForFunction(()=>document.querySelector('.role-ink')?.textContent==='un infirmier');
  await page.screenshot({path:'artifacts/ui/portrait-'+name+'.png'});
  await wrap.tap();await wrap.tap();await page.waitForFunction(()=>document.querySelector('.identity-name')?.getAttribute('aria-label')==='Eric Tung'&&document.querySelector('.identity-name')?.dataset.rewriting==='false');
  await page.getByRole('button',{name:'Rotate left',exact:true}).tap();await wrap.evaluate(el=>window.scrollTo({top:Math.max(0,scrollY+el.getBoundingClientRect().top-innerHeight*.35),behavior:'instant'}));await page.waitForFunction(()=>window.portraitFrames.filter(f=>f.visible).length>=2);await page.waitForFunction(()=>document.querySelector('.portrait-wrap')?.dataset.afterimage==='false');
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(900);await wrap.evaluate(el=>window.scrollTo({top:Math.max(0,scrollY+el.getBoundingClientRect().top-innerHeight*.35),behavior:'instant'}));await page.waitForFunction(()=>window.portraitFrames.filter(f=>f.visible).length>=3);await page.waitForFunction(()=>document.querySelector('.portrait-wrap')?.dataset.afterimage==='false');
  const glimpses=await page.evaluate(()=>window.portraitFrames.filter(f=>f.visible).length);await page.waitForTimeout(2200);assert.equal(await page.evaluate(()=>window.portraitFrames.filter(f=>f.visible).length),glimpses,'no periodic flash while staring');
  const prompt=page.locator('.footer-prompt'),input=page.locator('.hidden-shell input');
  await prompt.scrollIntoViewIfNeeded();const initial=await prompt.boundingBox();
  await prompt.tap();assert.equal(await input.evaluate(el=>document.activeElement===el),true);assert.equal(await page.locator('.footer-terminal .caret').count(),1);
  assert.equal(await input.evaluate(el=>getComputedStyle(el).caretColor),'rgba(0, 0, 0, 0)');
  const active=await prompt.boundingBox();assert(Math.abs(initial.height-active.height)<1,'focus does not expand terminal');
  await input.fill('ls -a');await input.press('Enter');assert.match(await page.locator('.shell-response').innerText(),/\.eggs/);
  assert.equal(await page.locator('.footer-terminal .caret').count(),1);await input.press('ArrowUp');assert.equal(await input.inputValue(),'ls -a');
  await input.fill('clear');await input.press('Enter');assert.equal(await page.locator('.shell-response').count(),0);
  const run=async cmd=>{await input.fill(cmd);await input.press('Enter');};
  await run('cd projects');assert.match(await page.locator('.shell-prompt-name').innerText(),/~\/projects/);
  await run('ls');const project=(await page.locator('.shell-response pre').last().innerText()).split('\n')[0];assert.match(project,/\.json$/);
  await run('cat '+project);assert.match(await page.locator('.shell-response pre').last().innerText(),/"title"/);
  await run('cd ../.eggs');await run('cat 20');assert.match(await page.locator('.shell-response').innerText(),/SPOILER WARNING/);
  await run('cat 20 --spoiler');assert.match(await page.locator('.shell-response').innerText(),/billiards/);
  await run('cat 20');assert.match(await page.locator('.shell-response').innerText(),/SPOILER WARNING/);
  await run('cd ~');await run('sbar');await page.getByRole('dialog',{name:'SBAR handover'}).waitFor();await page.keyboard.press('Escape');await page.locator('.hl-dialog').waitFor({state:'detached'});
  await run('clear');
  await input.fill('billiards');await input.press('Enter');const canvas=page.locator('.pool-table');await canvas.waitFor();await page.waitForFunction(()=>document.querySelector('.pool-table')?.dataset.ready==='true');
  assert.equal(await canvas.getAttribute('data-orientation'),'portrait','short portrait viewport');
  const g=await canvas.evaluate(el=>{const r=el.getBoundingClientRect(),d=el.dataset;return {x:r.left+Number(d.tableX),y:r.top+Number(d.tableY),s:Number(d.tableScale),diameter:Number(d.ballDiameter)}});
  assert(g.diameter>=7,'playable phone ball diameter: '+g.diameter);
  const shoot=page.locator('.pool-shoot'),b=await shoot.boundingBox();assert(b&&b.height>=43&&b.y+b.height<=601,'shoot fully visible');
  await page.touchscreen.tap(g.x+250*g.s,g.y+320*g.s);await shoot.tap();await page.waitForFunction(()=>Number(document.querySelector('.pool-table')?.dataset.shots)===1);
  await page.screenshot({path:'artifacts/ui/short-portrait-pool-'+name+'.png'});
  await page.locator('.scene-bar button').tap();await canvas.waitFor({state:'detached'});
  await page.reload();await page.locator('.portrait').waitFor();await run('billiards');await canvas.waitFor();await page.waitForFunction(()=>document.querySelector('.pool-table')?.dataset.ready==='true');assert(Number(await canvas.getAttribute('data-shots'))>=1,'saved match survives reload');await page.locator('.scene-bar button').tap();await canvas.waitFor({state:'detached'});
  await page.locator('.footer-prompt').tap();await input.fill('gravity enabled');await input.press('Enter');const world=page.locator('.gravity-world');await world.waitFor();
  assert(Number(await world.getAttribute('data-offscreen'))>0,'offscreen pieces captured');
  assert(Number(await world.getAttribute('data-pieces'))>40,'full home captured');assert(await page.locator('.gravity-text-line').count()>10,'physical text lines are captured');
  await page.waitForFunction(()=>Number(document.querySelector('.gravity-world')?.dataset.rotated)>10);
  await page.waitForTimeout(3500);await page.screenshot({path:'artifacts/ui/gravity-pile-'+name+'.png'});
  await page.getByRole('button',{name:'Reset page',exact:true}).tap();await world.waitFor({state:'detached'});
  assert.equal(await page.locator('html').getAttribute('data-gravity'),null);
  await page.goto(base+'#/writing/.answer');await page.locator('.byte-lattice').waitFor();const bit=page.getByRole('button',{name:'Bit 0',exact:true});await bit.focus();await bit.press('1');assert.match(await page.locator('.byte-result').innerText(),/DEC 043/);await bit.press('0');assert.match(await page.locator('.byte-result').innerText(),/DEC 042/);
  await page.goto(base+'#/portfolio');await page.locator('.portrait').waitFor();
  await page.emulateMedia({reducedMotion:'reduce'});await run('morse');await page.locator('.morse-readout').waitFor();assert.match(await page.locator('.morse-readout').innerText(),/HELLO/);await page.getByRole('button',{name:'Stop signal'}).tap();await page.locator('.morse-readout').waitFor({state:'detached'});
  // A separate fresh visitor: entering the game alone must not arm the portrait.
  const poolVisitor=await browser.newPage({viewport:{width:390,height:700},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  try{
   await poolVisitor.goto(base);await poolVisitor.locator('.portrait').waitFor();
   const command=poolVisitor.locator('.hidden-shell input'),table=poolVisitor.locator('.pool-table');
   await command.fill('billiards');await command.press('Enter');await table.waitFor();
   await poolVisitor.waitForFunction(()=>document.querySelector('.pool-table')?.dataset.ready==='true');
   assert.equal(await poolVisitor.evaluate(()=>sessionStorage.getItem('eric_portrait_encounter_v1')),null);
   await poolVisitor.locator('.pool-shoot').tap();await poolVisitor.waitForFunction(()=>Number(document.querySelector('.pool-table')?.dataset.shots)===1);
   assert.equal(await poolVisitor.evaluate(()=>sessionStorage.getItem('eric_portrait_encounter_v1')),'armed');
   await poolVisitor.locator('.scene-bar button').tap();await table.waitFor({state:'detached'});
   await poolVisitor.locator('.portrait-wrap').evaluate(el=>window.scrollTo({top:Math.max(0,scrollY+el.getBoundingClientRect().top-innerHeight*.35),behavior:'instant'}));
   await poolVisitor.waitForFunction(()=>sessionStorage.getItem('eric_portrait_encounter_v1')==='seen');
   await poolVisitor.waitForFunction(()=>document.querySelector('.portrait-wrap')?.dataset.afterimage==='false');
   assert.equal(await poolVisitor.locator('.identity-name').getAttribute('aria-label'),'Eric Tung');
  }finally{await poolVisitor.close();}
  assert.equal(errors.length,0,errors.join('\n'));console.log('PASS '+name+': aligned portrait, single-line terminal, portrait billiards, whole-page gravity, restoration, shell paths, spoilers, SBAR, saved billiards, binary keys and Morse');
 }finally{await browser.close();}
}
