import assert from 'node:assert/strict';
import {advanceOracle,ORACLE_ANSWERS,drainOpacity,DRAIN_MS} from '/tmp/ball-behavior.mjs';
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
for(const seed of [0,.3,1]){assert.equal(drainOpacity(0,seed),1);assert.equal(drainOpacity(DRAIN_MS,seed),0);assert(drainOpacity(1500,seed)<1);}
console.log('PASS 3-second dwell, spin interruption, rearm, 20 answers, staggered glyph drain');
