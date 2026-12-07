// The ball opened. Two real bowls, ray-cast cell by cell on the ball's own glyph lattice, exactly as the 42 scene draws them
// (forty-two.tsx): they slide apart and swing open about 29 degrees, the outside is the ball's own material, the inside shows
// the ribs of a mold, and the sculpture that was inside all along is uncovered, never assembled.
// This module only fills a cell list. eight-ball.tsx keeps ownership of the canvas, the pose and the paint, so the ball
// stays one object: same canvas, same shell pose, same lattice, same text cuts.
import {normalized,mul,rotation,inverseMatrix,applyMatrix,forwardRotate,type Q} from './ball-geometry.js';
import {sampleBallMaterial,windowGlyph} from './ball-material.js';
import {march,marched,type Sculpture,type Shade} from './topic-objects.js';

const clamp=(n:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
/** The same smootherstep the 42 timeline uses. */
export const ease=(n:number)=>{const t=clamp(n);return t*t*t*(t*(t*6-15)+10);};
const inner=' .,:;';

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
export function bowlLayout(w:number,h:number,R:number,open:number):Layout{
 // Each bowl's centre moves `gap` radii from the ball's centre. A wide screen gives the full 1.3; a small one lets the pair sit closer
 // (the sculpture is then partly behind the bowls, like looking into a clam) rather than shrinking the ball to nothing.
 const gapAt=(k:number)=>mix(.85,1.3,clamp((k-.5)/.35));
 const fit=(avail:number)=>{for(let k=1;k>.5;k-=.02)if(k*R*(1+gapAt(k))<=avail)return k;return .5;};
 const fitH=fit(w/2-8),fitV=fit(h/2-4);
 const vertical=fitV>fitH+.08;
 const k=mix(1,vertical?fitV:fitH,open),radius=R*k;
 const room=vertical?h/2-radius-4:w/2-radius-8;
 const spread=Math.max(0,Math.min(radius*gapAt(vertical?fitV:fitH),room))*open;
 const swing=.5*ease((open-.15)/.85);
 return {radius,vertical,spread,swing,reachX:vertical?0:spread,reachY:vertical?spread:0};
}

export type OpenCell={x:number;y:number;glyph:string;alpha:number;color:string;slot:number;r:number;c:number};
export type Bowls={
 wq:Q;hq:Q;sd:number;ux:number;uy:number;inv0:number[];invBody:number[];
};
/** The two bowls for a layout and a shell pose. `shell` is the ball's own pose: it is frozen while open, so the pattern on the
 * bowls is the pattern the ball had when it began to open. */
export function makeBowls(layout:Layout,shell:Q):Bowls[]{
 const du=layout.spread/layout.radius,ax=layout.vertical?0:1,ay=layout.vertical?1:0;
 return [-1,1].map(sd=>{
  const hq=layout.vertical?rotation(1,0,0,-sd*layout.swing):rotation(0,1,0,sd*layout.swing);
  const wq=normalized(mul(hq,shell));
  return {hq,wq,sd,ux:sd*du*ax,uy:sd*du*ay,inv0:inverseMatrix(hq),invBody:inverseMatrix(wq)};
 });
}
/** The keep test for the answer window's letters: each bowl carries only its own half of the text. */
export function keepForBowl(layout:Layout,bowl:Bowls,shell:Q){
 const ax=layout.vertical?0:1,ay=layout.vertical?1:0;
 return (u:number,v:number,depth:number)=>{const n=forwardRotate(shell,-u,v,-depth),side=bowl.sd*(ax*n[0]+ay*n[1]);return bowl.sd<0?side>=0:side>0;};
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
const RIM=.05;
const v:number[]=[0,0,0],mo=[0,0,0],md=[0,0,0],shade:Shade={glyph:' ',accent:false,alpha:1};
/** Fill `cells` with the open ball. Cells are on the ball's lattice (rows and columns counted from startX and startY, as in the closed ball). */
export function fillOpenBall(cells:OpenCell[],a:OpenInput){
 const {cx,cy,cw,ch,layout,bowls,sculpture,clock,lightShift,ink,accent,rimAlpha,open}=a,R=layout.radius;
 const ax=layout.vertical?0:1,ay=layout.vertical?1:0,du=layout.spread/R;
 // the sculpture, in the ball's own units: it fits inside the closed shell
 const ms=.8/sculpture.bound,mInv=inverseMatrix(a.object);
 applyMatrix(mInv,0,0,-1,v);md[0]=v[0]/ms;md[1]=-v[1]/ms;md[2]=v[2]/ms;
 const boundSq=(sculpture.bound*ms)**2;
 // free-floating points (thought sparks) are placed on the lattice first and win a cell only where nothing is in front of them
 const sparkAt=new Map<number,{z:number;a:number}>();
 if(open>.2&&sculpture.sparks)for(const sp of sculpture.sparks(clock)){
  const s3=forwardRotate(a.object,sp.x*ms,-sp.y*ms,sp.z*ms),col=Math.round((cx+s3[0]*R-a.startX)/cw),row=Math.round((cy+s3[1]*R-a.startY)/ch);
  const key=row*4096+col,old=sparkAt.get(key);if(!old||old.z<s3[2])sparkAt.set(key,{z:s3[2],a:sp.a*open});
 }
 let ri=-1;
 for(let gy=a.startY;gy<a.endY;gy+=ch){ri++;let ci=-1;for(let gx=a.startX;gx<a.endX;gx+=cw){ci++;
  const X=(gx-cx)/R,Y=(gy-cy)/R;
  let bz=-9,kind=0,bh=0,rim=false,p0=0,p1=0,p2=0;
  for(let hi=0;hi<2;hi++){
   const H=bowls[hi],dx=X-H.ux,dy=Y-H.uy,rr=dx*dx+dy*dy;if(rr>=1)continue;
   const zc=Math.sqrt(1-rr);
   applyMatrix(H.inv0,dx,dy,zc,v);let side=H.sd*(ax*v[0]+ay*v[1]);
   if(side>=0){if(zc>bz){bz=zc;kind=1;bh=hi;rim=side<RIM;p0=dx;p1=dy;p2=zc;}}
   else{applyMatrix(H.inv0,dx,dy,-zc,v);side=H.sd*(ax*v[0]+ay*v[1]);if(side>=0&&-zc>bz){bz=-zc;kind=2;bh=hi;rim=side<RIM;p0=dx;p1=dy;p2=-zc;}}
  }
  let sculpted=false;
  if(open>.002&&X*X+Y*Y<boundSq){
   applyMatrix(mInv,X,Y,2,v);mo[0]=v[0]/ms;mo[1]=-v[1]/ms;mo[2]=v[2]/ms;
   if(march(sculpture,mo[0],mo[1],mo[2],md[0],md[1],md[2])){const z=2-marched.t*ms;if(z>bz){bz=z;kind=4;sculpted=true;}}
  }
  const push=(glyph:string,color:string,alpha:number)=>{if(glyph!==' ')cells.push({x:gx,y:gy,glyph,alpha,color,slot:-1,r:ri,c:ci});};
  const spark=sparkAt.get(ri*4096+ci);if(spark&&spark.z>bz){push('*',accent,spark.a);continue;}
  if(kind===0){
   // exploded-view guide through the centres of both bowls
   if(open>.25&&(layout.vertical?Math.abs(X)<cw*.5/R&&Math.round((gy-cy)/ch)%2===0&&Math.abs(Y)<du+1:Math.abs(Y)<ch*.5/R&&Math.round((gx-cx)/cw)%2===0&&Math.abs(X)<du+1))push('.',accent,.34*open);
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
  const H=bowls[bh];
  if(rim&&rimAlpha>.01){push('=',accent,rimAlpha*.8);continue;}
  applyMatrix(H.invBody,p0,p1,p2,v);
  if(kind===2){
   // inside of a bowl: sparse, with the ribs of a mold
   const light=clamp(.38-p2*.40+p0*.24+p1*.30),lat=Math.abs(v[1]*6-Math.round(v[1]*6)),lonUnit=Math.atan2(v[0],v[2])*6/Math.PI,lon=Math.abs(lonUnit-Math.round(lonUnit));
   if(lat<.05)push('-',ink,.55);
   else if(lon<.035)push('|',ink,.45);
   else push(inner[Math.min(4,Math.round((1-light)*4.2))],ink,.62);
   continue;
  }
  // outer surface of a bowl: the ball itself
  const m=sampleBallMaterial(p0,p1,p2,v[0],v[1],v[2],lightShift);
  push(m.windowFace?windowGlyph(m,false,a.hasFortune):m.glyph,m.windowFace?accent:ink,m.windowFace?(m.rim?.60:m.triangleEdge?.58:.26):m.alpha);
 }}
}

/** Where a sculpture stands: its own starting attitude, then the page's scroll turning it about the screen's vertical, like a turntable. */
export function objectPose(sculpture:Sculpture,turn:number):Q{
 const {tilt,roll,yaw}=sculpture.start;
 return normalized(mul(rotation(0,1,0,turn),mul(rotation(1,0,0,tilt),mul(rotation(0,0,1,roll),rotation(0,1,0,yaw)))));
}
