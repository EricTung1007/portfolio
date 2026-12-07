/** Language switch: every word that changes passes through random characters of its new script,
 * then resolves left to right. The page is already laid out in the new language, so the noise keeps
 * each word's length and glyph width class and the layout does not move. Words that are the same in
 * both languages (names, tools, numbers) stay still. */
export type ScrambleLang='en'|'zh';
export const WORD_MS=360,WAVE_MS=240,NOISE_SHARE=.35,TICK_MS=46;

const NARROW_LOWER='iljtfr',WIDE_LOWER='mw',NARROW_UPPER='IJ',WIDE_UPPER='MW';
const MID_LOWER=Array.from('abcdeghknopqsuvxyz'),MID_UPPER=Array.from('ABCDEFGHKLNOPQRSTUVXYZ'),DIGITS=Array.from('0123456789');
/** Fallback Han characters when the page has none to borrow. */
const HAN_FALLBACK=Array.from('作品文字語言寫程式碼系統設計資料研究實驗臨床照護');
const HAN=/\p{Script=Han}/u,LATIN=/[A-Za-z0-9]/;

function hash(a:number,b:number,c:number,d:number){
 let h=(a*374761393+b*668265263+c*2147483647+d*1274126177)|0;
 h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;
 return (h>>>0)/4294967296;
}
const pick=(pool:readonly string[],r:number)=>pool[Math.min(pool.length-1,Math.floor(r*pool.length))];
/** A random stand-in for one character: same script, same case, similar width. Other characters stay. */
export function noiseFor(ch:string,r:number,han:readonly string[]=HAN_FALLBACK):string{
 if(HAN.test(ch))return pick(han.filter(c=>c!==ch).length?han.filter(c=>c!==ch):HAN_FALLBACK,r);
 if(!LATIN.test(ch))return ch;
 const [narrow,wide,mid]=/[a-z]/.test(ch)?[NARROW_LOWER,WIDE_LOWER,MID_LOWER]:/[A-Z]/.test(ch)?[NARROW_UPPER,WIDE_UPPER,MID_UPPER]:['','',DIGITS];
 const pool=narrow.includes(ch)?Array.from(narrow):wide.includes(ch)?Array.from(wide):mid;
 const options=pool.filter(c=>c!==ch);
 return pick(options.length?options:pool,r);
}
/** One word at progress 0..1. The first share is all noise; the rest resolves left to right. */
export function scrambleWord(target:string,progress:number,tick=0,seed=0,han?:readonly string[]):string{
 if(progress>=1)return target;
 const chars=Array.from(target),resolved=Math.floor(Math.max(0,(progress-NOISE_SHARE)/(1-NOISE_SHARE))*chars.length);
 return chars.map((c,i)=>i<resolved?c:noiseFor(c,hash(seed,i,tick,7),han)).join('');
}

type Piece={text:string;word:boolean};
const WORDS=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'word'}):null;
/** Split text into words and the gaps between them. Han text is cut into words, not left as one long run. */
export function pieces(text:string):Piece[]{
 if(WORDS)return Array.from(WORDS.segment(text),s=>({text:s.segment,word:Boolean(s.isWordLike)&&(LATIN.test(s.segment)||HAN.test(s.segment))}));
 return (text.match(/[A-Za-z0-9]+|\p{Script=Han}+|[^A-Za-z0-9\p{Script=Han}]+/gu)??[]).map(p=>({text:p,word:LATIN.test(p)||HAN.test(p)}));
}

type Job={node:Text;parts:Piece[];from:Set<string>;start:number[];seed:number;written:string;final:string;top:number};
const SKIP='script,style,textarea,input,select,canvas,svg,noscript,.build-ink,.build-cursor,.stream-caret,[data-no-scramble]';
let before=new Map<Text,string>(),running:{jobs:Job[];t0:number;raf:number}|null=null,sequence=0;

