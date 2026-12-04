import assert from 'node:assert/strict';
import {GravitySimulation} from '/tmp/gravity-physics.mjs';
import {platformExtension} from '/tmp/platform-filename.mjs';
const body=(x,y,w,h,vx=0,vy=0)=>({x,y,w,h,vx,vy,angle:0,omega:0});
const advance=(sim,n,g,gx=0)=>{for(let i=0;i<n;i++)sim.step(1/120,g,gx);};
const a=body(80,10,40,20),b=body(80,70,40,20),stack=new GravitySimulation([a,b],200,200);
advance(stack,720,1500);
assert(Math.abs(b.y+b.h-200)<1.5,'floor contact');assert(Math.abs(a.y+a.h-b.y)<2,'stable stack');
assert(a.y>=0&&b.y>=0);stack.dispose();
const plank=body(76,40,100,18,8),block=body(132,4,36,32,-5),base=body(75,190,50,30);
const tumble=new GravitySimulation([plank,block,base],240,300);
let maxAngle=0;for(let i=0;i<900;i++){tumble.step(1/120,1500);maxAngle=Math.max(maxAngle,Math.abs(plank.angle),Math.abs(block.angle));}
assert(maxAngle>.15,'off-center impact produces angular motion');assert([plank,block,base].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.angle)&&p.y<301));
tumble.dispose();
const zero=body(5,10,20,20),float=new GravitySimulation([zero],100,100);advance(float,120,0);assert(Math.abs(zero.y-10)<.01);float.dispose();
const reverse=body(40,150,30,20),up=new GravitySimulation([reverse],200,200,24);advance(up,600,-1500);assert(Math.abs(reverse.y-24)<1.5);up.dispose();
// A piece far above the viewport still belongs to the same world and reaches the pile.
const remote=body(80,20,36,20),local=body(80,1800,36,20),long=new GravitySimulation([remote,local],220,2200);
advance(long,1200,1500);assert(remote.y>2000&&local.y>2000,'offscreen pieces reach the same floor');
long.hold(remote,remote.x+5,remote.y+5);long.move(150,2050);advance(long,80,1500);assert(remote.x>95||remote.y<2150,'grab constraint moves body');long.release(300,-500);advance(long,12,1500);assert(Number.isFinite(remote.omega));long.dispose();
assert.equal(platformExtension('iPhone','iPhone'),'.ipa');assert.equal(platformExtension('Macintosh','MacIntel',5),'.ipa');assert.equal(platformExtension('Windows NT','Win32'),'.exe');assert.equal(platformExtension('Android Linux','Linux'),'.apk');assert.equal(platformExtension('Macintosh','MacIntel',0),'.app');assert.equal(platformExtension('Linux','Linux'),'.elf');assert.equal(platformExtension('CrOS','Linux'),'.web');
console.log('PASS rigid-body stacking, angular collisions, whole-page fall, spring grab, zero/reverse gravity and filenames');
