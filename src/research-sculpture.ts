// The gallery uses the exact same three-dimensional sculpture as the reading ball.
// Each occupied ASCII cell is a ray hit with a physical depth and a shaded normal.
import {mul,normalized,forwardRotate,inverseMatrix,applyMatrix,type Q} from './ball-geometry.js';
import {objectPose} from './open-ball.js';
import {march,marched,type Sculpture,type Shade} from './topic-objects.js';
export type SculptureCell={x:number;y:number;z:number;glyph:string;accent:boolean;alpha:number};
export function projectResearchSculpture(s:Sculpture,view:Q,r:number,cw:number,ch:number,extent:number):SculptureCell[]{
 if(r<=0||cw<=0||ch<=0||extent<=0)return [];
 const pose=normalized(mul(view,objectPose(s,0))),inv=inverseMatrix(pose),scale=extent/s.bound;
 const v=[0,0,0],ray=[0,0,0],shade:Shade={glyph:' ',accent:false,alpha:1},out:SculptureCell[]=[];
 applyMatrix(inv,0,0,-1,ray);ray[1]=-ray[1];
 const nx=Math.ceil(r*extent/cw),ny=Math.ceil(r*extent/ch);
 for(let j=-ny;j<=ny;j++)for(let i=-nx;i<=nx;i++){
  const x=i*cw,y=j*ch,X=x/r,Y=y/r;if(X*X+Y*Y>extent*extent)continue;
  applyMatrix(inv,X,Y,2,v);
  if(!march(s,v[0]/scale,-v[1]/scale,v[2]/scale,ray[0],ray[1],ray[2]))continue;
  const n=forwardRotate(pose,marched.nx,-marched.ny,marched.nz),shine=Math.max(0,Math.min(1,.44+n[2]*.29-n[0]*.22-n[1]*.23));
  s.shade(marched.x,marched.y,marched.z,marched.nx,marched.ny,marched.nz,shine,0,shade);
  if(shade.glyph!==' ')out.push({x,y,z:2-marched.t*scale,glyph:shade.glyph,accent:shade.accent,alpha:shade.alpha});
 }
 return out;
}
export function researchSparks(s:Sculpture,view:Q,r:number,extent:number,clock:number){
 const pose=normalized(mul(view,objectPose(s,0))),scale=extent/s.bound;
 return (s.sparks?.(clock)??[]).map(p=>{const v=forwardRotate(pose,p.x*scale,-p.y*scale,p.z*scale);return {x:v[0]*r,y:v[1]*r,z:v[2],alpha:p.a};});
}
