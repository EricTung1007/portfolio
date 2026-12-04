import Matter,{type RigidBody,type Constraint} from './vendor/matter.js';
export type Body={x:number;y:number;w:number;h:number;vx:number;vy:number;angle?:number;omega?:number;circle?:boolean;held?:boolean};
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));

/** Positions are CSS pixels, velocities px/s, angles radians. Rendering never determines collision state. */
export class GravitySimulation{
 private engine=Matter.Engine.create({enableSleeping:true,positionIterations:10,velocityIterations:8,constraintIterations:3});
 private rigid=new Map<Body,RigidBody>();
 private grab:Constraint|null=null;
 private grabbed:RigidBody|null=null;
 private detached=new Set<Body>();
 detach(p:Body){const b=this.rigid.get(p);if(!b||this.detached.has(p))return;this.release();Matter.Composite.remove(this.engine.world,b);this.detached.add(p);}
 attach(p:Body){const b=this.rigid.get(p);if(!b||!this.detached.delete(p))return;Matter.Body.setPosition(b,{x:p.x+p.w/2,y:p.y+p.h/2});Matter.Body.setAngle(b,p.angle??0);Matter.Body.setVelocity(b,{x:p.vx/60,y:p.vy/60});Matter.Body.setAngularVelocity(b,(p.omega??0)/60);Matter.Sleeping.set(b,false);Matter.Composite.add(this.engine.world,b);}
 wake(){for(const body of this.rigid.values())Matter.Sleeping.set(body,false);}
 constructor(readonly bodies:Body[],readonly width:number,readonly height:number,readonly ceiling=0){
  const options={isStatic:true,friction:.72,frictionStatic:.9,restitution:.12};
  const thickness=128;
  Matter.Composite.add(this.engine.world,[
   Matter.Bodies.rectangle(-thickness/2,(height+ceiling)/2,thickness,height-ceiling+2*thickness,options),
   Matter.Bodies.rectangle(width+thickness/2,(height+ceiling)/2,thickness,height-ceiling+2*thickness,options),
   Matter.Bodies.rectangle(width/2,ceiling-thickness/2,width+2*thickness,thickness,options),
   Matter.Bodies.rectangle(width/2,height+thickness/2,width+2*thickness,thickness,options)
  ]);
  for(const p of bodies){
   const opts={friction:.48,frictionStatic:.68,frictionAir:.012,restitution:.16,density:.001,slop:.05,angle:p.angle??0};
   const cx=p.x+p.w/2,cy=p.y+p.h/2;
   const body=p.circle?Matter.Bodies.circle(cx,cy,Math.min(p.w,p.h)/2,opts):Matter.Bodies.rectangle(cx,cy,p.w,p.h,opts);
   Matter.Body.setVelocity(body,{x:p.vx/60,y:p.vy/60});
   Matter.Body.setAngularVelocity(body,(p.omega??0)/60);
   this.rigid.set(p,body);Matter.Composite.add(this.engine.world,body);
  }
 }
 step(dt:number,gy:number,gx=0){
  // Matter integrates milliseconds and gravity is expressed in px/ms².
  const g=this.engine.gravity,changed=Math.abs(g.x-gx/1000)+Math.abs(g.y-gy/1000)>.12;
  g.scale=.001;g.x=gx/1000;g.y=gy/1000;
  if(changed)for(const body of this.rigid.values())Matter.Sleeping.set(body,false);
  Matter.Engine.update(this.engine,clamp(dt,0,1/60)*1000);
  for(const [p,b] of this.rigid){if(this.detached.has(p))continue;
   p.x=b.position.x-p.w/2;p.y=b.position.y-p.h/2;p.vx=b.velocity.x*60;p.vy=b.velocity.y*60;p.angle=b.angle;p.omega=b.angularVelocity*60;
  }
 }
 hold(p:Body,x:number,y:number){
  this.release();const b=this.rigid.get(p);if(!b||this.detached.has(p))return;
  Matter.Sleeping.set(b,false);this.grabbed=b;
  this.grab=Matter.Constraint.create({pointA:{x,y},bodyB:b,pointB:{x:x-b.position.x,y:y-b.position.y},length:0,stiffness:.25,damping:.18});
  Matter.Composite.add(this.engine.world,this.grab);
 }
 move(x:number,y:number){if(this.grab){this.grab.pointA.x=x;this.grab.pointA.y=y;}if(this.grabbed)Matter.Sleeping.set(this.grabbed,false);}
 release(vx?:number,vy?:number){
  if(this.grab)Matter.Composite.remove(this.engine.world,this.grab);
  if(this.grabbed&&vx!==undefined&&vy!==undefined){
   const b=this.grabbed;Matter.Body.setVelocity(b,{x:clamp(b.velocity.x*.45+vx/60*.55,-36,36),y:clamp(b.velocity.y*.45+vy/60*.55,-36,36)});
  }
  this.grab=null;this.grabbed=null;
 }
 dispose(){this.release();Matter.Composite.clear(this.engine.world,false);Matter.Engine.clear(this.engine);this.rigid.clear();}
}
