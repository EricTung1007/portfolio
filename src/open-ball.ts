// The ball opened. Two real bowls, ray-cast cell by cell on the ball's own glyph lattice, exactly as the 42 scene draws them
// (forty-two.tsx): they slide apart and swing until the concave openings face the visitor, the outside is the ball's own material, the inside shows
// the ribs of a mold, and the sculpture that was inside all along is uncovered, never assembled.
// This module only fills a cell list. eight-ball.tsx keeps ownership of the canvas, the pose and the paint, so the ball
// stays one object: same canvas, same shell pose, same lattice, same text cuts.
import {normalized,mul,rotation,inverseMatrix,applyMatrix,forwardRotate,inverseRotate,shellSeamNormal,SHELL_SEAM_WIDTH,type Q} from './ball-geometry.js';
import {sampleBallMaterial,windowGlyph} from './ball-material.js';
import {march,marched,type Sculpture,type Shade} from './topic-objects.js';

const clamp=(n:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
/** The same smootherstep the 42 timeline uses. */
export const ease=(n:number)=>{const t=clamp(n);return t*t*t*(t*(t*6-15)+10);};
const inner='.:-=+*';
/** The turn that would make an aperture face the orthographic camera (+z) squarely. Bowls never open this far: see OPEN_SWING. */
export const BOWL_OPEN_ANGLE=Math.PI/2;
/** Every opening (42, disassembly, topic art, the machines, on any screen) uses the 42's own angle, the one in the phone picture the visitor
 * chose as the reference: each bowl stays tilted about 25 degrees toward the visitor (its mouth faces them by sin 25 = .43, so the dome
 * of the shell stays visible). A bowl turned square to the camera was "too wide open" on the desktop too. A vertical opening (a phone held
 * upright, no room for two full discs on top of each other) also puts each bowl's centre only .66 radii from the ball's centre, which is
 * 3.32 radii of height in all; a horizontal one uses 1.12. */
export const VERTICAL_SPREAD=.66,OPEN_SWING=Math.asin(.43),VERTICAL_SWING=OPEN_SWING;
export const bowlSwing=(open:number,_vertical=false)=>OPEN_SWING*ease((open-.15)/.85);

export type Layout={
 /** Radius of the shell while open (the ball gives up a little size when the screen has no room to split it). */
 radius:number;
 vertical:boolean;
 /** Distance from the ball's centre to each bowl's centre, in pixels. */
 spread:number;
 swing:number;
 /** Extra reach of the pair beyond the closed ball, in pixels, per axis. */
 reachX:number;reachY:number;
};
/** How the open ball sits in a canvas of w x h whose closed ball has radius R. `open` is the eased openness 0..1.
 * The pair splits left and right when the width allows, otherwise top and bottom; the ball shrinks only as much as it must
 * to keep both bowls on screen, and shrinks and grows with the same clock as the swing. */
export function bowlLayout(w:number,h:number,R:number,open:number,shell?:Q):Layout{
 // Horizontal openings: each bowl's centre moves 1.12 radii from the ball's centre (the 42's gap, so the bowls never overlap) and the
 // ball shrinks to make room. Vertical openings use the phone reference (see VERTICAL_SPREAD): a smaller gap and a partly turned bowl.
 const gapOf=(vertical:boolean)=>vertical?VERTICAL_SPREAD:1.12;
 const fit=(avail:number,gap:number)=>{for(let k=1;k>.3;k-=.02)if(k*R*(1+gap)<=avail)return k;return .3;};
 const fitH=fit(w/2-8,gapOf(false)),fitV=fit(h/2-4,gapOf(true));

 // When a shell pose is supplied, fit its actual projected separation axis.
 // The old layout preference is only used to choose the pre-opening pose.
 const n=shell?shellSeamNormal(shell):fitV>fitH+.08?[0,1,0]:[1,0,0];
 const nx=Math.abs(n[0]),ny=Math.abs(n[1]),vertical=ny>nx,gap=gapOf(vertical);
 let fullFit=vertical?fitV:fitH;
 if(shell){fullFit=.3;for(let k=1;k>.3;k-=.02){const r=R*k,spread=r*gap;if(r+spread*nx<=w/2-8&&r+spread*ny<=h/2-4){fullFit=k;break;}}}
 const k=mix(1,fullFit,open),radius=R*k;
 const roomX=nx>1e-6?(w/2-radius-8)/nx:Infinity,roomY=ny>1e-6?(h/2-radius-4)/ny:Infinity;
 const spread=Math.max(0,Math.min(radius*gap,roomX,roomY))*open;
 const swing=bowlSwing(open,vertical);
 return {radius,vertical,spread,swing,reachX:spread*nx,reachY:spread*ny};
}

export type OpenCell={x:number;y:number;glyph:string;alpha:number;color:string;slot:number;r:number;c:number};
export type Bowls={
 wq:Q;hq:Q;sd:number;ux:number;uy:number;uz:number;invBody:number[];
};
/** The two bowls for a layout and a shell pose. `shell` is the ball's own pose: it is frozen while open, so the pattern on the
 * bowls is the pattern the ball had when it began to open. */
export function makeBowls(layout:Layout,shell:Q):Bowls[]{
 const du=layout.spread/layout.radius;
 return [-1,1].map(sd=>{
  // The aperture normal points out of the concave half, opposite its material
  // hemisphere. Rotate that normal toward +z (the viewer), independent of
  // the captured ball's roll, which half is upper, or which face is visible.
  // Derive the hinge in camera space, then convert to the material frame.
  const n=shellSeamNormal(shell),ax=-sd*n[1],ay=sd*n[0],len=Math.hypot(ax,ay);
  const angle=Math.atan2(len,-sd*n[2])*clamp(layout.swing/BOWL_OPEN_ANGLE);
  const axis=len>1e-9?inverseRotate(shell,ax/len,ay/len,0):[0,1,0,0];
  const hq=rotation(axis[0],axis[1],axis[2],angle),wq=normalized(mul(shell,hq));
  const [ux,uy,uz]=forwardRotate(shell,sd*du,0,0);
  return {hq,wq,sd,ux,uy,uz,invBody:inverseMatrix(wq)};
 });
}
/** World-space direction of the physical mouth, not a screen-space overlay. */
export function bowlMouthNormal(bowl:Bowls){return forwardRotate(bowl.wq,-bowl.sd,0,0).slice(0,3);}
export function bowlFacing(bowls:readonly Bowls[]){return bowls.map(b=>bowlMouthNormal(b)[2].toFixed(6)).join(',');}
/** The keep test for the answer window's letters: each bowl carries only its own half of the text. */
export function keepForBowl(_layout:Layout,bowl:Bowls,_shell:Q){
 // Answer-window coordinates are already local: its x coordinate is -u.
 return (u:number,_v:number,_depth:number)=>bowl.sd<0?u>=0:u<0;
}

/** Shared nearest-surface raycast for every shell animation. The hit is
 * expressed in both world and material coordinates, and includes bowl depth. */
export type ShellHit={z:number;kind:0|1|2;bh:number;side:number;dx:number;dy:number;dz:number;ox:number;oy:number;oz:number};
export const newShellHit=():ShellHit=>({z:-Infinity,kind:0,bh:0,side:0,dx:0,dy:0,dz:0,ox:0,oy:0,oz:0});
const rayLocal=[0,0,0];
export function castShell(bowls:readonly Bowls[],x:number,y:number,hit:ShellHit):boolean{
 hit.z=-Infinity;hit.kind=0;
 for(let i=0;i<bowls.length;i++){
  const h=bowls[i],dx=x-h.ux,dy=y-h.uy,rr=dx*dx+dy*dy;if(rr>=1)continue;
  const front=Math.sqrt(1-rr);
  for(let side=1;side>=-1;side-=2){
   const dz=front*side,z=dz+h.uz;if(z<=hit.z)continue;
   applyMatrix(h.invBody,dx,dy,dz,rayLocal);const half=h.sd*rayLocal[0];if(half<0)continue;
   hit.z=z;hit.kind=side===1?1:2;hit.bh=i;hit.side=half;hit.dx=dx;hit.dy=dy;hit.dz=dz;
   hit.ox=rayLocal[0];hit.oy=rayLocal[1];hit.oz=rayLocal[2];break;
  }
 }
 return hit.kind!==0;
}
/** Paint only the physical shell, including a material-space rim and interior ribs.
 * Used by the research galleries and disassembly without changing their internal objects. */
export function shellGlyph(hit:ShellHit,lightShift:number,rimAlpha:number,hasFortune:boolean,instrument=false,vertical=false){
 if(hit.side<SHELL_SEAM_WIDTH&&rimAlpha>.01)return {glyph:'=',accent:true,alpha:rimAlpha*.8};
 if(hit.kind===2){
  // inside of a bowl: the 42's ribbed mold with a lip, dense enough to read as a real wall at any cell size. The ribs turn with the opening's direction.
  const light=clamp(.38-hit.dz*.40+hit.dx*.24+hit.dy*.30),DEG=Math.PI/180,lat=Math.asin(clamp(hit.ox,-1,1))/DEG/15,lon=Math.atan2(hit.oy,hit.oz)/DEG/30;
  if(hit.side<.16)return {glyph:'=',accent:false,alpha:.78};
  if(Math.abs(lat-Math.round(lat))<.07)return {glyph:vertical?'-':'|',accent:false,alpha:.9};
  if(Math.abs(lon-Math.round(lon))<.05)return {glyph:vertical?'|':'-',accent:false,alpha:.8};
  return {glyph:inner[Math.min(5,Math.round((1-light)*5))],accent:false,alpha:.78};
 }
 const m=sampleBallMaterial(hit.dx,hit.dy,hit.dz,hit.ox,hit.oy,hit.oz,lightShift);
 return {glyph:m.windowFace?windowGlyph(m,instrument,hasFortune):m.glyph,accent:m.windowFace,alpha:m.windowFace?(m.rim?.60:m.triangleEdge?.58:.26):m.alpha};
}

export type OpenInput={
 cx:number;cy:number;cw:number;ch:number;
 startX:number;endX:number;startY:number;endY:number;
 layout:Layout;bowls:Bowls[];
 /** Pose of the sculpture (model to screen). */
 object:Q;sculpture:Sculpture;clock:number;
 lightShift:number;ink:string;accent:string;
 /** 0..1 brightness of the seam where the halves meet (the latch glint after closing). */
 rimAlpha:number;open:number;
 /** The answer window is lit (an oracle reading is on the ball). */
 hasFortune:boolean;
};
const v:number[]=[0,0,0],mo=[0,0,0],md=[0,0,0],shade:Shade={glyph:' ',accent:false,alpha:1};
/** Fill `cells` with the open ball. Cells are on the ball's lattice (rows and columns counted from startX and startY, as in the closed ball). */
export function fillOpenBall(cells:OpenCell[],a:OpenInput){
 const {cx,cy,cw,ch,layout,bowls,sculpture,clock,lightShift,ink,accent,rimAlpha,open}=a,R=layout.radius;
 const du=layout.spread/R,guideX=du?bowls[1].ux/du:0,guideY=du?bowls[1].uy/du:0,guideLength=Math.hypot(guideX,guideY);
 // the sculpture, in the ball's own units: it fits inside the closed shell
 const ms=(sculpture.fit??1)/sculpture.bound,mInv=inverseMatrix(a.object);
 applyMatrix(mInv,0,0,-1,v);md[0]=v[0]/ms;md[1]=-v[1]/ms;md[2]=v[2]/ms;
 const boundSq=(sculpture.bound*ms)**2;
 // free-floating points (thought sparks) are placed on the lattice first and win a cell only where nothing is in front of them
 const sparkAt=new Map<number,{z:number;a:number}>();
 if(open>.2&&sculpture.sparks)for(const sp of sculpture.sparks(clock)){
  const s3=forwardRotate(a.object,sp.x*ms,-sp.y*ms,sp.z*ms),col=Math.round((cx+s3[0]*R-a.startX)/cw),row=Math.round((cy+s3[1]*R-a.startY)/ch);
  const key=row*4096+col,old=sparkAt.get(key);if(!old||old.z<s3[2])sparkAt.set(key,{z:s3[2],a:sp.a*open});
 }
 // While open the shell is the frame and the sculpture is the picture: the shell is drawn lighter so the figure leads.
 const shellDim=1,shellHit=newShellHit();let ri=-1;
 for(let gy=a.startY;gy<a.endY;gy+=ch){ri++;let ci=-1;for(let gx=a.startX;gx<a.endX;gx+=cw){ci++;
  const X=(gx-cx)/R,Y=(gy-cy)/R;
  castShell(bowls,X,Y,shellHit);let bz=shellHit.z,kind:number=shellHit.kind;
  let sculpted=false;
  if(open>.002&&X*X+Y*Y<boundSq){
   applyMatrix(mInv,X,Y,2,v);mo[0]=v[0]/ms;mo[1]=-v[1]/ms;mo[2]=v[2]/ms;
   if(march(sculpture,mo[0],mo[1],mo[2],md[0],md[1],md[2])){const z=2-marched.t*ms;if(z>bz){bz=z;kind=4;sculpted=true;}}
  }
  const push=(glyph:string,color:string,alpha:number)=>{if(glyph!==' ')cells.push({x:gx,y:gy,glyph,alpha,color,slot:-1,r:ri,c:ci});};
  const spark=sparkAt.get(ri*4096+ci);if(spark&&spark.z>bz){push('*',accent,spark.a);continue;}
  if(kind===0){
   // exploded-view guide through the centres of both bowls
   if(open>.25&&guideLength>.1&&Math.abs(X*guideY-Y*guideX)/guideLength<Math.min(cw,ch)*.5/R&&Math.abs(X*guideX+Y*guideY)/guideLength<du*guideLength+1&&(ri+ci)%2===0)push('.',accent,.34*open);
   continue;
  }
  if(sculpted&&kind===4){
   // normal back to the screen for the same light the ball uses
   const aa=marched.nx,bb=-marched.ny,cc=marched.nz;
   const nx=mInv[0]*aa+mInv[3]*bb+mInv[6]*cc,ny=mInv[1]*aa+mInv[4]*bb+mInv[7]*cc,nz=mInv[2]*aa+mInv[5]*bb+mInv[8]*cc;
   const shine=clamp(.44+nz*.29-nx*.22-ny*.23);
   sculpture.shade(marched.x,marched.y,marched.z,marched.nx,marched.ny,marched.nz,shine,clock,shade);
   push(shade.glyph,shade.accent?accent:ink,shade.alpha);continue;
  }
  const material=shellGlyph(shellHit,lightShift,rimAlpha,a.hasFortune,false,layout.vertical);push(material.glyph,material.accent?accent:ink,material.alpha*shellDim);
 }}
}

/** Where a sculpture stands: its own starting attitude, then the page's scroll turning it about the screen's vertical, like a turntable. */
export function objectPose(sculpture:Sculpture,turn:number):Q{
 const {tilt,roll,yaw}=sculpture.start;
 return normalized(mul(rotation(0,1,0,turn),mul(rotation(1,0,0,tilt),mul(rotation(0,0,1,roll),rotation(0,1,0,yaw)))));
}
