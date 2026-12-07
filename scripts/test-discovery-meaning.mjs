// Three discoveries that must mean something, and a birthday.
//  instrument: reads the real ball wherever it is, even behind the text, and draws what it measures.
//  dream: a map of what the site returns to; walking every line writes the home-page sentence, and the sky is remembered.
//  disassemble: the die inside is the mechanism. Rolling it is a real reading; 42 and greetings are never on the die.
//  birthday: October 7 greets in the log, on the ball, in the trail and at boot.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
const FACE_TEXT='As I see it, yes'; // ORACLE_ANSWERS[5]
const browser=await chromium.launch({headless:true});
const setup=async(page,draw=null)=>{
 await page.addInitScript(d=>{
  Object.defineProperty(navigator,'webdriver',{get:()=>false});
  if(d!==null){const orig=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{if(a instanceof Uint32Array){a[0]=d;return a;}return orig(a);};}
 },draw);
};
const home=async page=>{await page.goto(base);await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForFunction(()=>!document.documentElement.dataset.boot,null,{timeout:20000});};
try{
 for(const [name,width,height,mobile] of [['desktop',1440,900,false],['phone',390,780,true]]){
  // ---- instrument: the ball sits behind the text, and `instrument` still reads it.
  {
   const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await setup(page);await home(page);
   assert.equal(await page.locator('.persistent-ball').getAttribute('data-background'),'true',name+': the ball starts behind the text');
   await page.evaluate(()=>window.dispatchEvent(new Event('portfolio-instrument')));
   await page.locator('.ball-readout').waitFor();await page.locator('.ball-probe .probe-ring').waitFor({state:'attached'});
   await page.waitForFunction(()=>(document.querySelector('.ball-readout')?.textContent??'').includes('dial'),null,{timeout:10000});
   assert.match(await page.locator('.ball-readout').textContent(),/INSTRUMENT[\s\S]*θ [\d.]+°[\s\S]*ω [\d.]+ rad\/s[\s\S]*dial [+-][\d.]+ rev/,name+': reading from the real ball');
   const box=await page.locator('.ball-readout').boundingBox();
   assert(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,name+': the readout stays on screen');
   const ring=await page.locator('.probe-ring').evaluate(c=>({r:+c.getAttribute('r'),cx:+c.getAttribute('cx'),cy:+c.getAttribute('cy')}));
   const ball=await page.locator('.persistent-ball .ball-canvas').evaluate(c=>({d:+c.dataset.ballDiameter}));
   assert(Math.abs(ring.r*2-ball.d)<2,name+': the ring is the real sphere');
   // Turning the page turns the ball: the dial moves, ω is not zero while it moves, and an arrow shows where the face goes.
   const dial0=await page.evaluate(()=>/dial ([+-][\d.]+)/.exec(document.querySelector('.ball-readout').textContent)[1]);
   let sawArrow=false,maxOmega=0;
   const sample=async()=>{const r=await page.evaluate(()=>({t:document.querySelector('.ball-readout').textContent,a:document.querySelector('.probe-arrow').getAttribute('d')}));maxOmega=Math.max(maxOmega,+/ω ([\d.]+)/.exec(r.t)[1]);if(r.a)sawArrow=true;};
   await page.evaluate(()=>{window.__s=0;const tick=()=>{if(window.__s<1200){window.scrollBy(0,40);window.__s+=40;requestAnimationFrame(tick);}};tick();});
   for(let i=0;i<14;i++){await page.waitForTimeout(50);await sample();}
   const dial1=await page.evaluate(()=>/dial ([+-][\d.]+)/.exec(document.querySelector('.ball-readout').textContent)[1]);
   assert.notEqual(dial1,dial0,name+': scrolling moves the dial');assert(maxOmega>.2,name+': ω follows the scroll ('+maxOmega+')');assert(sawArrow,name+': an arrow shows the direction of the face');
   // Esc closes. The same command again also closes.
   await page.keyboard.press('Escape');await page.locator('.ball-readout').waitFor({state:'detached'});assert.equal(await page.locator('.ball-probe').count(),0);
   await page.evaluate(()=>window.dispatchEvent(new Event('portfolio-instrument')));await page.locator('.ball-readout').waitFor();
   await page.evaluate(()=>window.dispatchEvent(new Event('portfolio-instrument')));await page.locator('.ball-readout').waitFor({state:'detached'});
   // It is a toggle that stays: typing a d does not close the sticky instrument.
   await page.evaluate(()=>window.dispatchEvent(new Event('portfolio-instrument')));await page.locator('.ball-readout').waitFor();
   await page.keyboard.press('d');await page.waitForTimeout(150);assert.equal(await page.locator('.ball-readout').count(),1,name+': the command keeps the instrument on');
   await page.keyboard.press('Escape');
   assert.deepEqual(errors,[],name+' instrument errors');await page.close();
  }
  // ---- dream: every line walked writes the sentence, and the sky is remembered.
  {
   const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await setup(page);await page.goto(base+'#/writing/.dream');await page.locator('.dream-field').waitFor();await page.evaluate(()=>localStorage.removeItem('eric_dream_v1'));await page.reload();await page.locator('.dream-field').waitFor();
   assert.equal(await page.locator('.dream-count').textContent(),'0/8 lines');
   const star=i=>page.locator('.dream-star').nth(i);
   if(!mobile){
    await star(2).hover();
    const card=await page.locator('.dream-coordinate').innerText();
    assert(card.length>40&&/min/.test(card),name+': a star names the real article, not only a word ('+card+')');
    await star(0).hover();assert.match(await page.locator('.dream-coordinate').innerText(),/nurse/,name+': care says what it is');
   }else{
    await star(2).tap();assert.match(await page.locator('.dream-coordinate').innerText(),/tap again to open/);assert.equal(new URL(page.url()).hash,'#/writing/.dream');
   }
   // Walk all eight lines.
   const walk=[0,1,2,3,4,5,2,5,6,0];
   for(const i of walk){if(mobile)await star(i).tap();else await star(i).hover();await page.waitForTimeout(80);}
   assert.equal(await page.locator('.dream-field line.ink').count(),8,name+': every walked line stays drawn');
   assert.equal(await page.locator('.dream-field').getAttribute('data-complete'),'1');
   assert.match(await page.locator('.dream-sentence').textContent(),/Building local AI and software with a clinical perspective\./);
   assert.match(await page.locator('.dream-count').textContent(),/8\/8 lines/);
   // The sky is remembered after a reload, drawn at once, without replaying the pulse.
   await page.reload();await page.locator('.dream-field').waitFor();
   assert.equal(await page.locator('.dream-field').getAttribute('data-finished'),'restored');assert.equal(await page.locator('.dream-field line.ink.fresh').count(),0);
   assert.equal(await page.locator('.dream-field line.ink').count(),8);
   assert.equal(await page.locator('.dream-sentence').getAttribute('data-finished'),'restored');
   assert.deepEqual(errors,[],name+' dream errors');await page.close();
  }
  // ---- disassemble: the die is the mechanism.
  for(const [draw,expected] of [[5,'face'],[20,'off']]){
   const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await setup(page,draw);await home(page);
   const enter=async text=>{if(!await page.locator('.hidden-shell input').isVisible())await page.locator('.footer-prompt').click();const input=page.locator('.hidden-shell input');await input.fill(text);await input.press('Enter');};
   await enter('disassemble');await page.locator('.split-canvas').waitFor();
   const read=()=>page.locator('.split-canvas').evaluate(c=>({status:c.dataset.status,face:+c.dataset.face,reading:c.dataset.reading,spin:+c.dataset.spin,amount:+c.dataset.splitAmount}));
   await page.waitForFunction(()=>+document.querySelector('.split-canvas').dataset.splitAmount>.9,null,{timeout:8000});
   let s=await read();assert.equal(s.status,'idle',name+': no reading yet, no face is claimed');assert.equal(s.face,-1);
   assert.match(await page.locator('.scene-controls .split-status').textContent(),/no reading yet/);
   await page.getByText('[roll]').click();
   await page.waitForFunction(()=>document.querySelector('.split-canvas').dataset.status==='rolling');
   await page.waitForTimeout(250);s=await read();assert(s.spin>1.1,name+': the die tumbles ('+s.spin+')');
   await page.waitForFunction(()=>['landed','off'].includes(document.querySelector('.split-canvas').dataset.status),null,{timeout:12000});
   s=await read();
   if(expected==='face'){
    assert.equal(s.status,'landed');assert.equal(s.face,5,name+': the die lands on the drawn face');assert.equal(s.reading,'5');
    assert.match(await page.locator('.scene-controls .split-status').textContent(),/reading · 06\/20 · As I see it, yes/);
    assert.match(await page.locator('.scene-note').textContent(),/1\/20 rolled/);
    // The shell and the die share one reading.
    await page.keyboard.press('Escape');await page.locator('.split-canvas').waitFor({state:'detached'});
    await enter('fortune');await page.waitForFunction(t=>(document.querySelector('.shell-response')?.innerText??'').includes(t),FACE_TEXT,{timeout:6000}).catch(async()=>{assert.fail(name+': the shell reads the same answer, got: '+await page.locator('.shell-response').innerText());});
    // Opened again, the die shows the answer the visitor last got and keeps the rolled face lit.
    await enter('disassemble');await page.locator('.split-canvas').waitFor();
    await page.waitForFunction(()=>document.querySelector('.split-canvas').dataset.status==='landed');
    assert.match(await page.locator('.scene-controls .split-status').textContent(),/last reading · 06\/20/);assert.match(await page.locator('.scene-note').textContent(),/1\/20 rolled/);
    // Stepping to another face is inspection, not a reading.
    await page.locator('.scene-controls button').last().click();
    assert.match(await page.locator('.scene-controls .split-status').textContent(),/^face 07\/20/);assert.equal((await read()).reading,'5');
   }else{
    assert.equal(s.status,'off');assert.equal(s.face,-1,name+': 42 lands on no face');assert.equal(s.reading,'20');
    assert.match(await page.locator('.scene-controls .split-status').textContent(),/reading · 42 · not on the die/);
    await page.waitForTimeout(1200);
    const link=page.locator('.scene-controls .split-status a');await link.waitFor();
    // Finding 42 here is the same discovery as turning the ball to 42.
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('eric_eggs_v1')||'[]').includes('01')),true,name+': 42 on the die screen is the answer discovery');
    await link.click();await page.waitForFunction(()=>location.hash==='#/writing/.answer');await page.locator('.hidden-answer').waitFor();
   }
   assert.deepEqual(errors,[],name+' disassemble errors');await page.close();
  }
  // ---- the die turns the same way as the ball: dragging down moves the surface down, right moves it right.
  {
   const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
   await setup(page,null);await home(page);
   await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'disassemble'})));await page.locator('.split-canvas').waitFor();
   await page.waitForFunction(()=>+document.querySelector('.split-canvas').dataset.splitAmount>.9,null,{timeout:8000});
   const verts=()=>page.locator('.split-canvas').evaluate(c=>c.dataset.verts.split(';').map(v=>v.split(',').map(Number)));
   const move=async(act)=>{let a=await verts();const i=a.reduce((n,v,k)=>v[2]>a[n][2]?k:n,0);await act();await page.waitForTimeout(120);const b=await verts();return [b[i][0]-a[i][0],b[i][1]-a[i][1]];};
   const box=await page.locator('.split-canvas').boundingBox(),cx=box.x+box.width/2,cy=box.y+box.height/2;
   const drag=(dx,dy)=>async()=>{await page.mouse.move(cx,cy);await page.mouse.down();for(let i=1;i<=6;i++){await page.mouse.move(cx+dx*i/6,cy+dy*i/6);await page.waitForTimeout(16);}await page.waitForTimeout(160);await page.mouse.up();};
   if(!mobile){
    let d=await move(drag(0,16));assert(d[1]>0,name+': dragging down moves the nearest surface down ('+d+')');
    d=await move(drag(0,-16));assert(d[1]<0,name+': dragging up moves it up ('+d+')');
    d=await move(drag(16,0));assert(d[0]>0,name+': dragging right moves it right ('+d+')');
    d=await move(drag(-16,0));assert(d[0]<0,name+': dragging left moves it left ('+d+')');
    await page.locator('.split-canvas').focus();
    d=await move(()=>page.keyboard.press('ArrowDown'));assert(d[1]>0,name+': ArrowDown moves it down like the ball ('+d+')');
    d=await move(()=>page.keyboard.press('ArrowUp'));assert(d[1]<0,name+': ArrowUp moves it up');
    d=await move(()=>page.keyboard.press('ArrowRight'));assert(d[0]>0,name+': ArrowRight moves it right');
   }
   // Scrolling turns the die the way scrolling turns the ball. Measure the real ball's surface motion first.
   await page.keyboard.press('Escape');await page.locator('.split-canvas').waitFor({state:'detached'});
   const q=()=>page.locator('.persistent-ball .ball-canvas').evaluate(c=>c.dataset.q.split(',').map(Number));
   const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
   const faceMotion=(q0,q1)=>{const d=mul(q1,[-q0[0],-q0[1],-q0[2],q0[3]]),sg=d[3]<0?-1:1,sn=Math.hypot(d[0],d[1],d[2]),an=2*Math.acos(Math.min(1,Math.abs(d[3])));return [sg*d[1]/sn*an,-sg*d[0]/sn*an];};
   await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(500);const q0=await q();await page.evaluate(()=>scrollTo(0,160));await page.waitForTimeout(500);
   const ballMove=faceMotion(q0,await q());
   assert(Math.hypot(...ballMove)>.1,name+': the ball turns with the page');
   await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'disassemble'})));await page.locator('.split-canvas').waitFor();
   await page.waitForFunction(()=>+document.querySelector('.split-canvas').dataset.splitAmount>.9,null,{timeout:8000});
   await page.mouse.move(cx,cy);
   const dieMove=await move(async()=>{for(let i=0;i<4;i++){await page.mouse.wheel(0,40);await page.waitForTimeout(16);}});
   assert(Math.sign(dieMove[0])===Math.sign(ballMove[0])&&Math.sign(dieMove[1])===Math.sign(ballMove[1])&&Math.abs(dieMove[0])+Math.abs(dieMove[1])>1,name+': scrolling turns the die the way it turns the ball (ball '+ballMove.map(v=>v.toFixed(2))+', die '+dieMove.map(v=>v.toFixed(1))+')');
   await page.close();
  }
  // ---- reduced motion: the roll lands at once.
  {
   const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
   await setup(page,3);await home(page);
   await page.evaluate(()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'disassemble'})));await page.locator('.split-canvas').waitFor();
   await page.getByText('[roll]').click();await page.waitForFunction(()=>document.querySelector('.split-canvas').dataset.status==='landed',null,{timeout:4000});
   assert.equal((await page.locator('.split-canvas').evaluate(c=>c.dataset.face)),'3');await page.close();
  }
 }
 // ---- birthday: the real date, not a preview.
 {
  const page=await browser.newPage({viewport:{width:1440,height:900},timezoneId:'Asia/Taipei',reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-10-07T10:00:00+08:00'));
  await setup(page,null);await page.goto(base);await page.locator('.portrait').waitFor();
  await page.waitForFunction(()=>/my birthday/.test(document.querySelector('.site-footer')?.textContent??''),null,{timeout:15000});
  assert.match(await page.locator('.site-footer .terminal-notice').first().textContent(),/Today is my birthday/);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('eric_eggs_v1')||'[]').includes('32')),true,'a real birthday visit finds the discovery');
  await page.close();
  const other=await browser.newPage({viewport:{width:1440,height:900},timezoneId:'Asia/Taipei'});
  await other.clock.setFixedTime(new Date('2026-10-08T10:00:00+08:00'));await setup(other,null);await other.goto(base);await other.locator('.portrait').waitFor();await other.waitForTimeout(2500);
  assert.doesNotMatch(await other.locator('.site-footer').textContent(),/my birthday/,'only on the day');await other.close();
  assert.deepEqual(errors,[]);
 }
 console.log('PASS discovery meaning: instrument reads the real ball anywhere, dream is a remembered map, disassemble rolls a real reading, October 7 greets');
}finally{await browser.close();}
