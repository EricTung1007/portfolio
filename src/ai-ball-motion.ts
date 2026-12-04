// Mirror the homepage's left-tilted scroll axis in world/screen coordinates.
export type Quaternion=[number,number,number,number];
export type AngularVelocity=[number,number,number];
export const AI_IDLE_AXIS:AngularVelocity=[.5,-Math.sqrt(3)/2,0];
export const AI_IDLE_SPEED=.62;
export const AI_WINDOW:Quaternion=[0,1,0,0];
const norm=(q:Quaternion):Quaternion=>{const n=Math.hypot(...q)||1;return q.map(v=>v/n) as Quaternion;};
const mul=(a:Quaternion,b:Quaternion):Quaternion=>[
 a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
 a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
 a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
 a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
/** A damped angular motor retains velocity and pose across actual AI states.
 * Alignment targets the whole upright quaternion, not just its back normal. */
export function stepAIOrientation(q:Quaternion,velocity:AngularVelocity,dt:number,align:boolean){
 const t=Math.max(0,Math.min(.1,dt));
 let desired=AI_IDLE_AXIS.map(v=>v*AI_IDLE_SPEED) as AngularVelocity,angle=0;
 if(align){
  let error=mul(AI_WINDOW,[-q[0],-q[1],-q[2],q[3]]);
  if(error[3]<0)error=error.map(v=>-v) as Quaternion;
  const n=Math.hypot(error[0],error[1],error[2]);
  angle=2*Math.atan2(n,Math.max(0,error[3]));
  if(angle<.002&&Math.hypot(...velocity)<.02)return {q:AI_WINDOW.slice() as Quaternion,velocity:[0,0,0] as AngularVelocity,aligned:true};
  const speed=Math.min(4.8,angle*5.2);
  desired=n>1e-8?[error[0]*speed/n,error[1]*speed/n,error[2]*speed/n]:[0,0,0];
 }
 const weight=-Math.expm1(-t/(align?.065:.24));
 const next=velocity.map((v,i)=>v+(desired[i]-v)*weight) as AngularVelocity;
 const delta=velocity.map((v,i)=>(v+next[i])*.5*t) as AngularVelocity,a=Math.hypot(...delta),s=a?Math.sin(a/2)/a:0;
 return {q:norm(mul([delta[0]*s,delta[1]*s,delta[2]*s,Math.cos(a/2)],q)),velocity:next,aligned:false};
}
