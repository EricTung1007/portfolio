import assert from 'node:assert/strict';
import {scrambleWord,noiseFor,pieces,WORD_MS,NOISE_SHARE} from '/tmp/language-scramble.mjs';
const han=Array.from('臨床視角開發本地');
// Finished words are exact; unfinished words keep length, script, case and glyph width class.
assert.equal(scrambleWord('Software',1),'Software');
for(let tick=0;tick<40;tick++){
 const w=scrambleWord('Hello 2026'.split(' ')[0],0,tick,3);
 assert.equal(w.length,5);assert.match(w,/^[A-Z][a-z]{4}$/);
 assert.match(scrambleWord('2026',0,tick,1),/^\d{4}$/);
 assert.match(scrambleWord('臨床視角',0,tick,2,han),/^\p{Script=Han}{4}$/u);
}
for(const ch of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'){
 for(let n=0;n<20;n++)assert.notEqual(noiseFor(ch,n/20,han),ch,'noise differs from the letter: '+ch);
}
// Width classes: narrow stays narrow, wide stays wide, so the layout does not move.
for(let n=0;n<20;n++){
 assert.match(noiseFor('i',n/20),/^[iljtfr]$/);assert.match(noiseFor('m',n/20),/^[mw]$/);
 assert.match(noiseFor('I',n/20),/^[IJ]$/);assert.match(noiseFor('W',n/20),/^[MW]$/);
 assert.match(noiseFor('a',n/20),/^[a-z]$/);assert.doesNotMatch(noiseFor('a',n/20),/[iljtfrmw]/);
}
// Punctuation and spaces are never replaced.
assert.equal(noiseFor('-',.4),'-');assert.equal(noiseFor('。',.4),'。');
// Deterministic for one tick, different across ticks.
assert.equal(scrambleWord('Software',.1,5,9),scrambleWord('Software',.1,5,9));
assert.notEqual(scrambleWord('Software',.1,5,9),scrambleWord('Software',.1,6,9));
// Left to right: the prefix settles first and never un-settles.
const target='Engineering';let settled=0;
for(let i=0;i<=20;i++){
 const out=scrambleWord(target,i/20,2,4);let prefix=0;while(prefix<target.length&&out[prefix]===target[prefix])prefix++;
 if(i/20<=NOISE_SHARE)assert.ok(prefix<target.length&&out.length===target.length);
 assert.ok(prefix>=settled||i===20,'prefix only grows');settled=Math.max(settled,Math.floor(Math.max(0,(i/20-NOISE_SHARE)/(1-NOISE_SHARE))*target.length));
 if(i/20>=.99)assert.equal(out,target);
}
assert.ok(WORD_MS>=200&&WORD_MS<=600,'a word resolves in a readable time');
// Words and gaps.
const e=pieces('Built, in 2026: AI tools.');
assert.equal(e.map(p=>p.text).join(''),'Built, in 2026: AI tools.');
assert.deepEqual(e.filter(p=>p.word).map(p=>p.text),['Built','in','2026','AI','tools']);
const z=pieces('以臨床視角開發本地 AI 與軟體。');
assert.equal(z.map(p=>p.text).join(''),'以臨床視角開發本地 AI 與軟體。');
assert.ok(z.filter(p=>p.word).length>=4,'Han text is cut into several words');
assert.ok(!z.some(p=>p.word&&/[。\s]/.test(p.text)));
console.log('PASS language scramble keeps script, case, width and left-to-right order');
