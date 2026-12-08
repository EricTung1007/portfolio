import assert from 'node:assert/strict';
import {newDial,turnDial,weightOf,newStops,stepStops,DETENT,DETENTS_PER_REV,MIN_GAP_MS,PULSES,hapticsStatus} from '/tmp/haptics.mjs';
import {createTitleWriter,editPlan,eraseDelay,typeDelay,CARET} from '/tmp/tab-title.mjs';
import {renderBall,faceFor,parseColor,faviconWanted,SIZE} from '/tmp/dynamic-favicon.mjs';
import {back,identity,roll,steadyProgress,moveToward,alignAtSpeed} from '/tmp/ball-geometry.mjs';
import {shellCommand} from '/tmp/easter-eggs.mjs';

// ---- Dial: 30 slots a revolution, a mark every 5th, a zero every 30th.
assert.equal(weightOf(0),2);assert.equal(weightOf(30),2);assert.equal(weightOf(60),2);assert.equal(weightOf(5),1);assert.equal(weightOf(25),1);assert.equal(weightOf(1),0);assert.equal(weightOf(29),0);assert.equal(weightOf(-5),1);assert.equal(weightOf(-30),2);
{
 // Slow turn, one frame per 100 ms: exactly one slot per slot's travel, never a gap error.
 const d=newDial();let clicks=0,marks=0,zeros=0,t=0;
 for(let i=0;i<DETENTS_PER_REV*10;i++){const w=turnDial(d,DETENT/10,t+=100);if(w!==null){clicks++;if(w===1)marks++;if(w===2)zeros++;}}
 assert.equal(d.idx,30,'a full revolution passes 30 slots');
 assert.equal(clicks,30);assert.equal(zeros,1,'one zero per revolution');assert.equal(marks,5,'marks at 5, 10, 15, 20, 25');
}
{
 // Reversing travels back through the same slots and the same marks, symmetrical.
 const d=newDial();let t=0;const up=[],down=[];
 for(let i=0;i<100;i++){if(turnDial(d,DETENT/4,t+=100)!==null)up.push(d.idx);}
 for(let i=0;i<100;i++){if(turnDial(d,-DETENT/4,t+=100)!==null)down.push(d.idx);}
 assert.equal(d.idx,0,'the wheel returns to its start');assert.equal(down.length,up.length);
 // The marks sit on the same slots both ways: the slots that click on the way down are the slots passed on the way up, shifted by one.
 assert.deepEqual(down,[...up].reverse().map(i=>i-1),'same slots both ways');
}
{
 // Hysteresis: a finger trembling on a slot edge does not chatter.
 const d=newDial();let t=0,clicks=0;
 turnDial(d,DETENT*.55,t+=100);// inside slot 0's far edge zone
 for(let i=0;i<40;i++){if(turnDial(d,i%2?-DETENT*.08:DETENT*.08,t+=100)!==null)clicks++;}
 assert.equal(clicks,0,'tremble inside the hysteresis band makes no click');
}
{
 // Fast turning: the gap rule thins the clicks, but the slot index and the marks do not drift.
 const d=newDial();let t=0,clicks=0;
 for(let i=0;i<40;i++){if(turnDial(d,DETENT*3,t+=16)!==null)clicks++;}
 assert.equal(d.idx,120);
 assert(clicks<40&&clicks>10,'fast spin becomes a rattle, not silence: '+clicks);
 // Two clicks are never closer than the gap, except a zero.
 const e=newDial();let last=-1e9,min=1e9;for(let i=0;i<200;i++){const now=i*8,w=turnDial(e,DETENT*1.2,now);if(w!==null&&w!==2){min=Math.min(min,now-last);last=now;}else if(w===2)last=now;}
 assert(min>=MIN_GAP_MS,'closest two clicks '+min+' ms');
 // A zero survives the gap rule: it is held back only when it follows within 12 ms.
 const z=newDial();z.at=100;z.idx=29;z.pos=29*DETENT;assert.equal(turnDial(z,DETENT*.9,120),2,'a zero 20 ms after a click still plays');
 const y=newDial();y.at=100;y.idx=29;y.pos=29*DETENT;assert.equal(turnDial(y,DETENT*.9,105),null,'but not 5 ms after one');
}
assert.equal(turnDial(newDial(),NaN,0),null);
{const d=newDial();turnDial(d,1e9,0);assert(Number.isFinite(d.pos)&&d.idx<=41,'a huge jump is clamped');}
// Pulses: weight is length; the zero and the stop are patterns; all start and end with a pulse.
assert(PULSES[0]<PULSES[1]);assert(Array.isArray(PULSES[2])&&Array.isArray(PULSES.stop));
for(const k of [2,'stop']){assert.equal(PULSES[k].length%2,1,'pattern ends on a pulse');}
assert.notDeepEqual(PULSES[2],PULSES.stop);

