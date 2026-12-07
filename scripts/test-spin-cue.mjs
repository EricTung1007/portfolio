import assert from 'node:assert/strict';
import {surfaceTravel,stepRail,RAIL_PERIOD,RAIL_CELLS_PER_RAD,RAIL_REST} from '/tmp/spin-cue.mjs';
import {roll,rotation,mul,identity,applyAngular} from '/tmp/ball-geometry.mjs';
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e;
// Direction: a drag to the right or down is positive travel, left or up negative, as the front surface moves.
assert(near(surfaceTravel(identity,roll(identity,.3,0)),.3));
assert(near(surfaceTravel(identity,roll(identity,-.3,0)),-.3));
assert(near(surfaceTravel(identity,roll(identity,0,.2)),.2));
assert(near(surfaceTravel(identity,roll(identity,0,-.2)),-.2));
assert.equal(surfaceTravel(identity,identity),0);
// Twist about the view axis is not left/right turning.
assert(near(surfaceTravel(identity,rotation(0,0,1,.5)),0));
// The reading is the same whatever the starting pose, and q and -q are the same pose.
const start=applyAngular(identity,[.4,-.7,.2]);
assert(near(surfaceTravel(start,roll(start,.25,0)),.25));
assert(near(surfaceTravel(start,roll(start,.25,0).map(v=>-v)),.25));
// Phase wraps inside one tick period and follows the sign of travel.
let r=stepRail(0,0,.1,.016);
assert(near(r.phase,.1*RAIL_CELLS_PER_RAD%RAIL_PERIOD));
r=stepRail(.5,0,-.05,.016);assert(r.phase>=0&&r.phase<RAIL_PERIOD);assert(near(r.phase,(.5-.05*RAIL_CELLS_PER_RAD+RAIL_PERIOD*4)%RAIL_PERIOD));
// Lean follows the sign of the real rate, clamps at 1, and a single key-press frame is visible.
assert(stepRail(0,0,.01,.016).lean>0);assert(stepRail(0,0,-.01,.016).lean<0);
assert(stepRail(0,0,2,.016).lean<=1);
assert(stepRail(0,0,.55,.016).lean>.3);
// With no travel the lean decays to rest and then to exactly zero.
let lean=.9;for(let i=0;i<120;i++)lean=stepRail(0,lean,0,.016).lean;
assert.equal(lean,0);
assert(stepRail(0,.9,0,.016).lean<.9&&stepRail(0,.9,0,.016).lean>RAIL_REST);
console.log('PASS spin rail follows real rotation');
