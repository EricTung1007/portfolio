// World-space rotations shared by the oracle, scroll motor, AI motor and pool camera.
export type Q=[number,number,number,number];
export const identity:Q=[0,0,0,1];
export const back:Q=[0,1,0,0];
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
/** Trapezoidal velocity: 12% gentle ramp at each end, constant speed through the middle.
 * Unlike smootherstep, peak velocity is only 1/.88 of the average. */
export function steadyProgress(value:number){
 const t=clamp(value,0,1),r=.12,v=1/(1-r);
 if(t<r)return v*t*t/(2*r);
 if(t>1-r)return 1-v*(1-t)*(1-t)/(2*r);
 return v*(t-r/2);
}
/** Advance toward a target without a distance-dependent speed spike. */
export function moveToward(current:number,target:number,maxStep:number){
 const delta=target-current;return current+Math.sign(delta)*Math.min(Math.abs(delta),Math.max(0,maxStep));
}
export const mul=(a:Q,b:Q):Q=>[
 a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
 a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
 a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
 a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
export function rotation(x:number,y:number,z:number,angle:number):Q{const s=Math.sin(angle/2);return [x*s,y*s,z*s,Math.cos(angle/2)];}
export function normalized(q:number[]):Q{const n=Math.hypot(...q)||1;return q.map(v=>v/n) as Q;}
export function forwardRotate(q:Q,x:number,y:number,z:number){return mul(mul(q,[x,y,z,0]),[-q[0],-q[1],-q[2],q[3]]);}
export function inverseRotate(q:Q,x:number,y:number,z:number){const v=mul(mul([-q[0],-q[1],-q[2],q[3]],[x,y,z,0]),q);return v;}
/** inverseRotate as a 3x3 matrix, built once per frame; apply with applyMatrix into a reused vector. */
export function inverseMatrix(q:Q):number[]{const [x,y,z,w]=q;return [1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)];}
export function applyMatrix(m:number[],x:number,y:number,z:number,out:number[]){out[0]=m[0]*x+m[1]*y+m[2]*z;out[1]=m[3]*x+m[4]*y+m[5]*z;out[2]=m[6]*x+m[7]*y+m[8]*z;return out;}
export function slerp(a:Q,b:Q,t:number):Q{let d=a.reduce((v,x,i)=>v+x*b[i],0);let target=b;if(d<0){target=b.map(x=>-x) as Q;d=-d;}if(d>.9995)return normalized(a.map((x,i)=>x+(target[i]-x)*t) as Q);const ang=Math.acos(clamp(d,-1,1)),s=Math.sin(ang);return a.map((x,i)=>(Math.sin((1-t)*ang)*x+Math.sin(t*ang)*target[i])/s) as Q;}
/** Angular-distance-limited alignment, with a brief braking region at the destination. */
export function alignAtSpeed(a:Q,b:Q,dt:number,rate=3.6):Q{
 const angle=2*Math.acos(clamp(Math.abs(a.reduce((sum,x,i)=>sum+x*b[i],0)),0,1));
 if(angle<.002)return b;
 const speed=Math.min(rate,Math.max(.35,Math.sqrt(2*rate*12*angle)));
 const travel=Math.max(0,dt)*speed;
 return travel>=angle?b:slerp(a,b,travel/angle);
}
export function roll(q:Q,dx:number,dy:number):Q{const length=Math.hypot(dx,dy);return length?normalized(mul(rotation(-dy/length,dx/length,0,length),q)):q;}
export function applyAngular(q:Q,v:[number,number,number]):Q{const a=Math.hypot(...v);return a?normalized(mul(rotation(v[0]/a,v[1]/a,v[2]/a,a),q)):q;}

/** The oracle consists of two material hemispheres: the immutable seam is local x=0.
 * This normal belongs to the same quaternion as the eight and the answer window. */
export const SHELL_SEAM_WIDTH=.05;
export function shellSeamNormal(q:Q):[number,number,number]{const n=forwardRotate(q,1,0,0);return [n[0],n[1],n[2]];}
export function shellSeamDistance(q:Q,x:number,y:number,z:number){const n=shellSeamNormal(q);return n[0]*x+n[1]*y+n[2]*z;}
/** Before opening, turn the same ball so its physical seam can separate in the
 * available screen direction. Use the nearest sign of the axis (<=90 degrees).
 * This changes the actual pose, never the seam's coordinates. */
export function seamPresentationPose(q:Q,vertical:boolean):Q{
 const n=shellSeamNormal(q),axis:[number,number,number]=vertical?[0,1,0]:[1,0,0];
 const d=n[0]*axis[0]+n[1]*axis[1]+n[2]*axis[2],sign=d<0?-1:1;
 const x=axis[0]*sign,y=axis[1]*sign,z=axis[2]*sign;
 const cross:[number,number,number]=[n[1]*z-n[2]*y,n[2]*x-n[0]*z,n[0]*y-n[1]*x],len=Math.hypot(...cross);
 return len<1e-9?q:normalized(mul(rotation(cross[0]/len,cross[1]/len,cross[2]/len,Math.atan2(len,Math.abs(d))),q));
}

/** The presentation pose for a scene that prints text across the seam (the 42 and the disassembly answer window). Of the two ways to lay the
 * seam along the screen's vertical, take the one that stacks the window's text top to bottom in reading order ("4" above "2"). */
export function readableSeamPose(q:Q,vertical:boolean):Q{
 const a=seamPresentationPose(q,vertical);
 if(!vertical)return a;
 const right=forwardRotate(a,-1,0,0);
 return right[1]>=0?a:normalized(mul(rotation(0,0,1,Math.PI),a));
}

/** Opening direction follows the viewport, not the aspect ratio of the ball canvas. */
export const prefersVerticalOpening=(viewportWidth:number,viewportHeight:number)=>viewportHeight>viewportWidth;
