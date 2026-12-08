// A deliberately local, authored story, not an AI inference session.
//
// One physical oracle carries the whole story. Its shell is two real bowls: they
// slide apart and swing open (the same exploded view as `disassemble`), Deep
// Thought was sealed inside all along, the bowls close again, and only then does
// the closed ball slowly turn into Earth, starting from its own answer window.
// Every object has one pose that the visitor can turn at any time.
import {useLayoutEffect,useRef,useState} from 'react';
import {back,normalized,slerp,roll,inverseMatrix,applyMatrix,forwardRotate,rotation,mul,identity,type Q} from './ball-geometry.js';
import {readSurface,type AsciiSurface} from './ascii-snapshot.js';
import {sampleBallMaterial,windowGlyph,drawBallWindow} from './ball-material.js';
import {canvasBallState} from './ball-state.js';
import {unmaskedBall,prepareBallReturn} from './ball-composite.js';
import {protectedRects} from './trace-protection.js';
import {discover} from './visitor-memory.js';
import {captureSceneAssembly} from './route-assembly.js';
import {makeBowls,keepForBowl,castShell,newShellHit,bowlSwing,bowlFacing,VERTICAL_SPREAD,type Layout} from './open-ball.js';
import {shellSeamNormal,readableSeamPose,prefersVerticalOpening,SHELL_SEAM_WIDTH} from './ball-geometry.js';