// ---- End stop: once per arrival, only after a real run, never from a restore jump.
{
 const s=newStops();let fired=0;const max=3000;
 assert.equal(stepStops(s,0,max),false);// first sample
 for(let y=100;y<=max;y+=100)if(stepStops(s,y,max))fired++;
 assert.equal(fired,1,'one stop at the bottom');
 assert.equal(stepStops(s,max,max),false,'resting on the stop does not fire again');
 for(let y=max-100;y>=0;y-=100)if(stepStops(s,Math.max(0,y),max))fired++;
 assert.equal(fired,2,'one stop at the top');
 // A short wiggle at the top does not fire.
 assert.equal(stepStops(s,80,max),false);assert.equal(stepStops(s,0,max),false);
 // A restore jump starts a new run: arriving at the bottom through a null sample is silent.
 s.y=null;assert.equal(stepStops(s,max,max),false);
 // A page that does not scroll has no stops.
 const f=newStops();stepStops(f,0,0);assert.equal(stepStops(f,0,0),false);
}

// ---- Tab title writer.
assert.deepEqual(editPlan('Writing | eric.elf','Local AI | eric.elf'),{keep:0,erase:18,type:19});
assert.deepEqual(editPlan('eric.elf | Software','eric.elf | 軟體'),{keep:11,erase:8,type:2});
assert.deepEqual(editPlan('same','same'),{keep:4,erase:0,type:0});
assert(eraseDelay(20)*20<=240&&typeDelay(30)*30<=900);assert(typeDelay(1)<=30&&eraseDelay(1)<=16);
function harness(){
 const queue=[];let now=0,id=0;const shows=[];
 const timers={set:(fn,ms)=>{const t={fn,at:now+ms,id:++id};queue.push(t);return t;},clear:t=>{const i=queue.indexOf(t);if(i>=0)queue.splice(i,1);}};
 const w=createTitleWriter(s=>shows.push(s),timers);
 const run=(limit=1e5)=>{let n=0;while(queue.length&&n++<limit){queue.sort((a,b)=>a.at-b.at);const t=queue.shift();now=t.at;t.fn();}return now;};
 const runFor=ms=>{const end=now+ms;while(queue.length){queue.sort((a,b)=>a.at-b.at);if(queue[0].at>end)break;const t=queue.shift();now=t.at;t.fn();}now=end;};
 return {w,shows,run,runFor,queue,time:()=>now};
}
{
 const h=harness();h.w.set('Eric Tung / Work');h.shows.length=0;
 h.w.write('eric.elf | Engineer');
 const total=h.run();
 assert.equal(h.shows.at(-1),'eric.elf | Engineer','ends on the plain title, no caret');
 assert(h.shows.slice(0,-1).every(s=>s.endsWith(CARET)),'the caret shows while the pen moves');
 assert(h.shows.some(s=>s==='Eric Tung / Work'+CARET||s.startsWith('Eric Tung / Wor')),'old text is backspaced');
 assert(h.shows.includes('eric.elf | Eng'+CARET),'new text is typed one character at a time');
 assert(total<1600,'a title is written in under 1.6 s, got '+total);
 // Every shown state is the old text shortened, or the new text lengthened. Never a mixture.
 for(const s of h.shows.slice(0,-1)){const b=s.slice(0,-1);assert('Eric Tung / Work'.startsWith(b)||'eric.elf | Engineer'.startsWith(b),'clean intermediate: '+b);}
}
{
 // Interrupting continues from what is on the tab, not from the first title.
 const h=harness();h.w.set('Writing | eric.elf');h.shows.length=0;
 h.w.write('Local AI | eric.elf');h.runFor(120);
 const mid=h.w.shown();assert(mid.length<'Writing | eric.elf'.length,'mid-erase');
 h.w.write('Writing | eric.elf');// back to the original
 h.run();
 assert.equal(h.shows.at(-1),'Writing | eric.elf');
 for(const s of h.shows.slice(0,-1)){const b=s.slice(0,-1);assert('Writing | eric.elf'.startsWith(b)||'Local AI | eric.elf'.startsWith(b),'no stray text after interrupt: '+b);}
 // The same title again does nothing.
 const g=harness();g.w.set('A');g.shows.length=0;g.w.write('A');assert.deepEqual(g.shows,['A']);assert.equal(g.queue.length,0);
 // settle() finishes at once; instant write skips the pen; set() takes text the pen did not write.
 const s=harness();s.w.set('old');s.w.write('new title');s.runFor(50);s.w.settle();assert.equal(s.shows.at(-1),'new title');assert.equal(s.queue.length,0);assert.equal(s.w.busy(),false);
 const i=harness();i.w.set('old');i.w.write('instant',true);assert.equal(i.shows.at(-1),'instant');assert.equal(i.queue.length,0);
 const m=harness();m.w.write('first');m.runFor(10);m.w.set('ceci n’est pas un portfolio');assert.equal(m.shows.at(-1),'ceci n’est pas un portfolio');assert.equal(m.queue.length,0);
 // Returning from the hidden line: the writer backs out of that text and types the real title.
 m.shows.length=0;m.w.write('eric.elf | Engineer');m.run();assert(m.shows.some(x=>x.startsWith('ceci')),'starts from the hidden text');assert.equal(m.shows.at(-1),'eric.elf | Engineer');
}

