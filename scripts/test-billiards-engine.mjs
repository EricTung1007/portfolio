import assert from 'node:assert/strict';
import {W,H,R,POCKET,pockets,rack,shoot,step,firstContact,railOpen,serializeMatch,deserializeMatch} from '/tmp/billiards-engine.mjs';
const finish=(m,dt=1/240)=>{for(let i=0;i<Math.ceil(30/dt)&&m.phase==='moving';i++)step(m,dt);assert.notEqual(m.phase,'moving','shot settles');};
function endgame(i,offset=0){
 const m=rack(),[px,py]=pockets[i],dx=W/2-px,dy=H/2-py,d=Math.hypot(dx,dy),ux=dx/d,uy=dy/d;
 m.breaking=false;m.groups=['solid','stripe'];m.called=i;
 for(const b of m.balls){b.down=b.id!==0&&b.id!==8;b.vx=b.vy=0;}
 const eight=m.balls.find(b=>b.id===8),cue=m.balls[0];
 Object.assign(eight,{x:px+ux*108-uy*offset,y:py+uy*108+ux*offset});
 const vx=px-eight.x,vy=py-eight.y,l=Math.hypot(vx,vy);
 Object.assign(cue,{x:eight.x-vx/l*96,y:eight.y-vy/l*96});
 return {m,angle:Math.atan2(vy,vx)};
}
for(let i=0;i<6;i++)for(const offset of [-12,0,12])for(const [power,dt] of [[.35,1/240],[.8,1/60],[.95,1/30]]){
 const {m,angle}=endgame(i,offset);assert.equal(shoot(m,angle,power),true);finish(m,dt);
 assert.deepEqual(m.sunk.find(s=>s.id===8),{id:8,pocket:i},'eight enters pocket '+i+' angle '+offset+' power '+power);
 assert.equal(m.winner,0,'called legal eight wins');
}
const wrong=endgame(1);wrong.m.called=4;assert(shoot(wrong.m,wrong.angle,.6));finish(wrong.m);assert.equal(wrong.m.winner,1,'wrong called pocket loses');
const noCall=endgame(1);noCall.m.called=-1;assert.equal(shoot(noCall.m,noCall.angle,.6),false,'call still required');
const empty=rack();empty.balls.forEach(b=>{if(b.id!==0)b.down=true;});Object.assign(empty.balls[0],{x:W/2,y:120});const prediction=firstContact(empty,-Math.PI/2);assert.equal(prediction.pocket,1);assert(Math.abs(prediction.y-POCKET)<1e-6);
Object.assign(empty.balls[0],{x:W/2+70,y:120});assert.equal(firstContact(empty,-Math.PI/2).pocket,-1);
assert(railOpen('y',W/2+POCKET));assert(!railOpen('y',W/2+POCKET+1));assert(railOpen('x',H));assert(!railOpen('x',H/2));
const bounce=rack();bounce.balls.forEach(b=>{if(b.id!==0)b.down=true;});Object.assign(bounce.balls[0],{x:W/2+70,y:20});assert(shoot(bounce,-Math.PI/2,1));step(bounce,1/30);assert(bounce.balls[0].vy>0,'closed cushion rebounds');assert(!bounce.balls[0].down);
assert.equal(deserializeMatch(serializeMatch(wrong.m)).winner,1);
console.log('PASS 54 legal eight-ball pots, call rules, rail openings, aim prediction, collision and save state');

// Regression: the old full-width rail reflected these balls at y=R, even
// though their centers passed inside the visible pocket at the table edge.
for(const side of [0,H])for(const offset of [-26,26]){
 const m=rack(),b=m.balls.find(b=>b.id===8);m.breaking=false;m.groups=['solid','stripe'];m.called=side===0?1:4;m.phase='moving';m.first=8;
 m.balls.forEach(o=>{if(o.id!==0&&o.id!==8)o.down=true;o.vx=o.vy=0;});
 Object.assign(b,{x:W/2+offset,y:side===0?60:H-60,vx:0,vy:side===0?-450:450});
 finish(m);assert.equal(m.sunk.find(s=>s.id===8)?.pocket,m.winner===0?side===0?1:4:-1,'grazing pocket mouth stays open');assert.equal(m.winner,0);
}
console.log('PASS four grazing-mouth regressions');