const reduced=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function visibleTextNodes(scope:ParentNode,viewportOnly:boolean):Text[]{
 const out:Text[]=[],walker=document.createTreeWalker(scope as Node,NodeFilter.SHOW_TEXT),cache=new Map<Element,boolean>();
 for(let n=walker.nextNode();n;n=walker.nextNode()){
  const node=n as Text,parent=node.parentElement;
  if(!parent||!node.nodeValue||!/\S/.test(node.nodeValue))continue;
  let ok=cache.get(parent);
  if(ok===undefined){
   const r=parent.getBoundingClientRect();
   ok=!parent.closest(SKIP)&&r.width>0&&r.height>0&&(!viewportOnly||(r.bottom>0&&r.top<innerHeight+40&&r.right>0&&r.left<innerWidth));
   cache.set(parent,ok);
  }
  if(ok)out.push(node);
 }
 return out;
}
function paint(job:Job,t:number,han:readonly string[]):boolean{
 if(!job.node.isConnected||job.node.nodeValue!==job.written)return false;
 const tick=Math.floor(t/TICK_MS);let w=0,text='';
 for(const p of job.parts){
  if(!p.word||job.from.has(p.text.toLowerCase())){text+=p.text;continue;}
  text+=scrambleWord(p.text,(t-job.start[w++])/WORD_MS,tick,job.seed+w,han);
 }
 if(text!==job.written){job.node.nodeValue=text;job.written=text;}
 return true;
}
function stop(finish:boolean){
 const run=running;if(!run)return;
 running=null;cancelAnimationFrame(run.raf);
 for(const j of run.jobs)if(finish&&j.node.isConnected&&j.node.nodeValue===j.written&&j.written!==j.final){j.node.nodeValue=j.final;}
 delete document.documentElement.dataset.languageScramble;
}
/** Skip to the final text at once (a second switch, or a test that needs the settled page). */
export const settleLanguageScramble=()=>stop(true);
/** Call before the language state changes: remember the visible text so only changed words animate. */
export function captureLanguageText(){
 stop(true);before=new Map();
 const root=document.documentElement;
 if(reduced()||root.dataset.gravity||root.dataset.secretScene)return;
 for(const node of visibleTextNodes(document.body,true))before.set(node,node.nodeValue??'');
}
/** Call in a layout effect after the new language committed, before the browser paints it. */
export function playLanguageScramble(){
 const snapshot=before;before=new Map();
 if(!snapshot.size)return;
 const root=document.documentElement;
 if(reduced()||root.dataset.gravity||root.dataset.secretScene)return;
 const jobs:Job[]=[];
 // Text nodes React kept are compared with what they said before; nodes it made new inside <main> count as changed.
 const candidates=new Set<Text>([...snapshot.keys(),...visibleTextNodes(document.querySelector('main')??document.body,true)]);
 for(const node of candidates){
  const final=node.nodeValue??'';
  if(!node.isConnected||!/\S/.test(final))continue;
  const old=snapshot.get(node);
  if(old===final)continue;
  const parent=node.parentElement;if(!parent||parent.closest(SKIP))continue;
  const r=parent.getBoundingClientRect();
  if(r.width<=0||r.bottom<=0||r.top>=innerHeight+40)continue;
  jobs.push({node,parts:pieces(final),from:new Set(old===undefined?[]:pieces(old).filter(p=>p.word).map(p=>p.text.toLowerCase())),start:[],seed:++sequence*131,written:final,final,top:r.top});
 }
 const live=jobs.filter(j=>j.parts.some(p=>p.word&&!j.from.has(p.text.toLowerCase())));
 if(!live.length)return;
 // Borrow Han noise from the words that are about to appear, so the noise reads as the page's own text.
 const han=Array.from(new Set(live.flatMap(j=>Array.from(j.final).filter(c=>HAN.test(c)))));
 // A wave from the top of the screen down, so reading order resolves first.
 for(const j of live){
  const base=Math.max(0,Math.min(1,j.top/Math.max(1,innerHeight)))*WAVE_MS;let w=0;
  j.start=j.parts.filter(p=>p.word).map(()=>base+Math.min(150,w++*16));
 }
 const t0=performance.now(),end=Math.max(...live.flatMap(j=>j.start))+WORD_MS;
 root.dataset.languageScramble='1';
 const run={jobs:live,t0,raf:0};running=run;
 for(const j of live)paint(j,0,han);
 const frame=()=>{
  if(running!==run)return;
  const t=performance.now()-t0;
  if(t>=end){stop(true);return;}
  run.jobs=run.jobs.filter(j=>paint(j,t,han));
  run.raf=requestAnimationFrame(frame);
 };
 run.raf=requestAnimationFrame(frame);
}
