import assert from 'node:assert/strict';
import {advanceOracle,ORACLE_ANSWERS,oracleLines,tapeHead,drainHead,tapePosition,DRAIN_MS,instrumentStatus,AIM_DWELL,AIM_DOT,REARM_DOT,aimStep,randomAnswerIndex,spinStep,sampleSpin,releaseSpin,SPIN_DAMPING,contactGlow,contactEase,loadRim,trackballDelta,angularStep,sampleAngular} from '/tmp/ball-behavior.mjs';
const empty={since:null,revealed:false};
let gate=advanceOracle(empty,0,.99,0,false);
assert(!advanceOracle(gate,AIM_DWELL-1,.99,0,false).revealed);
gate=advanceOracle(gate,AIM_DWELL,.99,0,false);
assert(gate.revealed);
assert(advanceOracle(gate,3100,.9,0,true).revealed);
assert(!advanceOracle(gate,3200,.4,0,false).revealed);
assert.equal(advanceOracle(empty,0,.99,.3,false).since,null);
assert.equal(advanceOracle(empty,0,Math.cos(40*Math.PI/180),0,false).since,0);
assert.equal(advanceOracle(empty,0,Math.cos(46*Math.PI/180),0,false).since,null);
assert.equal(advanceOracle(gate,1000,Math.cos(60*Math.PI/180),0,false).revealed,true);
assert.equal(advanceOracle(gate,1000,Math.cos(66*Math.PI/180),0,false).revealed,false);
assert.equal(AIM_DWELL,550);
assert(Math.abs(AIM_DOT-Math.cos(Math.PI/4))<1e-9);
assert(Math.abs(REARM_DOT-Math.cos(65*Math.PI/180))<1e-9);
assert(Math.abs((1-aimStep(.25))**2-(1-aimStep(.5)))<1e-9);
assert((1-aimStep(.5))*45<.2);
assert.equal(advanceOracle(empty,0,.99,0,true).since,null);
assert.equal(ORACLE_ANSWERS.length,21);
assert.deepEqual(ORACLE_ANSWERS[randomAnswerIndex(()=>20)],['42','42']);
for(let i=0;i<ORACLE_ANSWERS.length;i++)assert.equal(randomAnswerIndex(()=>i),i);
let draws=0;assert.equal(randomAnswerIndex(()=>draws++===0?4294967295:20),20);assert.equal(draws,2);
for(const pair of ORACLE_ANSWERS){for(const [i,text] of pair.entries()){const lines=oracleLines(text,i===1);assert(lines.length<=3);assert(lines.every(line=>Array.from(line).length<=(i===1?5:12)));}}
const N=1000,count=300;
let head=tapeHead(0,count,.03);assert(head>0&&head<=count);
for(let i=0;i<240;i++)head=tapeHead(head,count,.03);
assert.equal(head,count);
assert.equal(tapePosition(299,count,N),N-1);
assert.equal(drainHead(count,count,N,0),count);
let prev=count;
for(let ms=1;ms<DRAIN_MS;ms+=50){const next=drainHead(count,count,N,ms);assert(next>=prev);prev=next;}
assert.equal(drainHead(count,count,N,DRAIN_MS),count+N);
assert(tapePosition(count-1,count+N,N)<0,'last glyph exits upper-left');
assert(tapePosition(0,drainHead(count,count,N,1400),N)<tapePosition(0,count,N));
console.log('PASS 550ms dwell, 45-degree capture, 65-degree rearm, spin interruption, 21 answers (including 42), ordered FIFO glyph movement and oracle surface layout');

assert.equal(instrumentStatus('idle',false,false),'OFFLINE');
assert.equal(instrumentStatus('thinking',false,false),'GENERATING');
assert.equal(instrumentStatus('ready',true,false),'DONE');
assert.equal(instrumentStatus('ready',false,false),'READY');
assert.equal(instrumentStatus('error',false,true),'錯誤');
console.log('PASS instrument status semantics');

const start=6;
assert.equal(SPIN_DAMPING,.95);
const after=spinStep(start,0,1);
assert(after.vx>2&&after.vx<3,'strong retained momentum after one second');
assert(spinStep(start,0,3).vx>.3,'still spinning after three seconds');
assert(spinStep(start,0,4).vx<.15,'slow enough for aim gate by four seconds');
let speed=start,travel=0;
for(let i=0;i<120;i++){const step=spinStep(speed,0,1/120);travel+=step.dx;speed=step.vx;}
assert(Math.abs(speed-after.vx)<1e-8&&Math.abs(travel-after.dx)<1e-8,'frame-rate independent motion');
assert.equal(spinStep(.03,0,.016).vx,0);
assert(sampleSpin(0,0,1,0,.016).vx>0);
assert(Math.hypot(...Object.values(sampleSpin(0,0,100,100,.016)))<=10);
assert.equal(releaseSpin(6,0,30).vx,6);
assert(releaseSpin(6,0,100).vx>0&&releaseSpin(6,0,100).vx<6);
assert.equal(releaseSpin(6,0,180).vx,0);
console.log('PASS extended inertia, exact integration, smoothed release and stationary cutoff');

assert.equal(contactGlow(0,0),1);assert.equal(contactGlow(1.2,0),0);assert(contactGlow(.98,0)<contactGlow(.7,0));
assert(contactEase(0,1,.05)>0&&contactEase(0,1,.05)<1);
assert(Math.abs(contactEase(contactEase(0,1,.02),1,.03)-contactEase(0,1,.05))<1e-9);
assert.equal(loadRim(0,-1,0),0);assert.equal(loadRim(1,0,.5),1);assert.equal(loadRim(-1,0,.5),0);
console.log('PASS physical contact response and actual loading rim');

const center=trackballDelta(0,0,.2,0),edge=trackballDelta(0,-.8,.2,-.8);
assert(center[1]>.15&&Math.abs(center[2])<1e-10);
assert(edge[2]>.1,'an edge gesture twists the sphere');
assert.deepEqual(trackballDelta(.1,.2,.1,.2),[0,0,0]);
const a=angularStep([1,2,3],.5),b=angularStep(a.velocity,.5),full=angularStep([1,2,3],1);
for(let i=0;i<3;i++){assert(Math.abs(b.velocity[i]-full.velocity[i])<1e-8);assert(Math.abs(a.delta[i]+b.delta[i]-full.delta[i])<1e-8);}
assert(Math.hypot(...sampleAngular([0,0,0],[4,4,4],.01))<=10);
console.log('PASS contact-position dependent axial spin and three-axis inertia');
