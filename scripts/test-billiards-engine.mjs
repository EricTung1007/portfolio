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