type Lang='en'|'zh';
type Vec=[number,number,number];
const clamp=(n:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*t*(t*(t*6-15)+10);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const STORY_END=48;
export const CHAPTERS=[0,3.5,11,16,25,30,36,48] as const;
// Timeline of the one object. The bowls open 3.5 to 7.7 s, stay open while the
// machine thinks, and are shut by 35 s. Earth begins one second later.
export const OPEN_AT=3.5,OPEN_FOR=4.2,CLOSE_AT=30,CLOSE_FOR=5,EARTH_AT=36,EARTH_FOR=10.5;
export function storyPose(saved:Q,time:number){return slerp(saved,back,ease(time/1.6));}
/** 0 sealed, 1 fully opened. The bowls are sealed again before the Earth begins. */
export function openAt(t:number){return ease((t-OPEN_AT)/OPEN_FOR)*(1-ease((t-CLOSE_AT)/CLOSE_FOR));}
/** How much of the closed ball has become Earth. */
export function earthAt(t:number){return ease((t-EARTH_AT)/EARTH_FOR);}
const font='"Geist Mono", "SFMono-Regular", Consolas, monospace';
const faceQ=rotation(0,1,0,Math.PI);
const DEG=Math.PI/180;
/** Width, in radians, of the ring of digits that carries the ball into Earth. */
const BAND=.3;

// Natural Earth low-resolution country polygons, unioned and sampled at the
// centers of a 5-degree lon/lat grid (72 x 36, north to south, west to east).
// Public domain: https://www.naturalearthdata.com/about/terms-of-use/
const landBits=Uint8Array.from(atob('AAAAAAAAAAAAAAAfHwAAAAAAAAgz/wGAAAAAAB64fwACL/yAn//WeAHz////H//aIAf////+DH+HABL///8YAD//gDf///+QAA/+AB////+AAB/8ADrN//yAAB/4ADD9//QAAAfwAD6f//AAAAeQAH/9//AAAAEAAH/vP+AAAADAAH/+GYAAAAAAAH/4EMAAAAAPAH/8AAgAAAAPwAP4ALAAAAAP4APwAKEAAAAP+AHwAGCAAAAH8AHwAAKAAAAD8AP0AA+AAAAD8AHkAB/AAAADwAHgAB/gAAADwADAABnAAAAHgAAAAADAAAAGAAAAAABCAAAGAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAADD/+AAAABAH/////8D//4A//////4B///f//////4////////////'),c=>c.charCodeAt(0));
export function isLand(lon:number,lat:number){
 const col=Math.min(71,Math.floor((((lon+180)%360+360)%360)/5)),row=Math.min(35,Math.max(0,Math.floor((90-lat)/5)));
 const bit=row*72+col;return !!(landBits[bit>>3]&(128>>(bit%8)));
}
const cities=[[121.56,25.04],[139.69,35.68],[-74.01,40.71],[-.13,51.51],[2.35,48.86],[77.21,28.61],[31.24,30.04],[-46.63,-23.55],[151.21,-33.87],[-118.24,34.05],[103.82,1.35]];
/** Where Taipei faces the viewer once the Earth has finished turning. */
const FINAL_LON=121.5;

// Deep Thought: a stepped monolith with a lit eye slit, written with y up and
// flipped into the screen's y-down world. It fits inside the closed shell
// (corner radius 1.23 x MACHINE_SCALE < 1), so it was never added, only uncovered.
type Part={center:Vec;half:Vec;tilt:number;lit?:boolean;vents?:boolean};
const MACHINE_SCALE=.72;
const parts:Part[]=[
 {center:[0,-.90,0],half:[.62,.07,.46],tilt:0},
 {center:[0,-.76,0],half:[.50,.07,.37],tilt:0},
 {center:[0,-.40,0],half:[.38,.29,.28],tilt:0,vents:true},
 {center:[0,-.34,.30],half:[.29,.12,.07],tilt:0,vents:true},
 {center:[0,-.30,.375],half:[.25,.035,.008],tilt:0,lit:true},
 {center:[0,0,0],half:[.60,.08,.34],tilt:0},
 {center:[-.50,.17,.05],half:[.09,.20,.13],tilt:-.2},
 {center:[.50,.17,.05],half:[.09,.20,.13],tilt:.2},
 {center:[0,.40,0],half:[.46,.22,.34],tilt:0,vents:true},
 {center:[0,.42,.345],half:[.34,.045,.01],tilt:0,lit:true},
 {center:[0,.70,0],half:[.60,.10,.42],tilt:0},
 {center:[0,.88,0],half:[.40,.08,.30],tilt:0},
];
const partCos=parts.map(p=>Math.cos(p.tilt)),partSin=parts.map(p=>Math.sin(p.tilt));
type BoxHit={t:number;n:Vec;lp:Vec;part:number};
const hit:BoxHit={t:Infinity,n:[0,0,0],lp:[0,0,0],part:-1};
/** Nearest box along the ray o + t d (model space); the result is left in `hit`. */
const lo:Vec=[0,0,0],ld:Vec=[0,0,0];
function castMachine(o:Vec,d:Vec){
 hit.t=Infinity;hit.part=-1;
 for(let i=0;i<parts.length;i++){
  const p=parts[i],c=partCos[i],s=-partSin[i];
  const ox=o[0]-p.center[0],oy=o[1]-p.center[1];
  lo[0]=ox*c-oy*s;lo[1]=ox*s+oy*c;lo[2]=o[2]-p.center[2];
  ld[0]=d[0]*c-d[1]*s;ld[1]=d[0]*s+d[1]*c;ld[2]=d[2];
  let t0=-Infinity,t1=Infinity,axis=-1,miss=false;
  for(let k=0;k<3;k++){
   const h=p.half[k];
   if(Math.abs(ld[k])<1e-9){if(Math.abs(lo[k])>h){miss=true;break;}continue;}
   let a=(-h-lo[k])/ld[k],b=(h-lo[k])/ld[k];if(a>b){const x=a;a=b;b=x;}
   if(a>t0){t0=a;axis=k;}
   if(b<t1)t1=b;
   if(t0>t1){miss=true;break;}
  }
  if(miss||t1<0||axis<0||t0>=hit.t)continue;
  const nl=ld[axis]>0?-1:1,n0=axis===0?nl:0,n1=axis===1?nl:0,rc=partCos[i],rs=partSin[i];
  hit.t=t0;hit.part=i;
  hit.lp[0]=lo[0]+ld[0]*t0;hit.lp[1]=lo[1]+ld[1]*t0;hit.lp[2]=lo[2]+ld[2]*t0;
  hit.n[0]=n0*rc-n1*rs;hit.n[1]=n0*rs+n1*rc;hit.n[2]=axis===2?nl:0;
 }
 return hit.part>=0;
}

const ramp='.:;-=+*#%@';
const inner='.:-=+*';
/** Glyph for the closed ball turned Earth: land, ocean, ice, drifting cloud and city lights. */
function earthGlyph(lat:number,lon:number,light:number,progress:number,drift:number){
 const land=isLand(lon,lat),cloud=progress>.55&&Math.sin(lon*.11+Math.sin(lat*.15)*2+drift)+Math.cos(lat*.19-lon*.07-drift*.6)>1.67;
 const city=progress>.8&&land&&light<.40&&cities.some(([lo,la])=>Math.hypot((lon-lo)*Math.cos(lat*Math.PI/180),lat-la)<3);
 const ice=Math.abs(lat)>76;
 return {glyph:city?'*':cloud||ice?'+':land?ramp[Math.min(9,Math.floor(4+light*5))]:'.:~-'[Math.min(3,Math.floor(light*4))],accent:land||city,alpha:city?1:mix(.38,.98,light)};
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

/** While leaving, the clock runs backward but skips stretches where nothing changes:
 * the Earth un-turns, the open bowls close, the ball flies home. */
export function exitStep(t:number,dt:number,cap:number){
 if(t>EARTH_AT)return Math.max(EARTH_AT,t-dt*14);
 const opened=OPEN_AT+OPEN_FOR;
 if(t>opened)return cap>0?opened:Math.min(t,OPEN_AT);
 if(t>OPEN_AT)return cap>0?Math.max(OPEN_AT,t-dt*8):OPEN_AT;
 if(t>1.6)return Math.max(1.6,t-dt*9);
 return Math.max(0,t-dt*4.5);
}

type Body={q:Q;vel:Vec};
type Target='oracle'|'machine'|'earth';
const MACHINE_START:Q=normalized(mul(rotation(1,0,0,.14),rotation(0,1,0,.5)));
const newShell=():Body=>({q:identity,vel:[0,0,0]});
const newMachine=():Body=>({q:MACHINE_START,vel:[0,0,0]});
/** Free rotation with a little weight: a released drag coasts and stops. */
function coast(b:Body,dt:number,held:boolean){
 const decay=Math.exp(-dt*(held?14:2.4)),v=b.vel;v[0]*=decay;v[1]*=decay;v[2]*=decay;
 const speed=Math.hypot(v[0],v[1],v[2]);if(speed<.02){v[0]=v[1]=v[2]=0;return;}
 b.q=normalized(mul(rotation(v[0]/speed,v[1]/speed,v[2]/speed,speed*dt),b.q));
}
const names:Record<Target,[string,string]>={oracle:['the oracle','八號球'],machine:['Deep Thought','深思'],earth:['Earth','地球']};

export function FortyTwo({lang,source,onClose}:{lang:Lang;source:HTMLCanvasElement|null;onClose:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),dialog=useRef<HTMLDivElement>(null),exit=useRef<HTMLButtonElement>(null);
 const time=useRef(0),seekTo=useRef<number|null>(null),paused=useRef(false),closing=useRef(false),done=useRef(false),cap=useRef<number|null>(null),extraTurn=useRef(0);
 const shell=useRef<Body>(newShell()),machine=useRef<Body>(newMachine()),drag=useRef<{id:number;x:number;y:number;at:number}|null>(null),geo=useRef({R:100,open:0,earth:0}),callback=useRef(onClose);callback.current=onClose;
 const [chapter,setChapter]=useState(0),[revealed,setRevealed]=useState(false),[stopped,setStopped]=useState(false),[year,setYear]=useState(0),[exiting,setExiting]=useState(false),[target,setTarget]=useState<Target>('oracle');
 const t=(en:string,zh:string)=>lang==='zh'?zh:en;
 const close=()=>{if(closing.current)return;closing.current=true;seekTo.current=null;paused.current=false;drag.current=null;setExiting(true);};
 // Replay restarts. [next] runs the clock forward fast, so the ball visibly opens, closes or turns instead of snapping.
 const seek=(value:number)=>{if(closing.current)return;if(value===0){seekTo.current=null;time.current=0;setChapter(0);shell.current=newShell();machine.current=newMachine();extraTurn.current=0;}else seekTo.current=value;};
 const next=()=>seek(CHAPTERS[Math.min(7,chapterAt(seekTo.current??time.current)+1)]);
 /** What a turn moves: the sealed ball, whatever is inside the open ball, or the Earth. Never two things at once. */
 const turnTarget=():Target=>geo.current.open>.02?'machine':geo.current.earth>.02?'earth':'oracle';
 const turn=(dx:number,dy:number,seconds:number)=>{
  if(closing.current||!(dx||dy))return;
  const body=turnTarget()==='machine'?machine.current:shell.current,radius=geo.current.R*(body===machine.current?MACHINE_SCALE:1),len=Math.hypot(dx,dy);
  body.q=roll(body.q,dx/radius,dy/radius);
  // angular velocity of the surface under the finger, smoothed, so a release can coast
  const w=len/radius/Math.max(.008,seconds),axis:Vec=[-dy/len,dx/len,0];
  for(let k=0;k<3;k++)body.vel[k]=body.vel[k]*.45+axis[k]*w*.55;
  const speed=Math.hypot(...body.vel);if(speed>9)for(let k=0;k<3;k++)body.vel[k]*=9/speed;
 };
 useLayoutEffect(()=>{
  const c=canvas.current,scene=dialog.current;if(!c||!scene||!source){callback.current();return;}
  const ctx=c.getContext('2d');if(!ctx){callback.current();return;}const host:HTMLElement=scene;
  const root=document.documentElement,old=canvasBallState(source),saved=normalized(old.q),surface=readSurface(source);
  const sr=source.getBoundingClientRect(),originalR=Number(source.dataset.ballDiameter)/2||Math.min(sr.width,sr.height)*.48;
  const fallback:AsciiSurface={radius:originalR,size:Math.max(5,originalR*.04),cellWidth:Math.max(5,originalR*.04)*.61,cells:[],font};
  const material=surface??fallback,answer:AsciiSurface={...material,hasFortune:true,instrument:false,window:{text:'42',lang:'en',instrument:false,reveal:1,font:material.font}};
  const original=document.createElement('canvas');original.width=source.width;original.height=source.height;original.getContext('2d')?.drawImage(unmaskedBall(source),0,0);
  const assembly=captureSceneAssembly(scene);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const bar=scene.querySelector<HTMLElement>('.scene-bar'),narrative=scene.querySelector<HTMLElement>('.forty-two-narrative');
  const v:number[]=[0,0,0],mo:Vec=[0,0,0],md:Vec=[0,0,0];
  let raf=0,last=0,lastChapter=-1,lastYear=-1,lastRevealed=false,lastTarget:Target|'' ='';
  function draw(now:number){
   if(!c||!ctx||!source)return;raf=requestAnimationFrame(draw);
   if(document.hidden){last=0;return;}
   const dt=Math.min(.05,last?(now-last)/1000:0);last=now;
   if(closing.current){if(cap.current===null)cap.current=Math.min(1,openAt(time.current));time.current=exitStep(time.current,dt,cap.current);}
   else if(seekTo.current!==null){time.current=Math.min(seekTo.current,time.current+dt*(motion.matches?1e3:10));if(time.current>=seekTo.current)seekTo.current=null;}
   else if(!paused.current)time.current=Math.min(STORY_END,time.current+dt);
   const s=time.current,stage=chapterAt(s);const showAnswer=s>=1.6||motion.matches;if(showAnswer!==lastRevealed){lastRevealed=showAnswer;setRevealed(showAnswer);}if(stage!==lastChapter){lastChapter=stage;setChapter(stage);}
   if(stage===3){const y=Math.min(7500000,Math.floor(7500000*Math.pow(clamp((s-16)/9),4)/100)*100);if(y!==lastYear){lastYear=y;setYear(y);}}
   if(s>=STORY_END&&!done.current){done.current=true;discover('forty-two');}
   const rect=c.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
   const dpr=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
   const css=getComputedStyle(root),ink=css.getPropertyValue('--ink').trim(),accent=css.getPropertyValue('--accent').trim();
   const visual=motion.matches?(stage===0?1.6:stage===1?OPEN_AT+OPEN_FOR:stage===2?15.9:stage===3?24.9:stage===4?29.9:stage===5?35.9:stage===6?47.9:48):s;
   const openRaw=openAt(visual),open=closing.current?Math.min(openRaw,cap.current??1):openRaw,conv=earthAt(visual);
   // Layout. A narrow screen splits the ball top and bottom, between the title bar and the narration.
   const top=bar?bar.getBoundingClientRect().bottom-rect.top+8:56,nr=narrative?.getBoundingClientRect();
   const stacked=!!nr&&nr.left<rect.left+w*.5,bottom=stacked?nr!.top-rect.top-6:h*.72;
   const Rend0=Math.max(20,Math.min(w*.31,h*.28,(bottom-top-10)/2.15)),vertical=prefersVerticalOpening(window.innerWidth,window.innerHeight);
   // A vertical opening is the phone reference: bowls .66 radii either side of the centre, so 2R + 2 x .66R = 3.32R of height.
   const Rend=vertical?Math.max(20,Math.min(Rend0,(bottom-top-8)/3.4)):Rend0;
   const current=source.getBoundingClientRect(),homeX=current.left+(Number(source.dataset.ballCenterX)||current.width/2)-rect.left,homeY=current.top+(Number(source.dataset.ballCenterY)||current.height/2)-rect.top;
   const approach=ease(visual/1.6),x=mix(homeX,w/2,approach),R=mix(originalR,Rend,approach);
   const y=mix(homeY,(top+bottom)/2,approach);
   assembly.update(1-ease(s/1.1),1);host.dataset.settled=String(s>=1.1);
   // Bodies. The sealed ball and the machine keep their own poses; only the one that is open to view turns.
   const sb=shell.current,mb=machine.current,held=!!drag.current;
   if(open>0){sb.vel[0]=sb.vel[1]=sb.vel[2]=0;}
   else if(closing.current){sb.q=slerp(sb.q,identity,1-Math.exp(-dt*7));}
   else if(!held&&visual<OPEN_AT){sb.q=slerp(sb.q,identity,1-Math.exp(-dt*(1.1+8*ease((visual-2.2)/1.3))));}
   if(!motion.matches){
    if(open===0)coast(sb,dt,held);else coast(mb,dt,held);
    if(open>0&&!paused.current&&!held&&!closing.current)mb.q=normalized(mul(mb.q,rotation(0,1,0,.3*dt)));
    if(s>=STORY_END&&!paused.current&&!held&&!closing.current)extraTurn.current-=7*dt;
   }
   if(s<STORY_END)extraTurn.current=0;
   const spinW=closing.current?ease(visual/1.6):1;
   const basePose=normalized(mul(spinW<1?slerp(identity,sb.q,spinW):sb.q,storyPose(saved,visual)));
   // Rotate the whole closed ball before a vertical opening; undo the turn after sealing.
   const presentation=ease((visual-2.5)/1)*(1-ease((visual-(CLOSE_AT+CLOSE_FOR))/.9));
   const shellQ=slerp(basePose,readableSeamPose(basePose,vertical),presentation);
   const normal=shellSeamNormal(shellQ),nx=Math.abs(normal[0]),ny=Math.abs(normal[1]);
   // The presentation turn lays the seam across the screen. The "42" stays upright, so the window frame must not turn either: sample it as if the
   // ball were still in the pose before that turn. Only what the seam needs turns; the face the visitor reads does not.
   const upAngle=(q:Q)=>{const f=forwardRotate(q,0,1,0);return Math.atan2(f[0],f[1]);};
   let twist=vertical?upAngle(shellQ)-upAngle(basePose):0;twist-=Math.round(twist/(2*Math.PI))*2*Math.PI;
   const twistCos=Math.cos(twist),twistSin=Math.sin(twist);
   const roomX=nx>1e-6?(w/2-R-8)/nx:Infinity,roomY=ny>1e-6?Math.min(y-top-R-4,bottom-y-R-4)/ny:Infinity;
   const turned=ny>nx,spread=Math.max(0,Math.min(R*(turned?VERTICAL_SPREAD:1.12),roomX,roomY))*open,swing=bowlSwing(open,turned);
   const layout:Layout={radius:R,vertical:turned,spread,swing,reachX:spread*nx,reachY:spread*ny};
   const turnLon=mix(180,FINAL_LON,ease((visual-EARTH_AT)/12))+extraTurn.current;
   const tgt:Target=open>.02?'machine':conv>.02?'earth':'oracle';if(tgt!==lastTarget){lastTarget=tgt;setTarget(tgt);}
   geo.current.R=R;geo.current.open=open;geo.current.earth=conv;
   // The seam exists only while there is a gap. A sealed ball is one object: no seam, no glint, before the Earth begins.
   const rimAlpha=clamp((open-.02)*14);
   if(s===0){
    ctx.drawImage(original,current.left-rect.left,current.top-rect.top,current.width,current.height);
   }else{
    // One lattice for every object in the scene: the ball's own glyph size.
    const tex=visual<1.3?material:answer,size=Math.max(4,Math.min(R*.2,tex.size*R/tex.radius)),cw=size*tex.cellWidth/tex.size,ch=size*1.14;
    const du=spread/R,halves=makeBowls(layout,shellQ);
    const mInv=inverseMatrix(mb.q),ms=MACHINE_SCALE;
    applyMatrix(mInv,0,0,-1,v);md[0]=v[0]/ms;md[1]=-v[1]/ms;md[2]=v[2]/ms;
    const reachX=Math.ceil((R+layout.reachX+2)/cw),reachY=Math.ceil((R+layout.reachY+2)/ch);
    const i0=Math.max(-reachX,Math.floor(-x/cw)),i1=Math.min(reachX,Math.ceil((w-x)/cw)),j0=Math.max(-reachY,Math.floor(-y/ch)),j1=Math.min(reachY,Math.ceil((h-y)/ch));
    const wave=(Math.PI/2+BAND)*Math.min(conv/.88,1)+Math.PI/2*Math.max(0,conv-.88)/.12,RIM=SHELL_SEAM_WIDTH;
    ctx.save();ctx.font='600 '+size+'px '+tex.font;ctx.textAlign='center';ctx.textBaseline='middle';
    let fill='',alpha=-1;
    const put=(g:string,gx:number,gy:number,color:string,a:number)=>{if(g===' ')return;if(color!==fill){fill=color;ctx.fillStyle=color;}if(a!==alpha){alpha=a;ctx.globalAlpha=a;}ctx.fillText(g,gx,gy,cw*1.02);};
    const shellHit=newShellHit();
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
     const X=i*cw/R,Y=j*ch/R,gx=x+i*cw,gy=y+j*ch;
     castShell(halves,X,Y,shellHit);let bz=shellHit.z,kind:number=shellHit.kind;
     const bh=shellHit.bh,bs=shellHit.side,rim=bs<RIM,p0=shellHit.dx,p1=shellHit.dy,p2=shellHit.dz;
     let mz=0;
     if(open>.002&&X*X+Y*Y<.72){
      applyMatrix(mInv,X,Y,2,v);mo[0]=v[0]/ms;mo[1]=-v[1]/ms;mo[2]=v[2]/ms;
      if(castMachine(mo,md)){mz=2-hit.t;if(mz>bz){bz=mz;kind=4;}}
     }
     if(kind===0){
      // exploded-view guide through the centers of both bowls
      if(open>.25&&Math.hypot(nx,ny)>.1&&Math.abs(X*normal[1]-Y*normal[0])/Math.hypot(nx,ny)<Math.min(cw,ch)*.5/R&&Math.abs(X*normal[0]+Y*normal[1])/Math.hypot(nx,ny)<du+1&&(i+j)%2===0)put('.',gx,gy,accent,.34*open);
      continue;
     }
     if(kind===4){
      const part=parts[hit.part],a=hit.n[0],b=-hit.n[1],cc=hit.n[2];
      const nx=mInv[0]*a+mInv[3]*b+mInv[6]*cc,ny=mInv[1]*a+mInv[4]*b+mInv[7]*cc,nz=mInv[2]*a+mInv[5]*b+mInv[8]*cc;
      const shine=clamp(.44+nz*.29-nx*.22-ny*.23),lp=hit.lp,my=part.center[1]+lp[1];
      let glyph=ramp[clamp(Math.floor((1-shine)*13)+1,0,9)],color=ink,al=.9;
      const edges=(Math.abs(lp[0])>part.half[0]-.02?1:0)+(Math.abs(lp[1])>part.half[1]-.02?1:0)+(Math.abs(lp[2])>part.half[2]-.02?1:0);
      if(edges>=2){glyph='#';al=1;}
      else if(part.vents&&Math.abs(hit.n[2])>.5&&Math.floor((lp[1]+4)*13)%2===0){glyph='-';al=.8;}
      if(part.lit){
       color=accent;al=.7+.3*Math.sin(visual*3);glyph=stage===4?'42'[Math.abs(Math.floor(lp[0]*16))%2]:'=';
      }else if(visual>=16&&visual<25){
       const key=(Math.floor(lp[0]*38)*17+Math.floor(lp[1]*38)*31+hit.part*7+Math.floor(visual*13))%23;
       if(key===0){glyph='01'[Math.abs(Math.floor(lp[0]*38)+hit.part)%2];color=accent;al=1;}
       else if(Math.abs(my-Math.sin((visual-16)*1.3)*.85)<.035){glyph='=';color=accent;al=.9;}
      }
      put(glyph,gx,gy,color,al);continue;
     }
     const H=halves[bh];
     if(rim&&rimAlpha>.01){put('=',gx,gy,accent,rimAlpha*.8);continue;}
     applyMatrix(H.invBody,p0,p1,p2,v);
     if(kind===2){
      // inside of a bowl: a ribbed mold with a lip, dense enough to read as a real wall at any cell size
      const light=clamp(.38-p2*.40+p0*.24+p1*.30),lat=Math.asin(clamp(v[0],-1,1))/DEG/15,lon=Math.atan2(v[1],v[2])/DEG/30;
      if(bs<.16)put('=',gx,gy,ink,.78);
      else if(Math.abs(lat-Math.round(lat))<.07)put(layout.vertical?'-':'|',gx,gy,ink,.9);
      else if(Math.abs(lon-Math.round(lon))<.05)put(layout.vertical?'|':'-',gx,gy,ink,.8);
      else put(inner[Math.min(5,Math.round((1-light)*5))],gx,gy,ink,.78);
      continue;
     }
     // outer surface of a bowl: the ball itself, or the world it is turning into
     if(conv>0){
      const ang=Math.acos(clamp(-v[2],-1,1)),e=(wave-ang)/BAND;
      if(e>=1){
       const lat=Math.asin(clamp(-v[1],-1,1))/DEG,lon=Math.atan2(-v[0],-v[2])/DEG+turnLon;
       const g=earthGlyph(lat,lon,clamp(.42+p2*.52-p0*.62),conv,visual*.12);
       put(g.glyph,gx,gy,g.accent?accent:ink,g.alpha);continue;
      }
      if(e>0){if((i*7+j*13+Math.floor(visual*20))%3)put('01'[(i+j)&1],gx,gy,accent,.5+.5*e);continue;}
     }
     const m=twist?sampleBallMaterial(p0,p1,p2,v[0]*twistCos-v[1]*twistSin,v[0]*twistSin+v[1]*twistCos,v[2],0):sampleBallMaterial(p0,p1,p2,v[0],v[1],v[2],0);
     const glyph=m.windowFace?windowGlyph(m,!!tex.instrument,!!tex.hasFortune):m.glyph;
     put(glyph,gx,gy,m.windowFace?accent:ink,m.windowFace?(m.rim?.60:m.triangleEdge?.58:.26):m.alpha);
    }
    ctx.restore();
    // The answer window's text lives on the shell, so each bowl carries its own half of it.
    // A vertical opening keeps the answer upright and whole: "42" is read horizontally from the first turn to the last. It stays where the window
    // is on the ball and rides up with the upper bowl, half a radius above that bowl's centre (the phone reference).
    if(tex.window&&vertical){
     const wp=forwardRotate(shellQ,0,0,-1),fade=clamp(wp[2]*2,0,1)*(1-clamp(conv*6));
     ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
     drawBallWindow(ctx,tex.window,faceQ,x+wp[0]*R,y+wp[1]*R-open*(spread+.5*R),R,accent,1,1,fade,undefined,true);ctx.restore();
    }else if(tex.window)for(const H of halves){
     ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
     drawBallWindow(ctx,tex.window,H.wq,x+H.ux*R,y+H.uy*R,R,accent,1,1,1,(u,vv,depth)=>{
      if(conv>0&&Math.acos(depth)<wave)return false;
      return keepForBowl(layout,H,shellQ)(u,vv,depth);
     },vertical);ctx.restore();
    }
   }
   c.dataset.ball=[x,y,R,spread,top,bottom,w,h,layout.vertical?'y':'x'].join(',');c.dataset.bowlFacing=bowlFacing(makeBowls(layout,shellQ));
   c.dataset.storyTime=s.toFixed(2);c.dataset.storyChapter=String(stage);c.dataset.open=open.toFixed(3);c.dataset.earth=conv.toFixed(3);c.dataset.spinTarget=tgt;
   c.dataset.seamNormal=normal.map(n=>n.toFixed(6)).join(',');c.dataset.shellPose=shellQ.map(n=>n.toFixed(3)).join(',');c.dataset.machinePose=mb.q.map(n=>n.toFixed(3)).join(',');
   c.dataset.answer=visual>=1.6&&visual<OPEN_AT?'42':'';c.dataset.earthReady=String(s>=STORY_END);
   if(closing.current&&(s===0||motion.matches)){
    cancelAnimationFrame(raf);const holder=source.closest<HTMLElement>('.persistent-ball'),r=source.getBoundingClientRect();
    prepareBallReturn(source,holder?.dataset.background==='true'?protectedRects(false,true).map(b=>({x:b.left-r.left-3,y:b.top-r.top-2,width:b.width+6,height:b.height+4})):[]);
    callback.current();
   }
  }
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}};
  window.addEventListener('keydown',key,true);window.addEventListener('portfolio-scene-close',close);
  draw(performance.now());exit.current?.focus({preventScroll:true});
  return()=>{cancelAnimationFrame(raf);window.removeEventListener('keydown',key,true);window.removeEventListener('portfolio-scene-close',close);assembly.restore();};
 },[]);
 const narration=chapter===0&&!revealed?'':lines[chapter][lang==='zh'?1:0];
 const name=names[target][lang==='zh'?1:0];
 return <div ref={dialog} className="secret-scene forty-two-scene" role="dialog" aria-modal="true" aria-label={t('42: The Ultimate Question','42：終極問題')}>
  <canvas ref={canvas} className="forty-two-canvas" tabIndex={0} aria-label={t('Drag or use the arrow keys to turn '+name,'拖曳或使用方向鍵轉動'+name)}
   onPointerDown={e=>{if(closing.current||!e.isPrimary||e.button!==0)return;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,at:e.timeStamp};e.currentTarget.setPointerCapture(e.pointerId);}}
   onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;turn(e.clientX-d.x,e.clientY-d.y,(e.timeStamp-d.at)/1000);drag.current={id:d.id,x:e.clientX,y:e.clientY,at:e.timeStamp};}}
   onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}
   onKeyDown={e=>{if(closing.current||!e.key.startsWith('Arrow'))return;e.preventDefault();const k=.12*(turnTarget()==='machine'?MACHINE_SCALE:1)*geo.current.R;turn(e.key==='ArrowLeft'?-k:e.key==='ArrowRight'?k:0,e.key==='ArrowUp'?-k:e.key==='ArrowDown'?k:0,.35);}}/>
  <div className="scene-bar"><span>42<span className="scene-title-long"> / {t('The Ultimate Question','終極問題')}</span></span><button ref={exit} onClick={close} disabled={exiting}>[esc]</button></div>
  <div className="forty-two-narrative" aria-live="polite">
   <div className="forty-two-chapter">{String(chapter).padStart(2,'0')} / 07{chapter===3&&<span aria-hidden="true"> · {year.toLocaleString('en-US')} {t('years','年')}</span>}{!exiting&&<span aria-hidden="true"> · {t('drag to turn ','拖曳轉動')}{name}</span>}</div>
   <p><span className="prompt">eric@local &gt; </span>{exiting?t('Restoring the oracle…','正在復原八號球…'):narration}</p>
   {chapter===0&&revealed&&<p className="muted">{t('But what was the question?','但問題是什麼？')}</p>}
   {chapter===7&&<p>{t('Its name was Earth.','它的名字是地球。')}</p>}
   {chapter===7&&<p className="muted">{t('Perhaps computation is happening all around us. Drag or use the arrow keys to explore Earth.','也許運算無處不在。拖曳或使用方向鍵探索地球。')}</p>}
  </div>
  <div className="scene-controls"><button disabled={exiting} aria-pressed={stopped} onClick={()=>{paused.current=!paused.current;setStopped(paused.current);}}>{stopped?t('[resume]','[繼續]'):t('[pause]','[暫停]')}</button><button disabled={exiting||chapter===7} onClick={next}>{t('[next]','[下一幕]')}</button><button disabled={exiting} onClick={()=>seek(0)}>{t('[replay]','[重播]')}</button></div>
  <p className="scene-note">{t('A tribute to Douglas Adams, The Hitchhiker’s Guide to the Galaxy (1979). Authored animation; Earth map: Natural Earth.','致敬 Douglas Adams《銀河便車指南》（1979）。預寫敘事動畫；地圖資料：Natural Earth。')}</p>
 </div>;
}

