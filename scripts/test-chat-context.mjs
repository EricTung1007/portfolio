import assert from 'node:assert/strict';
import {buildMessages,bytes,INPUT_BUDGET,QUESTION_BYTES} from '/tmp/chat-context.mjs';
const history=[{role:'user',content:'Eric 是誰？'},{role:'assistant',content:'Eric Tung 是台大護理背景的軟體開發者。'}];
for(const question of ['介紹一下他','他有甚麼特別之處?','What makes him stand out?','他的 AI 專案？']){
 const m=buildMessages('zh',question,history,'');
 assert(m[0].content.includes('Cathay'));
 assert(m[0].content.includes('Eight Ball'));
 assert(m[0].content.includes('prenatal education'));
 assert(m[0].content.includes('Publication:'));
 assert(m.some(x=>x.role==='user'&&x.content==='Eric 是誰？'));
 assert.equal(m.at(-1).content,question);
 assert(m.reduce((n,x)=>n+bytes(x.content),0)<=INPUT_BUDGET);
}
const long=Array.from({length:80},(_,i)=>({role:i%2?'assistant':'user',content:'中文長篇內容'.repeat(1000)}));
const m=buildMessages('zh','他有甚麼特別之處?',long,'');
assert(m.reduce((n,x)=>n+bytes(x.content),0)<=INPUT_BUDGET);
assert(m.length<=8);
assert.throws(()=>buildMessages('zh','甲'.repeat(QUESTION_BYTES),[],''));
console.log('PASS broad Chinese questions receive all core evidence; bounded conversation and oversized input');
