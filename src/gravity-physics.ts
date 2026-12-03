export type Body={x:number;y:number;w:number;h:number;vx:number;vy:number;held?:boolean};
const clamp=(n:number,a:number,b:number)=>Math.min(Math.max(a,b),Math.max(a,n));
export function stepGravity(bodies:Body[],width:number,height:number,dt:number,g:number,ceiling=0,gx=0){
 const time=clamp(dt,0,1/60);
 for(const b of bodies){
  if(!b.held){b.vx+=gx*time;b.vy+=g*time;b.x+=b.vx*time;b.y+=b.vy*time;b.vx*=Math.exp(-.25*time);}
 }
 const wall=(b:Body)=>{
  if(b.x<0){b.x=0;b.vx=Math.abs(b.vx)*.27;if(gx<0&&b.vx<12)b.vx=0;}
  if(b.x+b.w>width){b.x=Math.max(0,width-b.w);b.vx=-Math.abs(b.vx)*.27;if(gx>0&&-b.vx<12)b.vx=0;}
  if(b.y<ceiling){b.y=ceiling;b.vy=Math.abs(b.vy)*.27;if(g<0){b.vx*=.8;if(Math.abs(b.vy)<12)b.vy=0;}}
  if(b.y+b.h>height){b.y=Math.max(ceiling,height-b.h);b.vy=-Math.abs(b.vy)*.22;b.vx*=gx?.995:.8;if(Math.abs(b.vy)<12)b.vy=0;}
 };
 for(let pass=0;pass<7;pass++){
  for(const b of bodies)wall(b);
  for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
   const a=bodies[i],b=bodies[j],dx=b.x+b.w/2-a.x-a.w/2,dy=b.y+b.h/2-a.y-a.h/2;
   const ox=(a.w+b.w)/2-Math.abs(dx),oy=(a.h+b.h)/2-Math.abs(dy);
   if(ox<=0||oy<=0||a.held&&b.held)continue;
   const vertical=oy<=ox,sign=(vertical?dy:dx)>=0?1:-1,depth=vertical?oy:ox;
   const ia=a.held?0:1/Math.max(1,a.w*a.h),ib=b.held?0:1/Math.max(1,b.w*b.h),total=ia+ib;
   const ca=depth*ia/total,cb=depth*ib/total;
   if(vertical){a.y-=sign*ca;b.y+=sign*cb;}else{a.x-=sign*ca;b.x+=sign*cb;}
   const rel=((vertical?b.vy:b.vx)-(vertical?a.vy:a.vx))*sign;
   if(rel<0){const impulse=-rel*1.16/total;
    if(vertical){a.vy-=impulse*ia*sign;b.vy+=impulse*ib*sign;a.vx*=.93;b.vx*=.93;}
    else{a.vx-=impulse*ia*sign;b.vx+=impulse*ib*sign;}
   }
  }
 }
 for(const b of bodies)wall(b);
}
