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
   await scrollPage.waitForFunction(()=>document.querySelector('.build-agent-cursor[data-agent=eng]')?.dataset.scrolling==='false'||document.querySelector('#projects .record h3 .build-text')?.dataset.buildPhase==='done');
   const aligned=await target.evaluate(el=>{if(el.dataset.buildPhase==='done')return true;const marker=document.querySelector('.build-agent-cursor[data-agent=eng]'),typed=el.querySelector('.build-typed'),range=document.createRange();range.selectNodeContents(typed);const rs=range.getClientRects(),last=rs[rs.length-1];if(!last||marker.dataset.phase!=='typing')return true;return Math.abs(parseFloat(marker.style.left)-last.right)<2&&Math.abs(parseFloat(marker.style.top)-last.top)<2;});assert(aligned,'builder cursor at real text insertion point');
   await scrollPage.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
   await scrollPage.waitForFunction(()=>['waiting','done'].includes(document.querySelector('#projects .record h3 .build-text')?.dataset.buildPhase));
   const visibleText=()=>target.evaluate(el=>el.dataset.buildPhase==='done'?el.querySelector('.build-reserve')?.textContent:el.querySelector('.build-typed')?.textContent);const partial=await visibleText();await scrollPage.waitForTimeout(750);assert.equal(await visibleText(),partial,'offscreen typing pauses or remains completed');assert.equal(await scrollPage.locator('.build-agent-cursor[data-agent=eng]').count(),1,'same agent remains available while a task is paused');
   await target.evaluate(el=>window.scrollTo({top:scrollY+el.getBoundingClientRect().top-180,behavior:'instant'}));
   await scrollPage.waitForFunction(()=>document.querySelector('#projects .record h3 .build-text')?.dataset.buildPhase==='done');
   assert.equal(await scrollPage.locator('.build-agent-cursor[data-agent=eng]').count(),1,'finishing a chunk does not end the agent');
  }finally{await scrollPage.close();}
  await page.goto(base);await page.locator('.portrait').waitFor();
  const avatar=page.locator('.portrait'),wrap=page.locator('.portrait-wrap');
  await avatar.evaluate(img=>img.decode());const original=await avatar.boundingBox();const src=await avatar.getAttribute('src');
  assert.match(src,/portrait\.webp$/);
  // Fresh visit: no picture substitution or purposeless idle cursor.
  const flash=page.locator('.portrait-son'),son=page.locator('.portrait-selected'),identity=page.locator('.identity-name');
  await flash.evaluate(img=>img.decode());await son.evaluate(img=>img.decode());assert.equal(await flash.isVisible(),false);assert.equal(await son.isVisible(),false);assert.match(await flash.getAttribute('src'),/portrait-son\.webp$/);assert.match(await son.getAttribute('src'),/portrait-selected\.webp$/);
  assert.equal(await identity.locator('.identity-caret').count(),0);assert.equal(await identity.locator('.identity-ink').innerText(),'Eric Tung');
  await wrap.tap();
  await page.waitForFunction(()=>document.querySelector('.identity-ink')?.textContent?.includes('Che-Hao,Tung'));
  await page.waitForFunction(()=>document.querySelector('.identity-name')?.dataset.rewriting==='false');
  assert.equal(await son.isVisible(),true,'tap selects the covered portrait');assert(await wrap.locator('img:not(.portrait-hat)').evaluateAll(imgs=>imgs.every(img=>getComputedStyle(img).borderTopWidth==='0px'&&Math.abs(img.getBoundingClientRect().width/img.getBoundingClientRect().height-.75)<.015)),'all three aligned portraits use borderless native aspect');assert.equal(await flash.isVisible(),false,'the original image is reserved for automatic glimpses');assert.equal(await wrap.getAttribute('data-covered'),'true');assert.equal(await wrap.getAttribute('aria-pressed'),'true');
  await page.waitForTimeout(500);assert.equal(await son.isVisible(),true,'explicit selection outlasts the transient flash');assert.equal(await wrap.getAttribute('data-afterimage'),'false');
  const coveredBox=await son.boundingBox(),normalBox=await avatar.boundingBox();for(const key of ['x','y','width','height'])assert(Math.abs(coveredBox[key]-normalBox[key])<1,'covered portrait stays aligned '+key);for(const key of ['width','height'])assert(Math.abs(coveredBox[key]-original[key])<1,'covered portrait retains size '+key);
  assert.equal(await identity.locator('.identity-caret').count(),0);
  await wrap.tap();await page.waitForFunction(()=>document.querySelector('.identity-name')?.getAttribute('aria-label')==='Eric Tung'&&document.querySelector('.identity-name')?.dataset.rewriting==='false');
  assert.equal(await son.isVisible(),false,'second tap restores original portrait');assert.equal(await wrap.getAttribute('aria-pressed'),'false');
  await page.evaluate(()=>{window.portraitFrames=[];const el=document.querySelector('.portrait-wrap');new MutationObserver(()=>{if(el.dataset.afterimage==='true'){const a=el.querySelector('.portrait').getBoundingClientRect(),b=el.querySelector('.portrait-son').getBoundingClientRect();window.portraitFrames.push({at:performance.now(),visible:true,original:getComputedStyle(el.querySelector('.portrait-son')).visibility==='visible',selected:getComputedStyle(el.querySelector('.portrait-selected')).visibility==='visible',aligned:['x','y','width','height'].every(k=>Math.abs(a[k]-b[k])<1)});}else window.portraitFrames.push({at:performance.now(),visible:false});}).observe(el,{attributes:true,attributeFilter:['data-afterimage']});});
  await page.locator('.home .ball-slot').evaluate(el=>window.scrollTo({top:Math.max(0,scrollY+el.getBoundingClientRect().top-(document.querySelector('.site-header')?.getBoundingClientRect().bottom??0)),behavior:'instant'}));await page.getByRole('button',{name:'Rotate right',exact:true}).tap();await wrap.evaluate(el=>window.scrollTo({top:Math.max(0,scrollY+el.getBoundingClientRect().top-innerHeight*.35),behavior:'instant'}));
  await page.waitForFunction(()=>window.portraitFrames.some(f=>f.visible));
  await page.waitForFunction(()=>window.portraitFrames.some(f=>!f.visible));
  const frames=await page.evaluate(()=>window.portraitFrames),on=frames.find(f=>f.visible),off=frames.find(f=>!f.visible&&f.at>=on.at);
  assert(on.aligned,'aligned portrait frames');assert(on.original&&!on.selected,'only the original picture appears during automatic flash');assert(off.at-on.at>=15&&off.at-on.at<=150,'brief afterimage duration');
  assert.equal(await son.isVisible(),false);
  await page.evaluate(()=>{window.roleLog=[];const el=document.querySelector('.role');new MutationObserver(()=>{window.roleLog.push((el.querySelector('[aria-hidden]')??el).textContent);}).observe(el,{subtree:true,childList:true,characterData:true});});
  await wrap.tap();await page.waitForFunction(()=>document.querySelector('.ambiguous-role')?.textContent?.includes('This is not'));
  await page.waitForFunction(()=>document.querySelector('.identity-name')?.dataset.rewriting==='false');
  await page.waitForFunction(()=>document.querySelector('.role-ink')?.textContent==='an engineer');
  const roleBox=await page.locator('.role-word').boundingBox(),engineerOrigin=await page.locator('.role-letters').boundingBox();
  await page.waitForFunction(()=>{const el=document.querySelector('.role-ink');const word=el?.textContent??'';return el?.dataset.scrambling==='true'&&/^[a-z] [a-z]{5}$/.test(word)&&word[0]!=='a';});
  await page.waitForFunction(()=>document.querySelector('.role-ink')?.textContent==='a nurse'&&document.querySelector('.role-ink')?.dataset.scrambling==='false');
  const nurseBox=await page.locator('.role-word').boundingBox(),nurseOrigin=await page.locator('.role-letters').boundingBox();assert(Math.abs(roleBox.width-nurseBox.width)<1&&Math.abs(roleBox.height-nurseBox.height)<1,'role substitution preserves layout');assert(Math.abs(engineerOrigin.x-nurseOrigin.x)<1&&Math.abs(engineerOrigin.y-nurseOrigin.y)<1,'both complete phrases share the same origin');
  await page.waitForFunction(()=>{const el=document.querySelector('.role-ink');return el?.dataset.scrambling==='true'&&/^[a-z]{2} [a-z]{8}$/.test(el.textContent??'')&&el.textContent.slice(0,2)!=='an';});
  await page.waitForFunction(()=>document.querySelector('.role-ink')?.textContent==='an engineer'&&document.querySelector('.role-ink')?.dataset.scrambling==='false');
  {const log=await page.evaluate(()=>window.roleLog),word='This is not an engineer';
   assert(log.some(t=>/^Software/.test(t)&&t.length<'Software engineer / Registered nurse'.length),'subtitle is erased letter by letter, like the name');
   assert(log.some(t=>t==='_'),'subtitle passes through an empty line');
   assert(log.some(t=>word.startsWith(t.replace(/_$/,''))&&t.length>4&&t.length<word.length),'new subtitle is written letter by letter');}
  // Chinese: the covered subtitle follows the language switch instead of staying English.
  await page.getByRole('button',{name:'Switch language'}).click();
  await page.waitForFunction(()=>document.querySelector('.ambiguous-role')?.getAttribute('aria-label')==='這不是工程師。這不是護理師。'&&document.querySelector('.ambiguous-role')?.textContent?.startsWith('這不是'));
  await page.waitForFunction(()=>/^[\u4e00-\u9fff]{3}$/.test(document.querySelector('.role-ink')?.textContent??'')&&document.querySelector('.role-ink')?.dataset.scrambling==='true');
  await page.getByRole('button',{name:/Switch language|切換語言/}).click();await page.waitForFunction(()=>document.querySelector('.ambiguous-role')?.getAttribute('aria-label')==='This is not an engineer. This is not a nurse.');
  assert.equal(await son.isVisible(),true,'explicit cover remains during the role animation');
  await page.screenshot({path:'artifacts/ui/portrait-'+name+'.png'});
  await wrap.tap();await page.waitForFunction(()=>document.querySelector('.identity-name')?.getAttribute('aria-label')==='Eric Tung'&&document.querySelector('.identity-name')?.dataset.rewriting==='false');
  await page.locator('.home .ball-slot').evaluate(el=>window.scrollTo({top:Math.max(0,scrollY+el.getBoundingClientRect().top-(document.querySelector('.site-header')?.getBoundingClientRect().bottom??0)),behavior:'instant'}));await page.getByRole('button',{name:'Rotate left',exact:true}).tap();await wrap.evaluate(el=>window.scrollTo({top:Math.max(0,scrollY+el.getBoundingClientRect().top-innerHeight*.35),behavior:'instant'}));await page.waitForFunction(()=>window.portraitFrames.filter(f=>f.visible).length>=2);await page.waitForFunction(()=>document.querySelector('.portrait-wrap')?.dataset.afterimage==='false');
  await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));await page.waitForFunction(()=>document.querySelector('.portrait-wrap')?.dataset.returnReady==='true');await wrap.evaluate(el=>window.scrollTo({top:Math.max(0,scrollY+el.getBoundingClientRect().top-innerHeight*.35),behavior:'instant'}));await page.waitForFunction(()=>window.portraitFrames.filter(f=>f.visible).length>=3);await page.waitForFunction(()=>document.querySelector('.portrait-wrap')?.dataset.afterimage==='false');
  const glimpses=await page.evaluate(()=>window.portraitFrames.filter(f=>f.visible).length);await page.waitForTimeout(2200);assert.equal(await page.evaluate(()=>window.portraitFrames.filter(f=>f.visible).length),glimpses,'no periodic flash while staring');
  const footerCommit=page.locator('.footer-commit');const revision=await footerCommit.textContent();assert.match(revision??'',/^(?:[0-9a-f]{7}|dev)$/i);if(revision!=='dev'){assert.equal(await footerCommit.getAttribute('href'),'https://github.com/EricTung1007/portfolio/commit/'+revision);}
  assert.match(await page.locator('.footer-credit').textContent(),/© \d{4} Eric Tung·/);await page.locator('.build-toggle').click();assert.match(await page.locator('.build-info').textContent(),new RegExp('commit\\s+'+revision));await page.locator('.build-toggle').click();
  const prompt=page.locator('.footer-prompt'),input=page.locator('.hidden-shell input');
  await prompt.scrollIntoViewIfNeeded();const initial=await prompt.boundingBox();
  await prompt.tap();assert.equal(await input.evaluate(el=>document.activeElement===el),true);assert.equal(await page.locator('.footer-terminal .caret').count(),1);
  assert.equal(await input.evaluate(el=>getComputedStyle(el).caretColor),'rgba(0, 0, 0, 0)');
  const active=await prompt.boundingBox();assert(Math.abs(initial.height-active.height)<1,'focus does not expand terminal');
  await input.fill('ls -a');await input.press('Enter');await page.locator('.shell-response',{hasText:/\.eggs/}).waitFor({timeout:3000});
  assert.equal(await page.locator('.footer-terminal .caret').count(),1);await input.press('ArrowUp');assert.equal(await input.inputValue(),'ls -a');
  await input.fill('clear');await input.press('Enter');await page.locator('.shell-response').waitFor({state:'detached'});assert.equal(await page.locator('.shell-response').count(),0);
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
  await page.evaluate(()=>{window.__random=Math.random;Math.random=()=>.99;});await page.goto(base+'#/writing/.answer');await page.locator('.byte-lattice').waitFor();await page.evaluate(()=>{Math.random=window.__random;});assert.match(await page.locator('.byte-result').innerText(),/DEC 170/,'the byte starts one bit away from 42');await page.waitForFunction(()=>!document.documentElement.dataset.routeTransition);const bit=page.getByRole('button',{name:'Bit 0',exact:true});await bit.focus();await bit.press('1');assert.match(await page.locator('.byte-result').innerText(),/DEC 171/);await bit.press('0');assert.match(await page.locator('.byte-result').innerText(),/DEC 170/);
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
