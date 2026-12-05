// World-space rotations shared by the oracle, scroll motor, AI motor and pool camera.
export type Q=[number,number,number,number];
export const identity:Q=[0,0,0,1];
export const back:Q=[0,1,0,0];
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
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
export function roll(q:Q,dx:number,dy:number):Q{const length=Math.hypot(dx,dy);return length?normalized(mul(rotation(-dy/length,dx/length,0,length),q)):q;}
export function applyAngular(q:Q,v:[number,number,number]):Q{const a=Math.hypot(...v);return a?normalized(mul(rotation(v[0]/a,v[1]/a,v[2]/a,a),q)):q;}