// ---- Favicon: pure render of the real ball.
const light={paper:[248,247,243],ink:[23,25,23],accent:[52,92,66]},dark={paper:[32,34,31],ink:[241,240,232],accent:[179,212,174]};
assert.deepEqual(parseColor('#20221f'),[32,34,31]);assert.deepEqual(parseColor('rgb(1, 2, 3)'),[1,2,3]);assert.equal(parseColor('nope'),null);
const px=(a,x,y)=>{const k=(y*SIZE+x)*4;return [a[k],a[k+1],a[k+2],a[k+3]];};
const front=renderBall(identity,light,{lightShift:0});
assert.equal(front.length,SIZE*SIZE*4);
assert.equal(px(front,0,0)[3],0,'corners are transparent');assert.equal(px(front,SIZE-1,SIZE-1)[3],0);assert.equal(px(front,SIZE>>1,SIZE>>1)[3],255,'centre is solid');
const lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
// Front: a pale disc round the centre with a dark eight; the body round it is darker than the disc.
const discTone=lum(px(front,(SIZE>>1)-5,(SIZE>>1)+3)),bodyTone=lum(px(front,(SIZE>>1)+11,(SIZE>>1)));
assert(discTone>bodyTone+40,'the white face is lighter than the body: '+discTone+' vs '+bodyTone);
let ink=0;for(let y=8;y<24;y++)for(let x=11;x<21;x++)if(lum(px(front,x,y))<90)ink++;assert(ink>=8,'the eight is drawn in ink on the face: '+ink+' dark pixels');
// The icon turns with the ball: a quarter turn moves the face; a half turn shows the window, whose triangle is accent-coloured.
const turned=renderBall(roll(identity,.9,0),light,{lightShift:0});assert.notDeepEqual([...turned],[...front]);
const rear=renderBall(back,light,{lightShift:0});
let accent=0;for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const c=px(rear,x,y);if(c[3]===255&&Math.abs(c[0]-52)<14&&Math.abs(c[1]-92)<14&&Math.abs(c[2]-66)<14)accent++;}
assert(accent>25,'the window triangle shows on the back: '+accent);
// Dark palette differs; the ring and the load arc follow progress.
assert.notDeepEqual([...renderBall(identity,dark,{lightShift:1})],[...front]);
const ringAt=(img,angle)=>{const r=SIZE/2*.94-.8,x=Math.round(SIZE/2+Math.sin(angle)*r-.5),y=Math.round(SIZE/2-Math.cos(angle)*r-.5);return lum(px(img,x,y));};
const half=renderBall(identity,light,{lightShift:0,progress:.5});
assert(ringAt(half,Math.PI/2)<ringAt(half,Math.PI*1.5)-30,'finished side of the ring is bright (accent), the rest dim');
assert.deepEqual([...renderBall(identity,light,{lightShift:0,progress:null})],[...front]);
assert.deepEqual([...renderBall(identity,light,{lightShift:0})],[...renderBall(identity,light,{lightShift:0})],'rendering is deterministic');
// Pose the icon shows.
assert.deepEqual(faceFor(back),back);assert.deepEqual(faceFor([.1,.2,.3,.9]),[.1,.2,.3,.9]);assert.deepEqual(faceFor(null),identity);

