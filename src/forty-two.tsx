// A deliberately local, authored story, not an AI inference session.
import {useLayoutEffect,useRef,useState} from 'react';
import {back,normalized,slerp,inverseRotate,forwardRotate,rotation,mul,type Q} from './ball-geometry.js';
import {readSurface,drawTransitionSphere,type AsciiSurface} from './ascii-snapshot.js';
import {canvasBallState} from './ball-state.js';
import {unmaskedBall,prepareBallReturn} from './ball-composite.js';
import {protectedRects} from './trace-protection.js';
import {borrowRouteBuilders} from './build-agents.js';
import {discover} from './visitor-memory.js';
import {captureSceneAssembly} from './route-assembly.js';

type Lang='en'|'zh';
type Vec=[number,number,number];
const clamp=(n:number)=>Math.min(1,Math.max(0,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*t*(t*(t*6-15)+10);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const STORY_END=48;
export const CHAPTERS=[0,3.5,11,16,25,30,36,48] as const;
export function storyPose(saved:Q,time:number){return slerp(saved,back,ease(time/1.6));}
const font='"Geist Mono", "SFMono-Regular", Consolas, monospace';
const agents=['profile','eng','care','research'] as const;

// Natural Earth low-resolution country polygons, unioned and sampled at the
// centers of a 5-degree lon/lat grid (72 x 36, north to south, west to east).
// Public domain: https://www.naturalearthdata.com/about/terms-of-use/
const landBits=Uint8Array.from(atob('AAAAAAAAAAAAAAAfHwAAAAAAAAgz/wGAAAAAAB64fwACL/yAn//WeAHz////H//aIAf////+DH+HABL///8YAD//gDf///+QAA/+AB////+AAB/8ADrN//yAAB/4ADD9//QAAAfwAD6f//AAAAeQAH/9//AAAAEAAH/vP+AAAADAAH/+GYAAAAAAAH/4EMAAAAAPAH/8AAgAAAAPwAP4ALAAAAAP4APwAKEAAAAP+AHwAGCAAAAH8AHwAAKAAAAD8AP0AA+AAAAD8AHkAB/AAAADwAHgAB/gAAADwADAABnAAAAHgAAAAADAAAAGAAAAAABCAAAGAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAADD/+AAAABAH/////8D//4A//////4B///f//////4////////////'),c=>c.charCodeAt(0));
export function isLand(lon:number,lat:number){
 const col=Math.min(71,Math.floor((((lon+180)%360+360)%360)/5)),row=Math.min(35,Math.max(0,Math.floor((90-lat)/5)));
 const bit=row*72+col;return !!(landBits[bit>>3]&(128>>(bit%8)));
}
const cities=[[121.56,25.04],[139.69,35.68],[-74.01,40.71],[-.13,51.51],[2.35,48.86],[77.21,28.61],[31.24,30.04],[-46.63,-23.55],[151.21,-33.87],[-118.24,34.05],[103.82,1.35]];

// A sculptural, movie-inspired model: monumental angular head, face slit,
// two arms supporting the head, seated body and stepped plinth. Each part is
// real 3D surface samples with its own assembly progress and depth occlusion.
type Part={center:Vec;half:Vec;role:number;lit?:boolean;tilt?:number};
const parts:Part[]=[
 {center:[0,.83,0],half:[.75,.10,.50],role:0},
 {center:[0,.66,0],half:[.62,.10,.43],role:0},
 {center:[0,.30,-.10],half:[.40,.33,.30],role:0},
 {center:[-.53,.34,.13],half:[.13,.35,.15],role:1,tilt:-.20},
 {center:[.53,.34,.13],half:[.13,.35,.15],role:2,tilt:.20},
 {center:[-.40,-.02,.22],half:[.22,.11,.18],role:1,tilt:.22},
 {center:[.40,-.02,.22],half:[.22,.11,.18],role:2,tilt:-.22},
 {center:[0,-.42,0],half:[.55,.39,.38],role:3},
 {center:[0,-.47,.36],half:[.43,.17,.09],role:3},
 {center:[0,-.48,.46],half:[.38,.035,.012],role:3,lit:true},
 {center:[0,-.74,0],half:[.43,.09,.32],role:3},
];
type Sample={p:Vec;n:Vec;part:Part};
const samples:Sample[]=[];
for(const part of parts)for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
 const u=(axis+1)%3,v=(axis+2)%3,nu=Math.ceil(part.half[u]*2/.046),nv=Math.ceil(part.half[v]*2/.046);
 for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
  const p:Vec=[0,0,0],n:Vec=[0,0,0];p[axis]=sign*part.half[axis];n[axis]=sign;
  p[u]=mix(-part.half[u],part.half[u],i/nu);p[v]=mix(-part.half[v],part.half[v],j/nv);
  if(part.tilt){const a=part.tilt,c=Math.cos(a),s=Math.sin(a);[p[0],p[1]]=[p[0]*c-p[1]*s,p[0]*s+p[1]*c];[n[0],n[1]]=[n[0]*c-n[1]*s,n[0]*s+n[1]*c];}
  samples.push({p,n,part});
 }
}
const ramp='.:;-=+*#%@';
function machine(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,time:number,amount:number,ink:string,accent:string,mono:string){
 const size=Math.max(5,r*.037),cw=size*.61,ch=size*1.12,q=rotation(0,1,0,.27+Math.sin(time*.34)*.055);
 const pixels=new Map<string,{x:number;y:number;z:number;g:string;lit:boolean}>();
 for(const {p,n,part} of samples){
  const a=ease(amount*1.45-part.role*.15);if(a<=0)continue;
  const offset=(1-a)*.65,from=(part.role%2?1:-1);
  const v=forwardRotate(q,p[0]+part.center[0]+offset*from,p[1]+part.center[1]-offset*.35,p[2]+part.center[2]-offset*.25);
  const normal=forwardRotate(q,...n);if(normal[2]<-.05)continue;
  const gx=Math.round(v[0]*r/cw),gy=Math.round(v[1]*r/ch),key=gx+','+gy;
  const prior=pixels.get(key);if(prior&&prior.z>=v[2])continue;
  const shine=clamp(.44+normal[2]*.29-normal[0]*.22-normal[1]*.23);
  const computation=time>=16&&time<25&&((gx*17+gy*31+Math.floor(time*13))%23===0);
  const g=part.lit?'=':computation?'01'[Math.abs(gx+gy)%2]:ramp[Math.min(ramp.length-1,Math.floor((1-shine)*ramp.length))];
  pixels.set(key,{x:x+gx*cw,y:y+gy*ch,z:v[2],g,lit:!!part.lit||computation});
 }
 ctx.save();ctx.font='600 '+size+'px '+mono;ctx.textAlign='center';ctx.textBaseline='middle';
 for(const p of pixels.values()){ctx.fillStyle=p.lit?accent:ink;ctx.globalAlpha=p.lit?1:.85;ctx.fillText(p.g,p.x,p.y,cw*1.02);}
 ctx.restore();
}
function globe(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,q:Q,progress:number,ink:string,accent:string,mono:string){
 const size=Math.max(5,r*.039),cw=size*.61,ch=size*1.14;
 ctx.save();ctx.font='600 '+size+'px '+mono;ctx.textAlign='center';ctx.textBaseline='middle';
 for(let j=-Math.ceil(r/ch);j<=Math.ceil(r/ch);j++)for(let i=-Math.ceil(r/cw);i<=Math.ceil(r/cw);i++){
  const sx=i*cw/r,sy=j*ch/r,rr=sx*sx+sy*sy;if(rr>=1)continue;
  const z=Math.sqrt(1-rr),[ox,oy,oz]=inverseRotate(q,sx,sy,z);
  const lat=Math.asin(-oy)*180/Math.PI,lon=Math.atan2(ox,oz)*180/Math.PI;
  const grid=Math.min(Math.abs(lat/15-Math.round(lat/15)),Math.abs(lon/15-Math.round(lon/15)))<.075;
  const surface=progress>.24 && sy<(-1+2*ease((progress-.24)/.64));
  if(!surface){if(!grid&&rr<.95)continue;ctx.fillStyle=accent;ctx.globalAlpha=.66;ctx.fillText(grid?'+':'.',x+i*cw,y+j*ch,cw);continue;}
  const land=isLand(lon,lat),light=clamp(.42+z*.52-sx*.62),cloud=progress>.76&&Math.sin(lon*.11+Math.sin(lat*.15)*2)+Math.cos(lat*.19-lon*.07)>1.67;
  const city=progress>.9&&land&&light<.40&&cities.some(([lo,la])=>Math.hypot((lon-lo)*Math.cos(lat*Math.PI/180),lat-la)<3);
  const ice=Math.abs(lat)>76;
  ctx.fillStyle=land||city?accent:ink;ctx.globalAlpha=city?1:mix(.38,.98,light);
  const g=city?'*':cloud||ice?'+':land?ramp[Math.min(9,Math.floor(4+light*5))]:'.:~-'[Math.min(3,Math.floor(light*4))];
  ctx.fillText(g,x+i*cw,y+j*ch,cw);
 }
 ctx.restore();
}
const lines=[
 ['Forty-two.','四十二。'],
 ['A civilization built a computer to settle the greatest question of existence.','一個文明建造了一部電腦，試圖解答存在的終極問題。'],
 ['They called it Deep Thought. Its task was to find the answer to life, the universe and everything.','他們稱它為深思。它的任務是尋找生命、宇宙及萬物的答案。'],
 ['Deep Thought began its calculations.','深思開始運算。'],
 ['“Forty-two.”','「四十二。」'],
 ['The answer was known. Nobody knew the question. A greater computer would be needed.','答案已經揭曉，卻沒有人知道問題是什麼。於是需要一部更強大的電腦。'],
 ['“Organic life itself shall form part of its operational matrix.”','「有機生命本身將成為其運算系統的一部分。」'],
 ['ANSWER: 42   /   QUESTION: UNKNOWN','答案：42　／　問題：未知'],
] as const;
export function chapterAt(t:number){let n=0;for(let i=1;i<CHAPTERS.length;i++)if(t>=CHAPTERS[i])n=i;return n;}

