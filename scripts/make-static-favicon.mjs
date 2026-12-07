// Writes public/eight.svg: the fallback icon shown before the page's own script runs, and the one crawlers read.
// It is the same ball the live favicon draws, at rest (the eight facing front), in both palettes.
// Run: node scripts/make-static-favicon.mjs   (needs node_modules, for esbuild)
import {execFileSync} from 'node:child_process';
import {writeFileSync,mkdtempSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'favicon-'));
execFileSync('./node_modules/.bin/esbuild',['src/dynamic-favicon.ts','--bundle','--platform=node','--format=esm','--outfile='+join(dir,'fav.mjs'),'--log-level=error']);
const {renderBall}=await import(join(dir,'fav.mjs'));
const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
const crc=b=>{let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
const chunk=(type,data)=>{const t=Buffer.from(type),len=Buffer.alloc(4),sum=Buffer.alloc(4);len.writeUInt32BE(data.length);sum.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([len,t,data,sum]);};
function png(rgba,size){
 const raw=Buffer.alloc((size*4+1)*size);
 for(let y=0;y<size;y++){raw[y*(size*4+1)]=0;Buffer.from(rgba.buffer,y*size*4,size*4).copy(raw,y*(size*4+1)+1);}
 const head=Buffer.alloc(13);head.writeUInt32BE(size,0);head.writeUInt32BE(size,4);head[8]=8;head[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
const SIZE=64,front=[0,0,0,1];
const light=renderBall(front,{paper:[248,247,243],ink:[23,25,23],accent:[52,92,66]},{size:SIZE,lightShift:0});
const dark=renderBall(front,{paper:[32,34,31],ink:[241,240,232],accent:[179,212,174]},{size:SIZE,lightShift:1});
const uri=rgba=>'data:image/png;base64,'+png(rgba,SIZE).toString('base64');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}"><style>image{image-rendering:auto}@media (prefers-color-scheme:dark){.l{display:none}}@media (prefers-color-scheme:light){.d{display:none}}</style><image class="l" width="${SIZE}" height="${SIZE}" href="${uri(light)}"/><image class="d" width="${SIZE}" height="${SIZE}" href="${uri(dark)}"/></svg>\n`;
writeFileSync('public/eight.svg',svg);
console.log('public/eight.svg',svg.length,'bytes');
