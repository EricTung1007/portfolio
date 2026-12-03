import assert from 'node:assert/strict';
import {buildMessages,bytes,INPUT_BUDGET,QUESTION_BYTES,referenceFor} from '/tmp/chat-context.mjs';
const history=[{role:'user',content:'Eric 是誰？'},{role:'assistant',content:'Eric Tung 是台大護理背景的軟體開發者。'}];
for(const question of ['介紹一下他','他有甚麼特別之處?','What makes him stand out?','他的 AI 專案？','他現在在哪裡工作？']){
 const m=buildMessages('zh',question,history,'');
 for(const fact of ['Hualiteq','Colorectal Surgery','Cathay','Eight Ball','Prenatal Education','Minerva','Publication:'])assert(m[0].content.includes(fact),fact);
 assert.equal(m.at(-1).content,question);
 assert(m.reduce((n,x)=>n+bytes(x.content),0)<=INPUT_BUDGET);
}
const specific=buildMessages('zh','華厚目前做 Genesys IVR 什麼工作?',[], '');
assert(specific[0].content.includes('Develop and deploy Genesys IVR')||specific[0].content.includes('Genesys IVR, contact-center software'));
const eight=buildMessages('zh','八號球',[],'');
assert(eight[0].content.includes('Core ML'));
const ref=referenceFor('八號球',[],'zh');assert(ref.href.includes('apps.apple.com')||ref.href==='#/portfolio');
for(const q of ['甲'.repeat(240),'x'.repeat(QUESTION_BYTES)]){const msg=buildMessages('zh',q,history,'');assert(msg.reduce((n,m)=>n+bytes(m.content),0)<=INPUT_BUDGET);}
assert(buildMessages('zh','他的長照 HIS 是否正式部署?',[],'')[0].content.includes('no formal field evaluation'));
const long=Array.from({length:80},(_,i)=>({role:i%2?'assistant':'user',content:'中文長篇內容'.repeat(1000)}));
const m=buildMessages('zh','他有甚麼特別之處?',long,'');
assert(m.reduce((n,x)=>n+bytes(x.content),0)<=INPUT_BUDGET);
assert(m.length<=8);
assert.throws(()=>buildMessages('zh','甲'.repeat(QUESTION_BYTES),[], ''));
const failed=[{role:'user',content:'bad pair'},{role:'assistant',content:'wrong',failed:true},{role:'user',content:'good pair'},{role:'assistant',content:'answer'}];
assert(!buildMessages('en','What about him?',failed,'').some(m=>m.content==='bad pair'));
console.log('PASS current career, canonical facts, topic-specific evidence and bounded history');