// Where the live icon runs: Chromium and Firefox on a fine pointer; not Safari, not touch-only devices.
const CHROME='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36',SAFARI='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',FIREFOX='Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0',IOSCHROME='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1';
assert.equal(faviconWanted(CHROME,'Google Inc.',false),true);assert.equal(faviconWanted(FIREFOX,'',false),true);
assert.equal(faviconWanted(SAFARI,'Apple Computer, Inc.',false),false,'Safari keeps the static icon');
assert.equal(faviconWanted(CHROME,'Google Inc.',true),false,'touch-only keeps the static icon');assert.equal(faviconWanted(IOSCHROME,'Apple Computer, Inc.',true),false);

// ---- Shell command.
{
 const on=shellCommand('haptics','en').text;assert.match(on,/^haptics on\n/);
 assert.match(shellCommand('haptics off','en').text,/^haptics off\n/);assert.match(shellCommand('haptics','en').text,/^haptics off\n/,'the setting stays');
 assert.match(shellCommand('haptics','zh').text,/^haptics 關\n/);
 assert.match(shellCommand('haptics on','en').text,/^haptics on\n/);assert.match(shellCommand('haptics','en').text,/^haptics on\n/);
 assert.match(shellCommand('man haptics','en').text,/^haptics\(1\)/);
 assert.match(hapticsStatus(false).text,/cannot vibrate/,'node has no vibrate');
}
console.log('PASS haptic dial, end stops, title writer, favicon renderer, haptics command');

// Scripted motion: symmetric endpoints, constant middle speed, bounded angular alignment.
assert.equal(steadyProgress(0),0);assert.equal(steadyProgress(1),1);
for(let i=0;i<=100;i++){const p=i/100;assert(Math.abs(steadyProgress(p)+steadyProgress(1-p)-1)<1e-12);}
for(let i=0;i<100;i++)assert((steadyProgress((i+1)/100)-steadyProgress(i/100))*100<=1.14,'no mid-animation speed spike');
const middle=steadyProgress(.31)-steadyProgress(.30);
assert(Math.abs(steadyProgress(.71)-steadyProgress(.70)-middle)<1e-12);
assert.equal(moveToward(.9,1,.2),1);assert.equal(moveToward(.1,0,.2),0);
const angularDistance=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.reduce((sum,x,i)=>sum+x*b[i],0))));
for(const hz of [30,60,120]){
 let q=identity,travel=0;
 for(let i=0;i<hz*2;i++){const n=alignAtSpeed(q,back,1/hz);const d=angularDistance(q,n);assert(d<=3.6/hz+1e-6,'bounded angular velocity');travel+=d;q=n;}
 assert(angularDistance(q,back)<.002);assert(Math.abs(travel-Math.PI)<.002);
}
console.log('PASS near-constant motion profile and frame-rate-independent angular speed cap');