export function FortyTwo({lang,source,onClose}:{lang:Lang;source:HTMLCanvasElement|null;onClose:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),dialog=useRef<HTMLDivElement>(null),exit=useRef<HTMLButtonElement>(null);
 const time=useRef(0),paused=useRef(false),closing=useRef(false),done=useRef(false),spin=useRef<Q>([0,0,0,1]),drag=useRef<{id:number;x:number;y:number}|null>(null),callback=useRef(onClose);callback.current=onClose;
 const [chapter,setChapter]=useState(0),[revealed,setRevealed]=useState(false),[stopped,setStopped]=useState(false),[year,setYear]=useState(0),[exiting,setExiting]=useState(false);
 const t=(en:string,zh:string)=>lang==='zh'?zh:en;
 const close=()=>{if(closing.current)return;closing.current=true;paused.current=false;setExiting(true);};
 const seek=(value:number)=>{if(closing.current)return;time.current=value;setChapter(chapterAt(value));if(value<STORY_END)spin.current=[0,0,0,1];};
 useLayoutEffect(()=>{
  const c=canvas.current,scene=dialog.current;if(!c||!scene||!source){callback.current();return;}
  const ctx=c.getContext('2d');if(!ctx){callback.current();return;}const host:HTMLElement=scene;
  const root=document.documentElement,old=canvasBallState(source),saved=normalized(old.q),surface=readSurface(source);
  const sr=source.getBoundingClientRect(),originalR=Number(source.dataset.ballDiameter)/2||Math.min(sr.width,sr.height)*.48;
  const fallback:AsciiSurface={radius:originalR,size:Math.max(5,originalR*.04),cellWidth:Math.max(5,originalR*.04)*.61,cells:[],font};
  const material=surface??fallback,answer:AsciiSurface={...material,hasFortune:true,instrument:false,window:{text:'42',lang:'en',instrument:false,reveal:1,font:material.font}};
  const original=document.createElement('canvas');original.width=source.width;original.height=source.height;original.getContext('2d')?.drawImage(unmaskedBall(source),0,0);
  const assembly=captureSceneAssembly(scene),lease=borrowRouteBuilders('in'),origins=agents.map(a=>lease.position(a));
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0,last=0,lastChapter=-1,lastYear=-1,lastRevealed=false;
  function draw(now:number){
   if(!c||!ctx||!source)return;raf=requestAnimationFrame(draw);
   if(document.hidden){last=0;return;}
   const dt=Math.min(.05,last?(now-last)/1000:0);last=now;
   if(closing.current)time.current=Math.max(0,time.current-dt*(time.current>1.6?15+time.current*.9:4.5));
   else if(!paused.current)time.current=Math.min(STORY_END,time.current+dt);
   const s=time.current,stage=chapterAt(s);const showAnswer=s>=1.6||motion.matches;if(showAnswer!==lastRevealed){lastRevealed=showAnswer;setRevealed(showAnswer);}if(stage!==lastChapter){lastChapter=stage;setChapter(stage);}
   if(stage===3){const y=Math.min(7500000,Math.floor(7500000*Math.pow(clamp((s-16)/9),4)/100)*100);if(y!==lastYear){lastYear=y;setYear(y);}}
   if(s>=STORY_END&&!done.current){done.current=true;discover('forty-two');}
   if(s>=STORY_END&&!paused.current&&!motion.matches&&!drag.current)spin.current=normalized(mul(rotation(0,1,0,dt*.12),spin.current));
   const rect=c.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
   const dpr=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
   const css=getComputedStyle(root),ink=css.getPropertyValue('--ink').trim(),accent=css.getPropertyValue('--accent').trim();
   const current=source.getBoundingClientRect(),homeX=current.left+(Number(source.dataset.ballCenterX)||current.width/2)-rect.left,homeY=current.top+(Number(source.dataset.ballCenterY)||current.height/2)-rect.top;
   const visual=motion.matches?(stage===0?1.6:stage===1?10.9:stage===2?15.9:stage===3?24.9:stage===4?29.9:stage===5?35.9:stage===6?47.9:48):s;
   const approach=ease(visual/1.6),x=mix(homeX,w/2,approach),y=mix(homeY,h*.43,approach),r=mix(originalR,Math.min(w*.31,h*.28),approach);
   assembly.update(1-ease(s/1.1),1);host.dataset.settled=String(s>=1.1);
   const split=ease((visual-3.5)/4),build=ease((visual-5)/5.5),earth=ease((visual-36)/11.5);
   const closingShell=1-ease((visual-36)/8),spread=split*closingShell*Math.min(r*.8,Math.max(0,(w/2-r-8)));
   const vertical=w<r*4.5,dy=vertical?split*closingShell*Math.min(r*.55,Math.max(0,y-r-15)):0,dx=vertical?0:spread;
   if(s===0){
    ctx.drawImage(original,current.left-rect.left,current.top-rect.top,current.width,current.height);
   }else if(visual<3.5){
    const pose=storyPose(saved,visual);drawTransitionSphere(ctx,visual<1.3?material:answer,pose,x,y,r,1,ink,accent,0,w,h);
   }else{
    if(visual<48){
     for(const side of [-1,1]){
      ctx.save();ctx.beginPath();
      if(vertical)ctx.rect(0,side<0?0:y+dy,w,side<0?Math.max(0,y-dy):h-y-dy);
      else ctx.rect(side<0?0:x+dx,0,side<0?Math.max(0,x-dx):w-x-dx,h);
      ctx.clip();if(visual>=36){const cutoff=y-r+2*r*earth;ctx.beginPath();ctx.rect(0,cutoff,w,Math.max(0,h-cutoff));ctx.clip();}drawTransitionSphere(ctx,answer,back,x+side*dx,y+side*dy,r,1,ink,accent,0,w,h);ctx.restore();
     }
    }
    const shrink=1-ease((visual-36)/5);
    if(shrink>.01)machine(ctx,x,y,r*.77*shrink,visual,build,ink,accent,material.font);
    if(visual>=30){
     const p=visual<36?0:earth,planetR=r*mix(.12,1,ease((visual-30)/6)),planetY=y+mix(r*.82,0,ease((visual-30)/6));
     // The original spherical boundary closes around the geographic material.
     const planetQ=normalized(mul(spin.current,rotation(0,1,0,-.65+Math.max(0,Math.min(visual,48)-36)*.075)));
     ctx.save();if(visual>=36&&visual<48){ctx.beginPath();ctx.rect(0,0,w,Math.max(0,y-r+2*r*earth));ctx.clip();}globe(ctx,x,planetY,planetR,planetQ,p,ink,accent,material.font);ctx.restore();
    }
   }
   const working=visual>=3.5&&visual<11||visual>=36&&visual<48;
   agents.forEach((agent,i)=>{
    const angle=(i/4)*Math.PI*2+.7,dist=r*(working?.85:1.13);
    const a=working?ease((visual<11?visual-3.5:visual-36)/1.5):0;
    const to={x:rect.left+x+Math.cos(angle)*dist,y:rect.top+y+Math.sin(angle)*dist};
    const home=origins[i],p=ease(s/2);
    lease.move(agent,{x:mix(home.x,to.x,p),y:mix(home.y,to.y,p)},working&&a>.1?'carry':'travel',working||s>1);
   });
   c.dataset.storyTime=s.toFixed(2);c.dataset.storyChapter=String(stage);c.dataset.windowPose=storyPose(saved,visual).join(',');
   c.dataset.answer=visual>=1.6&&visual<3.5?'42':'';c.dataset.earthReady=String(s>=STORY_END);
   if(closing.current&&(s===0||motion.matches)){
    cancelAnimationFrame(raf);const holder=source.closest<HTMLElement>('.persistent-ball'),r=source.getBoundingClientRect();
    prepareBallReturn(source,holder?.dataset.background==='true'?protectedRects(false,true).map(b=>({x:b.left-r.left-3,y:b.top-r.top-2,width:b.width+6,height:b.height+4})):[]);
    callback.current();
   }
  }
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}};
  window.addEventListener('keydown',key,true);window.addEventListener('portfolio-scene-close',close);
  draw(performance.now());exit.current?.focus({preventScroll:true});
  return()=>{cancelAnimationFrame(raf);window.removeEventListener('keydown',key,true);window.removeEventListener('portfolio-scene-close',close);lease.release();assembly.restore();};
 },[]);
 const narration=chapter===0&&!revealed?'':lines[chapter][lang==='zh'?1:0];
 return <div ref={dialog} className="secret-scene forty-two-scene" role="dialog" aria-modal="true" aria-label={t('42: The Ultimate Question','42：終極問題')}>
  <canvas ref={canvas} className="forty-two-canvas" tabIndex={0} aria-label={t('ASCII oracle, Deep Thought and interactive Earth','ASCII 八號球、深思及互動地球')}
   onPointerDown={e=>{if(time.current<STORY_END||closing.current)return;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);}}
   onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;spin.current=normalized(mul(rotation(0,1,0,(e.clientX-d.x)*.009),mul(rotation(1,0,0,(e.clientY-d.y)*.009),spin.current)));drag.current={id:d.id,x:e.clientX,y:e.clientY};}}
   onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}
   onKeyDown={e=>{if(time.current<STORY_END||closing.current||!e.key.startsWith('Arrow'))return;e.preventDefault();spin.current=normalized(mul(e.key==='ArrowLeft'||e.key==='ArrowRight'?rotation(0,1,0,e.key==='ArrowLeft'?-.12:.12):rotation(1,0,0,e.key==='ArrowUp'?-.12:.12),spin.current));}}/>
  <div className="scene-bar"><span>42 / {t('The Ultimate Question','終極問題')}</span><button ref={exit} onClick={close} disabled={exiting}>[esc]</button></div>
  <div className="forty-two-narrative" aria-live="polite">
   <div className="forty-two-chapter">{String(chapter).padStart(2,'0')} / 07{chapter===3&&<span aria-hidden="true"> · {year.toLocaleString('en-US')} {t('years','年')}</span>}</div>
   <p><span className="prompt">eric@local &gt; </span>{exiting?t('Restoring the oracle…','正在復原八號球…'):narration}</p>
   {chapter===0&&revealed&&<p className="muted">{t('But what was the question?','但問題是什麼？')}</p>}
   {chapter===7&&<p>{t('Its name was Earth.','它的名字是地球。')}</p>}
   {chapter===7&&<p className="muted">{t('Perhaps computation is happening all around us. Drag or use the arrow keys to explore Earth.','也許運算無處不在。拖曳或使用方向鍵探索地球。')}</p>}
  </div>
  <div className="scene-controls"><button disabled={exiting} aria-pressed={stopped} onClick={()=>{paused.current=!paused.current;setStopped(paused.current);}}>{stopped?t('[resume]','[繼續]'):t('[pause]','[暫停]')}</button><button disabled={exiting||chapter===7} onClick={()=>seek(CHAPTERS[Math.min(7,chapter+1)])}>{t('[next]','[下一幕]')}</button><button disabled={exiting} onClick={()=>seek(0)}>{t('[replay]','[重播]')}</button><a href="#/writing/.answer" onClick={e=>{e.preventDefault();location.hash=e.currentTarget.hash;close();}}>0x2A ↗</a></div>
  <p className="scene-note">{t('A tribute to Douglas Adams, The Hitchhiker’s Guide to the Galaxy (1979). Authored animation; Earth map: Natural Earth.','致敬 Douglas Adams《銀河便車指南》（1979）。預寫敘事動畫；地圖資料：Natural Earth。')}</p>
 </div>;
}
