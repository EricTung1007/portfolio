
import {useLayoutEffect,useRef,useState} from 'react';
import {readSurface,drawSurface,drawTransitionSphere,type AsciiSurface} from './ascii-snapshot.js';
import {canvasBallState} from './ball-state.js';
import {normalized,roll,forwardRotate,slerp,steadyProgress,alignAtSpeed,shellSeamNormal,seamPresentationPose,prefersVerticalOpening,type Q} from './ball-geometry.js';
import {prepareBallReturn,unmaskedBall} from './ball-composite.js';
import {makeBowls,castShell,newShellHit,shellGlyph,keepForBowl,bowlSwing,bowlFacing,type Layout} from './open-ball.js';
import {drawBallWindow} from './ball-material.js';
import {prepareSculpture,sculptureFor} from './topic-objects.js';
import {projectResearchSculpture,researchSparks,type SculptureCell} from './research-sculpture.js';
import {protectedRects} from './trace-protection.js';
import {captureSceneAssembly} from './route-assembly.js';
import {borrowRouteBuilders} from './build-agents.js';
import {gravityModes,gravityLabel,type GravityMode} from './gravity-mode.js';
import {getPosts} from './posts.js';
import {topicMatches} from './research-topic.js';
import {clamp,mix,ease,COURT,newPong,pongStep,newPendulum,pendulumStep,energy,newMinerva,minervaStep,newOuroboros,ouroStep,stages,phases,type MachineScene,type Minerva,type Ouroboros} from './oracle-machine-engine.js';
type Lang='en'|'zh';
type Vec=[number,number,number];
type Dot={v:Vec;g:string;alpha:number;hot?:boolean;size?:number;core?:boolean};
const TAU=Math.PI*2;
const font='"Geist Mono", "SFMono-Regular", Consolas, monospace';
const agents=['profile','eng','care','research'] as const;
const titles:Record<MachineScene,[string,string]>={pong:['PONG / 8','PONG / 八號球'],pendulum:['PENDULUM / g','單擺 / g'],minerva:["MINERVA'S DEN / THE THINKER",'密涅瓦之巢 / 思考機械'],ouroboros:['OUROBOROS / EXPERIMENTAL LOOP','銜尾蛇 / 自主實驗循環']};
function ring(a:number,r:number,tilt:number,twist:number):Vec{const x=Math.cos(a)*r,y=Math.sin(a)*r;return [x*Math.cos(twist)-y*Math.cos(tilt)*Math.sin(twist),x*Math.sin(twist)+y*Math.cos(tilt)*Math.cos(twist),y*Math.sin(tilt)];}
function line(a:Vec,b:Vec,n:number,g='·',alpha=.42):Dot[]{return Array.from({length:n},(_,i)=>({v:[mix(a[0],b[0],i/Math.max(1,n-1)),mix(a[1],b[1],i/Math.max(1,n-1)),mix(a[2],b[2],i/Math.max(1,n-1))],g,alpha}));}
const orbitPoint=(stage:number,lane:number,phase=0)=>ring(stage/7*TAU+phase,.48+lane*.105,.45+lane*.34,lane*.61);
function minervaDots(m:Minerva):Dot[]{
 const out:Dot[]=[],t=m.clock;
 // Twelve physically distinct bus rings, carrier heads, paired rails and gates.
 for(let j=0;j<12;j++){
  const r=.55+j*.029,tilt=.25+j*.225,twist=j*.73+t*.025*(j%2?1:-1);
  for(let k=0;k<112;k++){const a=k/112*TAU+t*(j%2?-.19:.21)*(1+j*.12);
   out.push({v:ring(a,r,tilt,twist),g:k%14===0?'╬':k%7===0?'┼':'·',alpha:k%14===0?.85:.38,hot:k%14===0});
   if(k%4===0){out.push({v:ring(a,r+.019,tilt,twist),g:'=',alpha:.45});out.push({v:ring(a,r-.019,tilt,twist),g:'-',alpha:.32});}
  }
 }
 for(let j=0;j<4;j++)for(let k=0;k<7;k++){const a=orbitPoint(k,j),b=orbitPoint((k+1)%7,j);out.push(...line(a,b,18,'·',.40));
  const cross:Vec=[a[0],a[1],a[2]+.12];out.push(...line(a,cross,5,'|',.65));
  for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)out.push({v:[a[0]+x*.018,a[1]+y*.021,a[2]+.12],g:(x+y+k)%3===0?'#':'+',alpha:.62,hot:k===4});
 }
 for(let lane=0;lane<4;lane++)for(let j=0;j<7;j++){const a=orbitPoint(j,lane),b=orbitPoint(j,(lane+1)%4);out.push(...line(a,b,9,':',.3));}
 // Memory drums and a switching matrix. Each address changes on the simulation clock.
 for(let bank=0;bank<6;bank++)for(let row=0;row<9;row++)for(let col=0;col<8;col++){
  const a=bank*TAU/6+col*.031,r=.56+row*.022;const on=(row*11+col*7+bank+Math.floor(t*8))%17<3;
  out.push({v:[Math.cos(a)*r,Math.sin(a)*r,(col-3.5)*.04],g:on?'1':'0',alpha:on?.95:.28,hot:on});
 }
 for(const p of m.packets){const a=orbitPoint(p.stage,p.route),b=orbitPoint((p.stage+1)%7,p.route),f=clamp(p.age/(.38+(p.id%7)*.047+(p.stage===4?.42:0)));
  const v:Vec=[mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f)];out.push({v,g:p.attempt?'!':'◆',alpha:1,hot:true});
  for(let i=1;i<5;i++){const s=clamp(f-i*.035);out.push({v:[mix(a[0],b[0],s),mix(a[1],b[1],s),mix(a[2],b[2],s)],g:'·',alpha:1-i*.17,hot:true});}
 }
 return out;
}
function ouroDots(m:Ouroboros):Dot[]{
 const out:Dot[]=[],t=m.clock;
 // The articulated serpent is a closed material loop. Only committed mutations change segment geometry.
 for(let segment=0;segment<24;segment++){
  const a=segment*TAU/24,variant=m.topology[segment],r=.68+Math.sin(a*3+t*.22)*.022;
  const c:Vec=[r*Math.cos(a),r*Math.sin(a),.07*Math.sin(a*2)],width=(.065+variant*.006)*Math.min(1,(24-segment)/5);
  if(segment===0||segment===23)continue;
  for(let rib=0;rib<5;rib++)for(let k=0;k<18;k++){const u=k/18*TAU+t*(segment%2?-.7:.6),along=(rib-2)*.018;
   out.push({v:[c[0]+Math.cos(a)*Math.cos(u)*width-Math.sin(a)*along,c[1]+Math.sin(a)*Math.cos(u)*width+Math.cos(a)*along,c[2]+Math.sin(u)*width],g:k%6===0?'╬':rib===2?'#':'·',alpha:.78+variant*.03,core:true});
  }
  // Secondary self-contained experiment rotors at each vertebra.
  for(let ringId=0;ringId<3;ringId++)for(let k=0;k<24;k++){const v=ring(k/24*TAU+t*(ringId+1)*.8,.038+ringId*.016,ringId*.87,a);out.push({v:[c[0]+v[0],c[1]+v[1],c[2]+v[2]],g:k%6===0?'+':'·',alpha:.65,hot:k%6===0});}
  const spoke:Vec=[Math.cos(a)*.26,Math.sin(a)*.26,c[2]*.3];out.push(...line(c,spoke,12,':',.38));
 }
 // A distinct head at the seam, with an open upper/lower jaw around the tapered tail.
 // Body, head and tail all use the same fixed local frame; only internal rotors spin.
 for(let i=0;i<=24;i++){const u=i/24,y=-.175+.34*u,width=.012+.105*Math.sin(Math.PI*u);
  for(let j=0;j<32;j++){const a=j/32*TAU;const jawGap=y<-.025&&Math.abs(Math.sin(a))<.48;if(jawGap)continue;
   out.push({v:[.68+width*Math.cos(a),y,width*.72*Math.sin(a)],g:j%8===0?'#':'▓',alpha:.93,core:true});
  }
 }
 for(let i=0;i<22;i++){const a=-.38+i*.38/21,r=.68;const width=.005+.04*(1-i/21);for(let j=0;j<16;j++){const u=j/16*TAU;out.push({v:[(r+width*Math.cos(u))*Math.cos(a),(r+width*Math.cos(u))*Math.sin(a),width*Math.sin(u)],g:'▒',alpha:.95,core:true});}}
 for(const z of [-.065,.065])out.push({v:[.75,.07,z],g:'◆',alpha:1,hot:true,core:true});
 for(const c of m.active){const a=c.lane*TAU/24,rad=.22+c.phase*.06,tilt=c.id*.57;
  for(let j=0;j<3;j++)for(let k=0;k<20;k++){const v=ring(k/20*TAU+t*(j%2?2:-1.7),.034+j*.016,tilt+j,.5+j);
   out.push({v:[Math.cos(a)*rad+v[0],Math.sin(a)*rad+v[1],v[2]+.19*Math.sin(a*3)],g:c.accepted===false?'x':c.accepted?'#':k%5===0?'*':'·',alpha:.6,hot:c.accepted!==false&&k%5===0});}
  const v:Vec=[Math.cos(a)*rad,Math.sin(a)*rad,.24];out.push({v,g:c.accepted===true?'+':c.accepted===false?'×':String(c.phase),alpha:1,hot:true});
 }
 // Fixed reference rings remain independent of all candidate mutations.
 for(let j=0;j<4;j++)for(let k=0;k<90;k++)out.push({v:ring(k/90*TAU,.12+j*.037,j*.8,j*.5),g:k%9===0?'=':'·',alpha:.52});
 // Retained experimental memory: outcomes are not rewritten when the next candidate fails.
 m.records.slice(-48).forEach((c,i)=>{const a=i/48*TAU;out.push({v:ring(a,.88,.36,.2),g:c.accepted?'+':'×',alpha:.8,hot:!!c.accepted});});
 return out;
}
type Focus='all'|'core';
type ThinkerCache={key:string;cells:SculptureCell[]};
function drawResearch(ctx:CanvasRenderingContext2D,dots:Dot[],surface:AsciiSurface,x:number,y:number,r:number,saved:Q,camera:Q,shellView:Q,p:number,ink:string,accent:string,paper:string,w:number,h:number,mode:MachineScene,t:number,focus:Focus,cache:ThinkerCache){
 const open=steadyProgress((p-.32)/.68),view=slerp(saved,camera,steadyProgress((p-.06)/.94));
 const size=clamp(r*.023,4.2,11),cw=size*.63,ch=size*1.1;
 const cells=new Map<string,{x:number;y:number;z:number;g:string;a:number;hot:boolean;color?:string}>();
 const put=(vx:number,vy:number,z:number,g:string,a:number,hot:boolean,color?:string)=>{if(a<.025)return;const kx=Math.round(vx/cw),ky=Math.round(vy/ch),key=kx+','+ky;const old=cells.get(key);if(!old||old.z<z)cells.set(key,{x:kx*cw,y:ky*ch,z,g,a,hot,color});};
 // Dense internal detail stays available; inspect mode dims the surrounding machinery.
 const internal=ease(clamp((open-.18)/.82));
 for(const d of dots){const v=forwardRotate(view,...d.v),z=v[2],persp=mode==='minerva'?1:1/(1-z*.22),core=!!d.core;
  const detail=focus==='core'?(mode==='minerva'?0:core?1:.12):mode==='ouroboros'?(core?1:.53):.52;
  put(v[0]*r*persp*open,v[1]*r*persp*open,z,d.g,internal*d.alpha*detail*(.58+.42*clamp((z+1)/2)),!!d.hot);}
 // The centerpiece is the same signed-distance-field Thinker as Minerva's Den
 // on the reading page. No bitmap, flat glyph panel or opaque backing.
 if(mode==='minerva'){
  const sculpture=sculptureFor('minerva'),extent=(focus==='core'?.94:.68)*open;
  if(sculpture&&internal>.025&&extent>.02){
   const key=[...view.map(v=>v.toFixed(5)),r.toFixed(2),cw.toFixed(3),ch.toFixed(3),extent.toFixed(4)].join('|');
   if(cache.key!==key){cache.cells=projectResearchSculpture(sculpture,view,r,cw,ch,extent);cache.key=key;}
   for(const c of cache.cells)put(c.x,c.y,c.z,c.glyph,c.alpha*internal,c.accent);
   for(const sp of researchSparks(sculpture,view,r,extent,t))put(sp.x,sp.y,sp.z,'*',sp.alpha*internal,true);
   ctx.canvas.dataset.sculptureCells=String(cache.cells.length);
  }else ctx.canvas.dataset.sculptureCells='0';
  ctx.canvas.dataset.sculptureRenderer='shared-3d-sdf';
  ctx.canvas.dataset.sculpturePose=view.map(v=>v.toFixed(5)).join(',');
 }
 // Draw the whole physical shell, not just the hemisphere captured on entry.
 // Both cut membership and displacement use the same quaternion as the art.
 // The ball stays: its two bowls remain beside the machine, opened like the 42 scene's, lighter so the machine leads.
 const shellOpacity=mix(1,.6,ease(clamp((open-.30)/.50))),shellScale=mix(1,.82,open),shellRadius=r*shellScale;
 const normal=shellSeamNormal(shellView),spread=r*open*1.65;
 const layout:Layout={radius:shellRadius,vertical:Math.abs(normal[1])>Math.abs(normal[0]),spread,swing:bowlSwing(open),reachX:Math.abs(normal[0])*spread,reachY:Math.abs(normal[1])*spread};
 const bowls=makeBowls(layout,shellView),hit=newShellHit();
 ctx.canvas.dataset.bowlFacing=bowlFacing(bowls);
 if(shellOpacity>.025&&shellRadius>0){
  const nx=Math.ceil((shellRadius+layout.reachX)/cw),ny=Math.ceil((shellRadius+layout.reachY)/ch);
  const light=document.documentElement.dataset.theme==='dark'?1:0;
  for(let j=-ny;j<=ny;j++)for(let i=-nx;i<=nx;i++){
   const xx=i*cw,yy=j*ch;if(x+xx<0||x+xx>w||y+yy<0||y+yy>h||!castShell(bowls,xx/shellRadius,yy/shellRadius,hit))continue;
   const m=shellGlyph(hit,light,clamp(open*14),!!surface.hasFortune,!!surface.instrument,layout.vertical);
   if(m.glyph!==' ')put(xx,yy,hit.z*shellScale,m.glyph,m.alpha*shellOpacity,m.accent);
  }
 }
 ctx.save();ctx.font='600 '+size+'px '+font;ctx.textAlign='center';ctx.textBaseline='middle';
 for(const c of cells.values()){if(x+c.x<0||x+c.x>w||y+c.y<0||y+c.y>h)continue;ctx.globalAlpha=c.a;ctx.fillStyle=c.color??(c.hot?accent:ink);ctx.fillText(c.g,x+c.x,y+c.y);}
 ctx.restore();
 if(surface.window&&shellOpacity>.025)for(const H of bowls){const keep=keepForBowl(layout,H,shellView);drawBallWindow(ctx,surface.window,H.wq,x+H.ux*shellRadius,y+H.uy*shellRadius,shellRadius,accent,1,1,shellOpacity,(u,v,d)=>{if(!keep(u,v,d))return false;const world=forwardRotate(H.wq,-u,v,-d),xx=(world[0]+H.ux)*shellRadius,yy=(world[1]+H.uy)*shellRadius,cell=cells.get(Math.round(xx/cw)+','+Math.round(yy/ch));return !cell||cell.z<=(world[2]+H.uz)*shellScale+.05;});}
 // Exact sealed surface is blended only during the first small phase; this also preserves its answer texture.
 if(p<.12){const alpha=1-ease(p/.12);drawSurface(ctx,surface,x,y,r,alpha,w,h);}
}
export function OracleMachines({mode,lang,source,initialGravity,documents,onDocuments,onClose}:{mode:MachineScene;lang:Lang;source:HTMLCanvasElement|null;initialGravity:GravityMode;documents:boolean;onDocuments:(v:boolean)=>void;onClose:(href?:string)=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),dialog=useRef<HTMLDivElement>(null),exit=useRef<HTMLButtonElement>(null),stage=useRef<HTMLDivElement>(null);
 const reduced=useRef(matchMedia('(prefers-reduced-motion: reduce)').matches),paused=useRef(reduced.current),closing=useRef(false),href=useRef<string|undefined>(),step=useRef(0);
 const p=useRef(newPong()),pend=useRef(newPendulum(initialGravity)),min=useRef(newMinerva()),ouro=useRef(newOuroboros());
 const two=useRef(false),targets=useRef([300,300]),camera=useRef<Q>([0,0,0,1]),zoom=useRef(1),selected=useRef(0),held=useRef<{id:number;x:number;y:number;side:number;at:number}|null>(null);
 const layout=useRef({x:0,y:0,scale:1,r:1,top:0,length:1}),trace=useRef<{angle:number;energy:number}[]>([]);
 const [isPaused,setPaused]=useState(paused.current),[isClosing,setClosing]=useState(false),[twoPlayers,setTwoPlayers]=useState(false),[gravity,setGravity]=useState(initialGravity),[length,setLength]=useState(1),[magnify,setMagnify]=useState(1),[info,setInfo]=useState(''),[selection,setSelection]=useState(0);
 const [controls,setControls]=useState(false),[focus,setFocus]=useState<Focus>(mode==='minerva'?'core':'all'),[speed,setSpeed]=useState(.65);
 const focusRef=useRef<Focus>(mode==='minerva'?'core':'all'),speedRef=useRef(.65),documentsRef=useRef(documents);documentsRef.current=documents;
 const cb=useRef(onClose);cb.current=onClose;
 const t=(en:string,zh:string)=>lang==='zh'?zh:en;
 const research=mode==='minerva'||mode==='ouroboros';
 const posts=research&&documents?getPosts(lang).filter(p=>topicMatches(mode==='minerva'?'minerva':'ouroboros',p)):[];
 const close=(url?:string)=>{if(closing.current)return;href.current=url;closing.current=true;held.current=null;pend.current.held=false;setClosing(true);};
 const reset=()=>{p.current=newPong();targets.current=[300,300];pend.current=newPendulum(gravity);pend.current.length=length;min.current=newMinerva();ouro.current=newOuroboros();trace.current=[];selected.current=0;setSelection(0);};
 const pause=()=>{paused.current=!paused.current;setPaused(paused.current);};
 const inspect=(n:number)=>{selected.current=Math.max(0,selected.current+n);setSelection(selected.current);};
 useLayoutEffect(()=>{
  const c0=canvas.current,scene0=dialog.current;if(!c0||!scene0||!source){cb.current();return;}const ctx0=c0.getContext('2d');if(!ctx0){cb.current();return;}const c:HTMLCanvasElement=c0,scene:HTMLDivElement=scene0,ctx:CanvasRenderingContext2D=ctx0;
  const saved=canvasBallState(source),savedQ=normalized(saved.q),ballQ={current:savedQ},assembly=captureSceneAssembly(scene),lease=borrowRouteBuilders('in'),origins=agents.map(a=>lease.position(a));
  const rect0=source.getBoundingClientRect(),r0=Number(source.dataset.ballDiameter)/2||Math.min(rect0.width,rect0.height)*.46;
  const fallback:AsciiSurface={radius:r0,size:Math.max(5,r0*.04),cellWidth:Math.max(5,r0*.04)*.61,cells:[],font};
  const surface=readSurface(source)??fallback;
  camera.current=research?[0,0,0,1]:savedQ;
  const thinkerCache:ThinkerCache={key:'',cells:[]};
  let stageX=0,stageY=0,stageR=0;
  let vertical=prefersVerticalOpening(window.innerWidth,window.innerHeight),presented=seamPresentationPose(savedQ,vertical),shellTarget=presented;
  const raw=document.createElement('canvas');raw.width=source.width;raw.height=source.height;raw.getContext('2d')?.drawImage(unmaskedBall(source),0,0);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,last=0,progress=0,acc=0,report=0,sample=0,done=false,paintAt=0;
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}};
  const steer=(e:KeyboardEvent)=>{
   // The keys steer the scene from anywhere in it (focus starts on [esc]); fields, sliders and the terminal keep their own keys.
   if(closing.current||e.ctrlKey||e.metaKey||e.altKey)return;const el=e.target instanceof Element?e.target:null;
   if(el?.closest('input,select,textarea,.site-footer'))return;
   const k=e.key.toLowerCase();if(!['arrowup','arrowdown','arrowleft','arrowright','w','s',' '].includes(k))return;
   if(k===' '&&el?.closest('button,a'))return;
   e.preventDefault();e.stopImmediatePropagation();
   if(k===' '){pause();return;}
   if(mode==='pong'){const side=two.current&&k.startsWith('arrow')?1:0;targets.current[side]=clamp(targets.current[side]+(k==='w'||k==='arrowup'?-50:50),0,COURT.h);}
   else if(mode==='pendulum'){pend.current.angle+=k==='arrowleft'||k==='arrowup'||k==='w'?-.15:.15;pend.current.omega=0;}
   else camera.current=roll(camera.current,k==='arrowleft'?-.14:k==='arrowright'?.14:0,k==='arrowup'||k==='w'?-.14:k==='arrowdown'||k==='s'?.14:0);
  };
  const requestClose=()=>close();
  const visibility=()=>{last=0;acc=0;};
  const tick=(dt:number)=>{
   if(mode==='pong'){pongStep(p.current,dt,two.current,targets.current[0],targets.current[1]);const b=p.current;ballQ.current=roll(ballQ.current,b.vx*dt/COURT.r,b.vy*dt/COURT.r);}
   if(mode==='pendulum'){pendulumStep(pend.current,dt);const e=energy(pend.current);sample+=dt;if(sample>=.08){sample-=.08;trace.current.push({angle:Math.sin(pend.current.angle),energy:e.total});if(trace.current.length>100)trace.current.shift();}}
   if(mode==='minerva')minervaStep(min.current,dt);
   if(mode==='ouroboros')ouroStep(ouro.current,dt);
  };
  function draw(now:number){
   if(done)return;frame=requestAnimationFrame(draw);if(document.hidden){last=0;return;}
   const dt=Math.min(.05,last?(now-last)/1000:0);last=now;
   // Slice the shared model's one-time field bake before opening. Keep the
   // sealed ball visible until its actual sculpture is ready, including on mobile.
   const ready=mode!=='minerva'||closing.current||prepareSculpture('minerva',4);
   const nextProgress=motion.matches?(closing.current?0:1):clamp(progress+(closing.current?-1:1)*dt/1.65);
   progress=ready?nextProgress:Math.min(nextProgress,.27);
   if(!closing.current&&progress>.85){if(!paused.current){acc+=dt*(research?speedRef.current:1);while(acc>=1/120){tick(1/120);acc-=1/120;}}else if(step.current){step.current--;for(let i=0;i<30;i++)tick(1/120);}}
   const q=steadyProgress(progress);assembly.update(1-q,q);scene.dataset.settled=String(progress===1);scene.dataset.closing=String(closing.current);
   const rect=c.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
   // Keep the simulator at fixed steps; cap dense glyph rendering independently.
   if(research&&progress===1&&!closing.current&&now-paintAt<30)return;paintAt=now;
   const dpr=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
   ctx!.setTransform(dpr,0,0,dpr,0,0);ctx!.clearRect(0,0,w,h);
   const css=getComputedStyle(document.documentElement),ink=css.getPropertyValue('--ink').trim()||'#aaa',accent=css.getPropertyValue('--accent').trim()||ink,paper=css.getPropertyValue('--paper').trim()||'#111';
   const sr=source!.getBoundingClientRect(),sx=sr.left+(Number(source!.dataset.ballCenterX)||sr.width/2)-rect.left,sy=sr.top+(Number(source!.dataset.ballCenterY)||sr.height*.49)-rect.top;
   const top=(scene!.querySelector('.scene-bar')?.getBoundingClientRect().bottom??rect.top+40)-rect.top+12;
   const bottom=(scene!.querySelector('.machine-readout')?.getBoundingClientRect().top??rect.bottom-100)-rect.top-12;
   const space=Math.max(65,bottom-top),midY=top+space*.5,cx=w*.5;
   const drawBall=(x:number,y:number,r:number,pose:Q)=>{
    const X=mix(sx,x,q),Y=mix(sy,y,q),R=mix(r0,r,q);
    if(progress<.035&&surface.cells.length){drawSurface(ctx!,surface,X,Y,R,1,w,h);}
    else if(surface.cells.length){drawTransitionSphere(ctx!,surface,slerp(savedQ,pose,q),X,Y,R,1,ink,accent,0,w,h);}
    else if(raw.width&&raw.height){ctx!.drawImage(raw,X-sr.width/2*R/r0,Y-sr.height*.49*R/r0,sr.width*R/r0,sr.height*R/r0);}
   };
   const glyph=(g:string,x:number,y:number,size=12,hot=false,alpha=1)=>{ctx!.save();ctx!.font='600 '+size+'px '+font;ctx!.fillStyle=hot?accent:ink;ctx!.globalAlpha=alpha;ctx!.textAlign='center';ctx!.textBaseline='middle';ctx!.fillText(g,x,y);ctx!.restore();};
   const asciiLine=(x1:number,y1:number,x2:number,y2:number,g='·',a=q)=>{const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/8));for(let i=0;i<=n;i++)glyph(g,mix(x1,x2,i/n),mix(y1,y2,i/n),10,false,a);};
   let builderTargets=[{x:cx,y:midY},{x:cx,y:midY},{x:cx,y:midY},{x:cx,y:midY}];
   if(mode==='pong'){
    const k=Math.max(.06,Math.min((w-32)/COURT.w,space/COURT.h)),ox=cx-COURT.w*k/2,oy=midY-COURT.h*k/2,b=p.current;layout.current={x:ox,y:oy,scale:k,r:COURT.r*k,top:oy,length:1};
    asciiLine(ox,oy,ox+COURT.w*k,oy,'─');asciiLine(ox,oy+COURT.h*k,ox+COURT.w*k,oy+COURT.h*k,'─');asciiLine(cx,oy,cx,oy+COURT.h*k,'·',q*.45);
    [b.left,b.right].forEach((v,i)=>{const px=ox+(i?COURT.right:COURT.left)*k,py=oy+v*k;for(let j=-COURT.paddle/2*k;j<=COURT.paddle/2*k;j+=7)glyph('█',mix(i?w+15:-15,px,q),py+j,10,b.hit>0,q);});
    drawBall(ox+b.x*k,oy+b.y*k,Math.max(7,COURT.r*k),ballQ.current);
    builderTargets=[{x:ox+COURT.left*k,y:oy+b.left*k},{x:ox+COURT.right*k,y:oy+b.right*k},{x:ox,y:oy},{x:ox+COURT.w*k,y:oy+COURT.h*k}];
    if(now-report>120){setInfo(b.score.join(' : ')+(b.wait>0?t(' · serve',' · 發球'):'')+(b.hit>0?' · HIT':''));report=now;}
   }else if(mode==='pendulum'){
    const v=pend.current,R=clamp(Math.min(w,space)*.105,12,56),pivotY=midY-space*.08,L=Math.max(12,Math.min(w*.42,space*.4-R)*v.length/1.6),bx=cx+Math.sin(v.angle)*L,by=pivotY+Math.cos(v.angle)*L;
    layout.current={x:cx,y:pivotY,scale:1,r:R,top:pivotY,length:L};
    asciiLine(cx-60*q,pivotY-18*q,cx+60*q,pivotY-18*q,'═');asciiLine(cx,pivotY-18*q,cx,pivotY,'│');asciiLine(cx,pivotY,mix(sx,bx,q),mix(sy,by,q),'·');glyph('+',cx,pivotY,14,true,q);
    drawBall(bx,by,R,roll(savedQ,v.angle*.45,0));builderTargets=[{x:cx-60,y:pivotY-18},{x:cx+60,y:pivotY-18},{x:bx,y:by},{x:cx,y:pivotY}];
    const graphY=top+space*.91,values=trace.current,delta=Math.max(1,...values.map(a=>a.energy));for(let i=1;i<values.length;i++){const X=cx-Math.min(155,w*.38)+i/100*Math.min(310,w*.76);glyph('·',X,graphY-values[i].angle*15,9,false,q*.65);glyph('+',X,graphY-18-values[i].energy/delta*17,9,true,q*.75);}
    if(now-report>120){const e=energy(v);setInfo('g = '+gravityLabel[v.gravity]+' m/s² · θ = '+(v.angle*180/Math.PI).toFixed(1)+'° · ω = '+v.omega.toFixed(2)+' · K '+e.kinetic.toFixed(2)+' / U '+e.potential.toFixed(2)+' / E '+e.total.toFixed(2)+' J/kg');report=now;}
   }else{
    const bounds=stage.current?.getBoundingClientRect();
    const bw=bounds?.width??w,bh=bounds?.height??space,bx=bounds?bounds.left-rect.left:0,by=bounds?bounds.top-rect.top:top;
    const targetX=bx+bw/2,targetY=by+bh/2,targetR=Math.max(22,Math.min(bw*.48,bh*.48)*zoom.current);
    const k=motion.matches||!stageR?1:1-Math.exp(-dt*12);stageX=mix(stageX,targetX,k);stageY=mix(stageY,targetY,k);stageR=mix(stageR,targetR,k);
    const nextVertical=prefersVerticalOpening(window.innerWidth,window.innerHeight);if(vertical!==nextVertical){vertical=nextVertical;shellTarget=seamPresentationPose(presented,vertical);}
    presented=motion.matches?shellTarget:alignAtSpeed(presented,shellTarget,dt);
    const shellView=slerp(savedQ,presented,steadyProgress(progress/.32));
    const R=stageR,X=mix(sx,stageX,q),Y=mix(sy,stageY,q),radius=mix(r0,R,q);layout.current={x:stageX,y:stageY,scale:1,r:R,top, length:1};
    ctx.save();if(progress===1&&bounds){ctx.beginPath();ctx.rect(bx,by,bw,bh);ctx.clip();}
    if(progress===0){drawBall(stageX,stageY,R,savedQ);}else {const dots=mode==='minerva'?minervaDots(min.current):ouroDots(ouro.current);drawResearch(ctx,dots,surface,X,Y,radius,savedQ,camera.current,shellView,q,ink,accent,paper,w,h,mode,mode==='minerva'?min.current.clock:ouro.current.clock,focusRef.current,thinkerCache);}
    ctx.restore();
    c.dataset.seamNormal=shellSeamNormal(shellView).map(v=>v.toFixed(6)).join(',');c.dataset.shellPose=shellView.map(v=>v.toFixed(6)).join(',');c.dataset.splitAxis=vertical?'y':'x';
    c.dataset.artRadius=R.toFixed(1);c.dataset.artCenter=[stageX,stageY].map(v=>v.toFixed(1)).join(',');
    const clock=mode==='minerva'?min.current.clock:ouro.current.clock;
    builderTargets=agents.map((_,i)=>{const a=i*TAU/4+clock*.15;return {x:stageX+Math.cos(a)*R*.91,y:stageY+Math.sin(a)*R*.91};});
    if(now-report>130){if(mode==='minerva'){const m=min.current,packet=m.packets[selected.current%Math.max(1,m.packets.length)];setInfo('SIM · '+m.completed+' OUTPUT · '+m.retried+' RETRIES · '+m.packets.length+' IN FLIGHT'+(packet?' · #'+packet.id+' '+stages[packet.stage]+' / BUS '+packet.route:''));}
     else{const m=ouro.current,all=[...m.active,...m.records.slice().reverse()],candidate=all[selected.current%Math.max(1,all.length)];setInfo('SIM · BASE '+m.best.toFixed(4)+' · +'+m.accepted+' / −'+m.rejected+(candidate?' · #'+candidate.id+' '+(phases[candidate.phase]??'MEMORY')+' · VAL '+candidate.validation.toFixed(3)+' / AUDIT '+candidate.holdout.toFixed(3)+(candidate.accepted===null?'':candidate.accepted?' COMMIT':' ROLLBACK'):''));}report=now;}
   }
   agents.forEach((a,i)=>{const point=builderTargets[i],from=origins[i];lease.move(a,{x:mix(from.x,rect.left+clamp(point.x,10,w-10),q),y:mix(from.y,rect.top+clamp(point.y,10,h-10),q)},q>.1?'carry':'return',q>.05&&(!research||progress<1));});
   c.dataset.progress=progress.toFixed(3);c.dataset.mode=mode;c.dataset.simulation=research?'illustrative':'physics';
   if(closing.current&&progress===0){done=true;cancelAnimationFrame(frame);const r=source!.getBoundingClientRect(),holder=source!.closest<HTMLElement>('.persistent-ball');prepareBallReturn(source!,holder?.dataset.background==='true'?protectedRects(false,true).map(b=>({x:b.left-r.left-3,y:b.top-r.top-2,width:b.width+6,height:b.height+4})):[]);cb.current(href.current);}
  }
  window.addEventListener('keydown',key,true);window.addEventListener('keydown',steer);window.addEventListener('portfolio-scene-close',requestClose);document.addEventListener('visibilitychange',visibility);draw(performance.now());exit.current?.focus({preventScroll:true});
  return()=>{done=true;cancelAnimationFrame(frame);window.removeEventListener('keydown',key,true);window.removeEventListener('keydown',steer);window.removeEventListener('portfolio-scene-close',requestClose);document.removeEventListener('visibilitychange',visibility);lease.release();assembly.restore();};
 },[mode,source]);
 function pointer(x:number,y:number,side:number,dx=0,dy=0){const l=layout.current;if(mode==='pong')targets.current[side]=clamp((y-l.y)/l.scale,0,COURT.h);else if(mode==='pendulum'){pend.current.angle=Math.atan2(x-l.x,y-l.y);pend.current.omega=0;}else camera.current=roll(camera.current,dx/Math.max(25,l.r),dy/Math.max(25,l.r));}
 return <div ref={dialog} className={'secret-scene oracle-machine-scene'+(research?' research-machine-scene':'')+(research&&documents?' research-documents':'')+(research&&controls?' research-controls-open':'')} role="dialog" aria-modal="true" aria-label={titles[mode][lang==='zh'?1:0]}>
  <canvas ref={canvas} className="oracle-machine-canvas" tabIndex={0} aria-label={t('Interactive '+mode+' canvas. Drag or use arrow keys.','互動場景。拖曳或使用方向鍵。')}
   onPointerDown={e=>{if(closing.current||!e.isPrimary||e.button!==0)return;const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,side=mode==='pong'&&two.current&&x>r.width/2?1:0;held.current={id:e.pointerId,x,y,side,at:e.timeStamp};e.currentTarget.setPointerCapture(e.pointerId);if(mode==='pendulum')pend.current.held=true;pointer(x,y,side);}}
   onPointerMove={e=>{const d=held.current;if(!d||d.id!==e.pointerId)return;const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;pointer(x,y,d.side,x-d.x,y-d.y);held.current={...d,x,y,at:e.timeStamp};}}
   onPointerUp={()=>{held.current=null;pend.current.held=false;}} onPointerCancel={()=>{held.current=null;pend.current.held=false;}} onLostPointerCapture={()=>{held.current=null;pend.current.held=false;}}/>
  <div className="scene-bar"><span>{titles[mode][lang==='zh'?1:0]}</span>{research&&<span className="machine-sim-label">SIM</span>}<button ref={exit} onClick={()=>close()} disabled={isClosing}>[esc]</button></div>
  {research&&<div ref={stage} className="research-art-stage" aria-hidden="true"/>}
  {research&&documents&&<section className="research-topic-panel" aria-label={t('Related documents','相關文章')}>
   <header><span>{t('DOCUMENTS','研究文件')} / {posts.length}</span><button onClick={()=>onDocuments(false)}>{t('[art]','[藝術]')}</button></header>
   {posts.length?posts.map(post=><a key={post.slug} href={'#/writing/'+encodeURIComponent(post.slug)} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();close(e.currentTarget.hash);}}><time dateTime={post.date}>{post.date}</time><span>{post.title}{lang==='zh'&&!post.translated?' · 英文原文':''}</span><span aria-hidden="true">↗</span></a>):<p>{t('No published documents.','尚無已發布文章。')}</p>}
  </section>}
  <div className="machine-readout" aria-live="off">{isClosing?t('Restoring the oracle…','正在復原八號球…'):info}</div>
  {research&&<div className="research-toolbar"><button onClick={()=>onDocuments(!documents)} aria-pressed={documents}>{documents?t('[art]','[藝術]'):t('[documents]','[文件]')}</button><button disabled={isClosing} aria-pressed={isPaused} onClick={pause}>{isPaused?t('[play]','[播放]'):t('[pause]','[暫停]')}</button><button aria-pressed={focus==='core'} onClick={()=>{const f=focus==='all'?'core':'all';focusRef.current=f;setFocus(f);}}>{focus==='all'?t('[focus]','[核心]'):t('[all]','[全部]')}</button><button aria-expanded={controls} onClick={()=>setControls(v=>!v)}>{t('[inspect]','[檢視]')}</button></div>}
  <div className="scene-controls">
   <button disabled={isClosing} aria-pressed={isPaused} onClick={pause}>{isPaused?t('[resume]','[繼續]'):t('[pause]','[暫停]')}</button>
   <button disabled={isClosing||!isPaused} onClick={()=>{step.current=Math.min(4,step.current+1);}}>{t('[step]','[單步]')}</button>
   <button disabled={isClosing} onClick={reset}>{t('[reset]','[重設]')}</button>
   {mode==='pong'&&<button disabled={isClosing} aria-pressed={twoPlayers} onClick={()=>{two.current=!two.current;setTwoPlayers(two.current);}}>{twoPlayers?t('[2 players]','[雙人]'):t('[vs CPU]','[對電腦]')}</button>}
   {mode==='pendulum'&&<><label>g <select disabled={isClosing} value={gravity} onChange={e=>{const g=e.target.value as GravityMode;pend.current.gravity=g;setGravity(g);trace.current=[];}}>{gravityModes.map(g=><option key={g} value={g}>{g} / {gravityLabel[g]}</option>)}</select></label><label>L <input disabled={isClosing} type="range" min=".5" max="1.6" step=".05" value={length} onChange={e=>{const l=Number(e.target.value);pend.current.length=l;setLength(l);trace.current=[];}}/>{length.toFixed(2)} m</label></>}
   {research&&<><label>{t('speed','速度')} <select value={speed} onChange={e=>{const v=Number(e.target.value);speedRef.current=v;setSpeed(v);}}>{[.15,.35,.65,1,1.5].map(v=><option key={v} value={v}>{v}×</option>)}</select></label><button onClick={()=>{camera.current=[0,0,0,1];zoom.current=1;setMagnify(1);}}>{t('[front]','[正面]')}</button><label>{t('zoom','縮放')} <input disabled={isClosing} type="range" min=".65" max="2.5" step=".05" value={magnify} onChange={e=>{zoom.current=Number(e.target.value);setMagnify(zoom.current);}}/></label><button disabled={isClosing} onClick={()=>inspect(-1)}>{t('[prev]','[上筆]')}</button><button disabled={isClosing} onClick={()=>inspect(1)}>{t('[inspect]','[檢視]')} {selection+1}</button><a href={mode==='minerva'?'#/writing/minervas-den-architecture':'#/writing/ouroboros-auto-experimentation'} onClick={e=>{e.preventDefault();close(e.currentTarget.hash);}}>{t('research ↗','研究 ↗')}</a></>}
  </div>
  <p className="scene-note">{mode==='pong'?t('Drag a paddle · W/S or arrows · spin affects rebounds.','拖曳球拍 · W/S 或方向鍵 · 旋轉影響反彈。'):mode==='pendulum'?t('Drag the oracle · signed gravity · energy per unit mass. Changing length or gravity supplies external work.','拖曳八號球 · 正負重力 · 單位質量能量。改變擺長或重力會引入外力作功。'):t('Illustrative simulation · drag to rotate · focus isolates the centerpiece.','示意模擬 · 拖曳旋轉 · 核心模式可單獨觀察主體。')}</p>
 </div>;
}
