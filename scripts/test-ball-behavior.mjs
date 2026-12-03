import assert from 'node:assert/strict';
import {advanceOracle,ORACLE_ANSWERS,oracleLines,tapeHead,drainHead,tapePosition,DRAIN_MS,instrumentStatus} from '/tmp/ball-behavior.mjs';
const empty={since:null,revealed:false};
let gate=advanceOracle(empty,0,.99,0,false);
assert(!advanceOracle(gate,2999,.99,0,false).revealed);
gate=advanceOracle(gate,3000,.99,0,false);
assert(gate.revealed);
assert(advanceOracle(gate,3100,.9,0,true).revealed);
assert(!advanceOracle(gate,3200,.4,0,false).revealed);
assert.equal(advanceOracle(empty,0,.99,.3,false).since,null);
assert.equal(advanceOracle(empty,0,.8,0,false).since,null);
assert.equal(advanceOracle(empty,0,.99,0,true).since,null);
assert.equal(ORACLE_ANSWERS.length,20);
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
console.log('PASS 3-second dwell, spin interruption, rearm, 20 answers, ordered FIFO glyph movement and oracle surface layout');

assert.equal(instrumentStatus('idle',false,false),'OFFLINE');
assert.equal(instrumentStatus('thinking',false,false),'GENERATING');
assert.equal(instrumentStatus('ready',true,false),'DONE');
assert.equal(instrumentStatus('ready',false,false),'READY');
assert.equal(instrumentStatus('error',false,true),'錯誤');
console.log('PASS instrument status semantics');
