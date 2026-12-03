import assert from 'node:assert/strict';
import { AnswerFilter } from '/tmp/answer-filter.mjs';
const run=chunks=>{const f=new AnswerFilter();return chunks.map(c=>f.push(c)).join('')+f.finish();};
assert.equal(run(['<think>We need to answer Eric',' RELEVANT VER']), '');
assert.equal(run(['<thi','nk>reason','</th','ink>','Eric Tung is a developer.']),'Eric Tung is a developer.');
assert.equal(run(['<think></think>','董哲豪是軟體工程師。']),'董哲豪是軟體工程師。');
assert.equal(run(['Start <THINK>hidden</THINK>finish']),'Start finish');
assert.equal(run(['Direct answer.']),'Direct answer.');
assert.equal(run(['Answer <thi']),'Answer ');
for(let i=0;i<30;i++){
 const s='<think>hidden</think>Visible';
 assert.equal(run([s.slice(0,i),s.slice(i)]),'Visible');
}
console.log('PASS streaming reasoning filter, fragmented tags, incomplete thinking, direct answer');
