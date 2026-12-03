import assert from 'node:assert/strict';
import {stepGravity} from '/tmp/gravity-physics.mjs';
import {platformExtension} from '/tmp/platform-filename.mjs';
const a={x:10,y:10,w:40,h:20,vx:0,vy:0},b={x:10,y:70,w:40,h:20,vx:0,vy:0};
for(let i=0;i<600;i++)stepGravity([a,b],200,200,1/120,1500);
assert(Math.abs(b.y+b.h-200)<1);assert(Math.abs(a.y+a.h-b.y)<1);
assert(a.y>=0&&b.y>=0);
const zero={x:5,y:10,w:20,h:20,vx:0,vy:0};stepGravity([zero],100,100,1/120,0);assert.equal(zero.y,10);
assert.equal(platformExtension('iPhone','iPhone'),'.ipa');assert.equal(platformExtension('Macintosh','MacIntel',5),'.ipa');assert.equal(platformExtension('Windows NT','Win32'),'.exe');assert.equal(platformExtension('Android Linux','Linux'),'.apk');assert.equal(platformExtension('Macintosh','MacIntel',0),'.app');assert.equal(platformExtension('Linux','Linux'),'.elf');assert.equal(platformExtension('CrOS','Linux'),'.web');
console.log('PASS gravity collision stack, zero gravity and device filenames');

const reverse={x:10,y:150,w:30,h:20,vx:0,vy:0};for(let i=0;i<600;i++)stepGravity([reverse],200,200,1/120,-1500,24);assert(Math.abs(reverse.y-24)<1);
