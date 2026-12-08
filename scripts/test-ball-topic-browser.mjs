// The ball opens on a topic. Reading an Ouroboros article opens the ball on the serpent, a Minerva's Den article opens it on the
// Thinker, a novel (not published yet, previewed with ?topic=novel) on a quill. The shell is frozen while open, the sculpture takes the
// scroll, a page turn closes the ball, a new topic closes then opens it again, and the terminal and its commands stay usable throughout.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173/portfolio/';
const OURO='#/writing/ouroboros-auto-experimentation',MINERVA='#/writing/minervas-den-architecture',PLAIN='#/writing/rag-without-the-buzzwords';
const quat=s=>s.split(',').map(Number);
const angle=(a,b)=>{const p=quat(a),q=quat(b);return 2*Math.acos(Math.min(1,Math.abs(p.reduce((s,v,i)=>s+v*q[i],0))));};
for(const [name,width,height] of [['desktop',1440,900],['phone',390,740]]){
 const browser=await chromium.launch({headless:true});
 try{
  const phone=width<500;
  const page=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
  await page.addInitScript(()=>{window.__rec=[];const tick=()=>{requestAnimationFrame(tick);const c=document.querySelector('.persistent-ball canvas');if(c&&c.dataset.topicOpen!==undefined)window.__rec.push([+c.dataset.topicOpen,c.dataset.topic,c.dataset.q,+c.dataset.topicTurn,document.documentElement.dataset.routeTransition||'',document.documentElement.dataset.secretScene||document.documentElement.dataset.gravity||'']);};tick();});
  await page.goto(base);await page.locator('.portrait').waitFor();await page.evaluate(()=>document.fonts.ready);
  const read=()=>page.evaluate(()=>{const c=document.querySelector('.persistent-ball canvas');return {topic:c.dataset.topic,open:+c.dataset.topicOpen,rest:+c.dataset.topicRest,turn:+c.dataset.topicTurn,q:c.dataset.q,radius:+c.dataset.topicRadius,split:c.dataset.topicSplit,latch:+c.dataset.topicLatch,diameter:+c.dataset.ballDiameter};});
  const go=async hash=>{await page.evaluate(h=>{location.hash=h;},hash);};
  const settle=async(topic,open)=>page.waitForFunction(([t,o])=>{const c=document.querySelector('.persistent-ball canvas');return c&&c.dataset.topic===t&&(o===1?+c.dataset.topicOpen>=+c.dataset.topicRest-.002&&+c.dataset.topicRest>.2:+c.dataset.topicOpen===0);},[topic,open],{timeout:12000});
  // Record every frame's openness, topic and shell pose from now on.

  const tag=name+': ';
  const input=page.locator('.site-footer .shell-input-line input');
  const run=async cmd=>{await input.click();await page.keyboard.press('Control+a');await page.keyboard.type(cmd);await page.keyboard.press('Enter');};

  // 1. An article with no topic keeps the ball whole.
  await go(PLAIN);await page.waitForTimeout(1500);
  let s=await read();assert.equal(s.open,0,tag+'a plain article leaves the ball shut');assert.equal(s.topic,'');
  const plainDiameter=s.diameter;

  // 2. The Ouroboros article opens the ball on the serpent. It opens smoothly, shrinks only as much as the screen needs and splits left/right or top/bottom.
  await go(OURO);await settle('ouroboros',1);
  s=await read();assert.equal(s.topic,'ouroboros');assert(s.open>=s.rest-.002&&s.rest===1,tag+'an article opens the ball fully, like the disassembly ('+s.rest+')');
  assert(s.radius<=plainDiameter/2+.5,tag+'the open ball is never larger than the closed one');
  assert.equal(s.split,phone?'vertical':'horizontal',tag+'the opening follows viewport orientation');
  const facing=(await page.locator('.persistent-ball canvas').getAttribute('data-bowl-facing')).split(',').map(Number);assert(facing.length===2&&Math.abs(facing[0]-facing[1])<.01&&facing.every(v=>Math.abs(v-(phone?.43:1))<(phone?.02:.01)),tag+'both concave openings face the visitor ('+facing+')');
  const opening=await page.evaluate(()=>window.__rec.filter(r=>r[1]==='ouroboros').map(r=>r[0]));
  for(let i=1;i<opening.length;i++)assert(opening[i]>=opening[i-1]-1e-9,tag+'the ball only opens, it never flickers back (frame '+i+')');
  const top=Math.max(...opening);assert(opening.some(v=>v>0&&v<top*.5)&&opening.some(v=>v>=top*.5&&v<top-.001),tag+'the opening is animated through the middle');
  assert(await page.evaluate(()=>+getComputedStyle(document.querySelector('.persistent-ball')).opacity)>.43,tag+'the open ball is lit above the backdrop level');

  // The cover is a short window, not the whole screen: the title (and the first words of the text) start in the first screen, so the page never shows only art.
  {const m=await page.evaluate(()=>({h1:document.querySelector('h1').getBoundingClientRect().top,slot:document.querySelector('.ball-slot').getBoundingClientRect().height,vh:innerHeight,runway:getComputedStyle(document.querySelector('.stage-runway')).display}));
   assert(m.h1<m.vh-80,tag+'the title is on the first screen ('+Math.round(m.h1)+' of '+m.vh+')');assert(m.slot<=m.vh*.45,tag+'the cover window leaves room for the text ('+Math.round(m.slot)+' of '+m.vh+')');assert.equal(m.runway,'none',tag+'no pinned runway hides the text');
   const room=await page.locator('.persistent-ball').getAttribute('data-cover-room');assert(Math.abs(Number(room)-m.slot)<2,tag+'the art is fitted to the window ('+room+' / '+m.slot+')');
   const r=await read();assert(r.radius*(phone?3.32/2:1)<=m.slot/2+2||r.split==='horizontal',tag+'the open pair fits inside the window');}
  // The way back stays reachable while the ball is open: on wide screens the link sits above the cover window, never under the ball.
  if(!phone)assert(await page.evaluate(()=>{const l=document.querySelector('.prompt').getBoundingClientRect();const el=document.elementFromPoint(l.left+8,l.top+l.height/2);return !!el&&!!el.closest('.prompt');}),tag+'the back link is not covered by the open ball');

  // 3. While open the shell is frozen and the sculpture takes the scroll, at the ball's own rate.
  const before=await read();
  await page.mouse.wheel(0,300);await page.waitForTimeout(800);
  const after=await read();
  assert(after.open>=after.rest-.002,tag+'scrolling does not close the ball');
  assert(angle(before.q,after.q)<.05,tag+'the open shell stays where it was ('+angle(before.q,after.q).toFixed(3)+' rad)');
  const turned=(after.turn-before.turn+2*Math.PI)%(2*Math.PI);
  assert(Math.abs(turned-300/1800*2*Math.PI)<.25,tag+'300 px of scroll (the cover stays pinned for that) turns the sculpture a sixth of a turn like the ball ('+turned.toFixed(2)+')');
  await page.mouse.wheel(0,-300);await page.waitForTimeout(800);
  const back=await read();assert(Math.abs(((back.turn-before.turn+Math.PI*3)%(Math.PI*2))-Math.PI)<.25,tag+'scrolling back turns it back');

  // 3a. A drag on the open ball does nothing (the cursor stays a plain arrow): only scrolling turns the sculpture.
  {const box=await page.locator('.persistent-ball canvas').boundingBox(),before2=await read();
   assert.notEqual(await page.locator('.persistent-ball canvas').evaluate(c=>getComputedStyle(c).cursor),'grab',tag+'an open ball does not offer a grab cursor');
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+160,box.y+box.height/2+40,{steps:8});await page.mouse.up();await page.waitForTimeout(700);
   const after2=await read();assert(Math.abs(after2.turn-before2.turn)<.01,tag+'dragging does not turn the sculpture ('+before2.turn+' -> '+after2.turn+')');assert(angle(before2.q,after2.q)<.02,tag+'dragging does not turn the open shell');}

  // 3a2. A topic typed in the terminal while a cover is open swaps the art in place: the ball shuts and opens again, the page keeps its words and its address.
  {const heading=await page.locator('h1').first().textContent();await page.evaluate(()=>{window.__rec.length=0;});
   await run('topic minerva');await settle('minerva',1);
   assert.equal(await page.evaluate(()=>location.hash),OURO,tag+'the article stays');assert.equal(await page.locator('h1').first().textContent(),heading,tag+'the page words stay');
   assert.equal(await page.locator('.topic-stage[data-cover]').getAttribute('data-topic'),'minerva',tag+'the cover follows the ball');
   const swap=await page.evaluate(()=>window.__rec.map(r=>[r[0],r[1]]));
   assert(swap.some(r=>r[0]<.02),tag+'the ball shut between the two arts');assert(swap.some(r=>r[1]==='ouroboros'&&r[0]>0)&&swap.some(r=>r[1]==='minerva'&&r[0]>.5),tag+'it closed on one art and opened on the other');
   await run('topic ouroboros');await settle('ouroboros',1);}

  // 3b. The cover window stays over the ball for a runway of scrolling, then leaves; with it gone the ball shuts so the text never reads over an open shell.
  await page.evaluate(()=>window.scrollTo(0,document.querySelector('.stage-track').getBoundingClientRect().height+200));
  await page.waitForFunction(()=>+document.querySelector('.persistent-ball canvas').dataset.topicOpen===0,null,{timeout:6000}).catch(()=>{throw new Error(tag+'the ball did not shut after the cover scrolled away');});
  assert.equal((await read()).topic,'ouroboros',tag+'the shut ball still belongs to the page');
  await page.evaluate(()=>window.scrollTo(0,0));await settle('ouroboros',1);
  assert.equal((await read()).rest,1,tag+'back at the cover the ball opens again');

  // 4. The terminal answers while the ball is open, and the preview command works (and again after a reload: a new session).
  await run('whoami');await page.waitForFunction(()=>/Eric Tung/.test(document.querySelector('.site-footer .gravity-transcript')?.textContent||''),null,{timeout:5000});
  {const r=await read();assert(r.open>=r.rest-.002,tag+'a text command leaves the open ball alone');}
  await run('topic');await page.waitForFunction(()=>/open now: ouroboros/.test(document.querySelector('.site-footer .gravity-transcript')?.textContent||''),null,{timeout:5000});
  await run('topic minerva');await page.waitForFunction(()=>/showing minerva/.test(document.querySelector('.site-footer .gravity-transcript')?.textContent||''),null,{timeout:5000});
  // the ball shuts, then opens on a different object: the topic name never changes while anything is open
  await settle('minerva',1);
  const swap=await page.evaluate(()=>window.__rec.filter(r=>r[1]==='ouroboros'||r[1]==='minerva'));
  const flip=swap.findIndex((r,i)=>i&&r[1]!==swap[i-1][1]);assert(flip>0,tag+'the contents changed');
  assert.equal(swap[flip][0],0,tag+'the contents change only while the ball is shut ('+swap[flip][0]+')');
  assert(swap.slice(Math.max(0,flip-6),flip).every((r,i,a)=>i===0||r[0]<=a[i-1][0]+1e-9),tag+'the ball closed before it changed');
  // On the weekly list `topic minerva` puts the word in the search line and the stage holds the ball's window. (On an article cover it only swaps the art: step 3a2.)
  await go('#/weekly');await settle('',0);await run('topic minerva');await settle('minerva',1);
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.routeView),'weekly',tag+'the command opened the weekly list');
  assert.equal(await page.locator('.search-line input').inputValue(),'minerva',tag+'the search line holds the topic');
  assert(await page.locator('.topic-stage').count()===1,tag+'the stage is there');
  await run('topic off');await page.waitForFunction(()=>/preview ended/.test(document.querySelector('.site-footer .gravity-transcript')?.textContent||''),null,{timeout:5000});
  await settle('minerva',1);

  // 5. A page turn closes the ball and the ball still turns; a topic page opens it again; nothing else leaves it open.
  const pose0=(await read()).q;
  await go('#/portfolio');
  await page.waitForFunction(()=>{const c=document.querySelector('.persistent-ball canvas');return +c.dataset.topicOpen<.5;},null,{timeout:8000});
  const turning=await page.evaluate(()=>window.__rec.slice(-90).some(r=>r[4]));
  assert(turning,tag+'the ball closed during the page turn');
  await settle('',0);await page.waitForTimeout(1200);
  s=await read();assert.equal(s.open,0,tag+'home keeps the ball whole');assert.equal(s.latch,0,tag+'the seam glint has ended');
  assert(angle(pose0,s.q)<2*Math.PI,tag+'the pose is a valid quaternion');

  // 6. Back to a topic page: the ball opens again; a topic word typed in the weekly search opens it too.
  await go('#/weekly');await settle('minerva',1);// the search line keeps its word, so the stage returns with the page
  await page.locator('.search-line input').fill('');await settle('',0);
  await page.locator('.search-line input').fill('ouro');await page.waitForTimeout(800);assert.equal((await read()).open,0,tag+'a half-typed word does nothing');
  await page.locator('.search-line input').fill('ouroboros');await settle('ouroboros',1);
  await page.locator('.search-line input').fill('minerva');await settle('minerva',1);
  await page.locator('.search-line input').fill('');await settle('',0);

  // 7. The unpublished novel topic: a quill, previewed with ?topic=novel. A novel category is enough once there is one (unit-tested).
  await page.goto(base+'?topic=novel#/writing/'+PLAIN.slice(11));await page.locator('.persistent-ball canvas').waitFor();await page.evaluate(()=>document.fonts.ready);
  await settle('novel',1);s=await read();assert.equal(s.topic,'novel',tag+'a quill opens the ball');

  // 8. The same command works again in a new page load (a new session), and with the ball shut it says so.
  await page.goto(base+PLAIN);await page.locator('.persistent-ball canvas').waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(800);
  await run('topic');await page.waitForFunction(()=>/the ball is shut/.test(document.querySelector('.site-footer .gravity-transcript')?.textContent||''),null,{timeout:5000});
  await run('topic ouroboros');await settle('ouroboros',1);
  await run('topic none');await settle('',0);

  // 9. Scenes and gravity capture the ball as a picture, so an open ball shuts first: no scene or gravity frame ever sees an open ball.
  await run('topic off');await go(MINERVA);await settle('minerva',1);
  assert.match(await page.locator('h1').first().textContent(),/Minerva/,tag+'going from one article to another shows the new title');
  for(const [cmd,done] of [['disassemble',async()=>{await page.keyboard.press('Escape');}],['gravity enabled',async()=>{await run('gravity reset');}]]){
   await page.evaluate(()=>{window.__rec.length=0;});
   await run(cmd);
   await page.waitForFunction(()=>document.documentElement.dataset.secretScene||document.documentElement.dataset.gravity,null,{timeout:15000});
   await page.waitForTimeout(600);
   const frames=await page.evaluate(()=>window.__rec.filter(r=>r[5]));
   assert(frames.length>0,tag+cmd+' started');assert(frames.every(r=>r[0]===0),tag+cmd+': the ball was shut before it was captured ('+Math.max(...frames.map(r=>r[0]))+')');
   assert(await page.evaluate(()=>window.__rec.some(r=>!r[5]&&r[0]>0&&r[0]<1)),tag+cmd+': the ball closed in view first');
   await done();
   await page.waitForFunction(()=>!document.documentElement.dataset.secretScene&&!document.documentElement.dataset.gravity,null,{timeout:30000});
   await settle('minerva',1);
  }
  // 10. Reduced motion: no animation, the same states, the sculpture still shown.
  await page.emulateMedia({reducedMotion:'reduce'});
  await go(OURO);await settle('ouroboros',1);assert.equal((await read()).latch,0,tag+'reduced motion: no seam glint');
  await page.emulateMedia({reducedMotion:'no-preference'});

  assert.deepEqual(errors,[],tag+'no page errors');
  console.log('PASS '+name+': topics open and close the ball, the shell is frozen while open, the sculpture takes the scroll, the terminal and its command work');
 }finally{await browser.close();}
}
