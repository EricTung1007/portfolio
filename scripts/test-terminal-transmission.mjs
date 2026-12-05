import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base='http://127.0.0.1:4173/portfolio/';
await mkdir('artifacts/ui',{recursive:true});
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:700},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-05-11T17:00:00+00:00'));
  await page.goto(base);const footer=page.locator('.site-footer'),input=footer.locator('.hidden-shell input'),notice=footer.locator('.terminal-notice').first();
  assert.equal(await footer.locator('.terminal-notice').count(),2);
  assert.equal(await notice.locator('.terminal-sender').textContent(),'eric@local > ');
  await page.waitForFunction(()=>Number(document.querySelector('.site-footer .terminal-notice')?.dataset.progress)>0,null,{timeout:2000});/* the docked terminal is always visible, so its notice types without waiting for a scroll */
  await input.scrollIntoViewIfNeeded();assert(await input.evaluate(el=>{const row=el.closest('.shared-prompt-row'),name=row.querySelector('.shell-prompt-name'),range=document.createRange();range.selectNodeContents(name);const right=range.getBoundingClientRect().right,style=getComputedStyle(el),ctx=document.createElement('canvas').getContext('2d');ctx.font=style.font;const cell=ctx.measureText('0').width,gap=el.getBoundingClientRect().left-right;return gap>=-1&&gap<=cell+2;}),'input begins one character space after the actual prompt');await input.fill('draft');
  await page.waitForFunction(()=>{const n=document.querySelector('.site-footer .terminal-notice');return n&&+n.dataset.progress>.1&&+n.dataset.progress<.8;});
  const h=await footer.evaluate(e=>e.offsetHeight),doc=await page.evaluate(()=>document.documentElement.scrollHeight);await footer.locator('.build-toggle').evaluate(el=>{window.sharedCopyright=el;});
  const progress=Number(await notice.getAttribute('data-progress'));
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.waitForTimeout(250);
  assert(await footer.evaluate(el=>{const r=el.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0;}),'the terminal stays in view at the top of the page');
  await input.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>[...document.querySelectorAll('.site-footer .terminal-notice')].every(n=>n.dataset.phase==='sent'));
  assert.equal(await input.inputValue(),'draft');assert.equal(await footer.evaluate(e=>e.offsetHeight),h);assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight),doc);
  assert.equal(await footer.locator('.caret').count(),1);
  assert(Number(await notice.getAttribute('data-progress'))>progress);
  const font=await input.evaluate(e=>getComputedStyle(e).fontSize);assert.equal(await notice.evaluate(e=>getComputedStyle(e).fontSize),font);
  await page.screenshot({path:'artifacts/ui/terminal-notice-'+name+'.png'});
  await input.evaluate(el=>{window.sharedInput=el;window.sharedPrompt=el.closest('.shared-prompt-row');window.sharedPromptWidth=window.sharedPrompt.getBoundingClientRect().width;});
  await page.locator('.site-header nav a[href="#/chat"]').click();
  const chat=page.locator('.ai-terminal');await chat.waitFor();await chat.locator('.terminal-notice').first().waitFor({state:'attached'});
  assert.equal(await chat.locator('.terminal-notice[data-phase=sent]').count(),2,'same already delivered messages on AI route');
  await page.waitForFunction(()=>document.querySelector('.site-footer')?.dataset.session==='ai'&&!document.querySelector('.site-footer input')?.disabled);assert(await input.evaluate(el=>el===window.sharedInput),'same physical input across routes');await page.waitForFunction(()=>document.activeElement===document.querySelector('.site-footer .hidden-shell input'));assert(await input.evaluate(el=>el.closest('.shared-prompt-row')===window.sharedPrompt&&Math.abs(window.sharedPrompt.getBoundingClientRect().width-window.sharedPromptWidth)<1),'same physical terminal row; natural-width prompt text');assert.equal(await footer.locator('.shell-prompt-name').innerText(),'eric@ai >');assert(await input.evaluate(el=>{const row=el.closest('.shared-prompt-row'),name=row.querySelector('.shell-prompt-name'),range=document.createRange();range.selectNodeContents(name);const right=range.getBoundingClientRect().right,style=getComputedStyle(el),ctx=document.createElement('canvas').getContext('2d');ctx.font=style.font;const cell=ctx.measureText('0').width,gap=el.getBoundingClientRect().left-right;return gap>=-1&&gap<=cell+2;}),'input begins one character space after the actual prompt');await page.waitForFunction(()=>!document.querySelector('.shared-prompt-row')?.hasAttribute('data-transitioning'));assert(await footer.locator('.build-toggle').evaluate(el=>el===window.sharedCopyright&&el.getBoundingClientRect().bottom<=innerHeight+1),'same visible copyright in AI');await input.fill('Who is Eric?');await input.press('Enter');
  await chat.locator('.rpg-message.assistant').waitFor();assert.match(await chat.locator('.rpg-message.assistant .terminal-sender').innerText(),/eric@ai/);assert.equal(await chat.locator('.rpg-message.assistant .terminal-source').innerText(),'[record]');
  assert.equal(await chat.locator('.rpg-message.assistant p').evaluate(e=>getComputedStyle(e).fontSize),await input.evaluate(e=>getComputedStyle(e).fontSize));
  assert.equal(await footer.locator('.terminal-composer .caret').count(),1);await page.screenshot({path:'artifacts/ui/terminal-ai-'+name+'.png'});
  await page.locator('.site-header nav a[href="#/portfolio"]').click();await footer.waitFor();assert.equal(await notice.getAttribute('data-progress'),'1.0000');assert.equal(await input.inputValue(),'draft');assert(await input.evaluate(el=>el===window.sharedInput));assert.equal((await footer.locator('.rpg-message.assistant .terminal-sender').innerText()).trim(),'eric@ai >');assert.equal(await page.locator('.rpg-message.assistant').count(),1,'AI history returns to the same local terminal without duplication');
  await input.fill('pwd');await input.press('Enter');assert(await footer.locator('.terminal-history').evaluate(el=>{const a=el.querySelector('.rpg-message.assistant'),b=el.querySelector('.shell-response');return !!a&&!!b&&Boolean(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);}),'local command follows AI reply in the shared history');
  await input.fill('gravity zero');await input.press('Enter');await page.locator('.gravity-world').waitFor();
  await page.clock.setFixedTime(new Date('2026-11-21T05:00:00Z'));await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));assert.equal(await footer.locator('.terminal-notice').count(),2);assert.equal(await footer.evaluate(e=>getComputedStyle(e).position),'fixed','the dock stays fixed while gravity runs');
  await input.fill('gravity reset');await input.press('Enter');await page.locator('.gravity-world').waitFor({state:'detached',timeout:15000});
  await input.scrollIntoViewIfNeeded();const deferredNotice=footer.locator('[data-notice^=magritte]');await deferredNotice.waitFor({state:'attached'});await deferredNotice.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.site-footer [data-notice^=magritte]')?.dataset.phase==='sent');
  assert.equal(await footer.locator('.terminal-notice').count(),3);
  assert.equal(errors.length,0,errors.join('\n'));await page.close();
  console.log('PASS '+name+': shared terminal messages, visibility pause, stable geometry, draft, AI provenance, gravity deferral');
 }finally{await browser.close();}
}
