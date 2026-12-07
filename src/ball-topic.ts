// What is inside the ball. Reading pages have a topic; the topic decides whether the ball is open and what shows in it.
// One shared ball, one clock: this module only decides *which* object and *how open*. The ball itself stays the same
// canvas, the same pose and the same glyph lattice (eight-ball.tsx draws it; open-ball.ts and topic-objects.ts do the rest).
export type Topic='ouroboros'|'minerva'|'novel';
export const TOPICS:readonly Topic[]=['ouroboros','minerva','novel'];
/** Topics the visitor can be told about. `novel` stays unlisted until a novel is published. */
export const LISTED_TOPICS:readonly Topic[]=['ouroboros','minerva'];

const clamp=(n:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const norm=(s:string)=>s.normalize('NFKC').toLowerCase();

/** Words that name a topic (English and Traditional Chinese). The first match in TOPICS order wins. */
const WORDS:Record<Topic,readonly string[]>={
 novel:['novel','小說','小说'],
 ouroboros:['ouroboros','銜尾蛇','衔尾蛇'],
 minerva:['minerva','密涅瓦'],
};
/** Whole words for Latin names (`novelty` is not `novel`), plain containment for Chinese. */
const has=(text:string,topic:Topic)=>{
 const words=text.replace(/['’]s\b/g,'').split(/[^\p{L}\p{N}]+/u);
 return WORDS[topic].some(w=>/[a-z]/.test(w)?words.includes(w):text.includes(w));
};

/** The topic of one article. A novel wins over a research thread; Ouroboros (a project inside Minerva's Den) wins over its parent. */
export function topicOfPost(post:{category:string;tags:readonly string[]}):Topic|null{
 const labels=[post.category,...post.tags].map(norm);
 for(const topic of ['novel','ouroboros','minerva'] as const)if(labels.some(l=>has(l,topic)))return topic;
 return null;
}
/** The topic a search line names, when the whole line is that word. Typing `ouro` does nothing; `ouroboros` opens the ball. */
export function topicOfSearch(term:string):Topic|null{
 const text=norm(term).trim();if(!text)return null;
 for(const topic of TOPICS)if(WORDS[topic].includes(text))return topic;
 return null;
}
/** A typed name (`topic ouroboros`, `?topic=quill`) to a topic, or `off` for a ball kept shut. Anything else is null. */
export function parseTopic(value:string|null|undefined):Topic|'off'|null{
 const text=norm(value??'').trim();if(!text)return null;
 if(text==='none'||text==='shut'||text==='closed'||text==='close')return 'off';
 if(text==='quill'||text==='feather'||text==='羽毛筆')return 'novel';
 if(text==='thinker'||text==='沉思者')return 'minerva';
 if(text==='snake'||text==='serpent')return 'ouroboros';
 for(const topic of TOPICS)if(text===topic||WORDS[topic].includes(text))return topic;
 return null;
}

// --- Timing. The ball opens like the 42 scene's bowls: a smooth swing, slower to open than to close. ---
export const OPEN_SECONDS=1.15,CLOSE_SECONDS=.8,FAST_CLOSE_SECONDS=.4;
export type TopicState={shown:Topic|null;open:number;turn:number};
export const newTopicState=():TopicState=>({shown:null,open:0,turn:0});
/** Advance the one open/close clock. `open` is the linear progress 0..1 (the ball applies its own ease).
 * The contents change only while the ball is shut: a new topic first closes the ball, then opens it on the new object. */
export function stepTopic(s:TopicState,target:Topic|null,dt:number,opts:{fast?:boolean;instant?:boolean}={}):TopicState{
 let {shown,open}=s;
 if(opts.instant){shown=target;open=target?1:0;return {shown,open,turn:s.turn};}
 const closing=shown!==target;
 if(closing){
  open=clamp(open-dt/(opts.fast?FAST_CLOSE_SECONDS:CLOSE_SECONDS));
  if(open<=0){shown=target;open=0;}
 }else if(shown){
  open=clamp(open+dt/OPEN_SECONDS);
 }
 return {shown,open,turn:s.turn};
}

// --- The route says what the page is about; the terminal and `?topic=` can preview any topic. ---
let routeTopic:Topic|null=null,preview:Topic|'off'|null=null;
const listeners=new Set<()=>void>();
const emit=()=>{listeners.forEach(f=>f());if(typeof window!=='undefined')window.dispatchEvent(new Event('portfolio-topic'));};
if(typeof location!=='undefined'){const p=parseTopic(new URLSearchParams(location.search).get('topic'));if(p)preview=p;}
export function setRouteTopic(topic:Topic|null){if(topic===routeTopic)return;routeTopic=topic;emit();}
/** A preview wins over the page until `off`. Nothing is saved: a new visit starts from the page itself. */
export function setTopicPreview(value:Topic|'off'|null){preview=value;emit();}
export const currentTopicPreview=()=>preview;
/** The topic the ball should be showing right now, before the page-wide conditions (scene, gravity, route turn) are applied. */
export const wantedTopic=():Topic|null=>preview==='off'?null:preview??routeTopic;
export function onTopicChange(f:()=>void){listeners.add(f);return()=>{listeners.delete(f);};}

// --- Other owners of the ball (scenes, gravity) need it shut and whole. They ask here and wait. ---
let holds=0,sealedNow=true;
export const topicHeld=()=>holds>0;
/** The ball paints this every frame: true once nothing is open. */
export function reportSealed(value:boolean){sealedNow=value;}
export const isSealed=()=>sealedNow;
/** Shut the ball and resolve once it is whole again (or after a fallback delay). Call `release` when the other owner is done asking. */
export function sealBall():{ready:Promise<void>;release:()=>void}{
 holds++;let released=false;
 const release=()=>{if(released)return;released=true;holds--;};
 const ready=new Promise<void>(resolve=>{
  if(sealedNow){resolve();return;}
  const start=Date.now(),poll=window.setInterval(()=>{if(sealedNow||Date.now()-start>1500){window.clearInterval(poll);resolve();}},16);
 });
 return {ready,release};
}
