// Ephemeral glyphs inherit the actual gravity acceleration, without entering
// the rigid-body solver or changing the original lifetime/decay of the brush.
export type TraceMotion={x:number;y:number;vx:number;vy:number};
export function moveTrace(p:TraceMotion,dt:number,gx:number,gy:number,width:number,floor:number,ceiling:number){
 const t=Math.max(0,Math.min(.05,dt));
 p.x+=p.vx*t+gx*t*t/2;p.y+=p.vy*t+gy*t*t/2;p.vx+=gx*t;p.vy+=gy*t;
 if(p.x<0){p.x=0;p.vx=Math.abs(p.vx)*.25;}else if(p.x>width){p.x=width;p.vx=-Math.abs(p.vx)*.25;}
 if(p.y<ceiling){p.y=ceiling;p.vy=Math.abs(p.vy)*.22;}else if(p.y>floor){p.y=floor;p.vy=-Math.abs(p.vy)*.22;}
}
