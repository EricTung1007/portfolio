// Narrow declarations for the pinned MIT Matter.js distribution used by gravity.
export type Vector={x:number;y:number};
export type RigidBody={position:Vector;velocity:Vector;angle:number;angularVelocity:number;isSleeping:boolean;bounds:{min:Vector;max:Vector};id:number};
export type Constraint={pointA:Vector};
export type Engine={world:unknown;gravity:{x:number;y:number;scale:number};positionIterations:number;velocityIterations:number;constraintIterations:number};
type Options={isStatic?:boolean;restitution?:number;friction?:number;frictionStatic?:number;frictionAir?:number;density?:number;slop?:number;angle?:number};
declare const Matter:{
 Engine:{create(options?:{enableSleeping?:boolean;positionIterations?:number;velocityIterations?:number;constraintIterations?:number}):Engine;update(engine:Engine,dt:number):void;clear(engine:Engine):void};
 Bodies:{rectangle(x:number,y:number,w:number,h:number,options?:Options):RigidBody;circle(x:number,y:number,r:number,options?:Options):RigidBody};
 Body:{setVelocity(body:RigidBody,v:Vector):void;setAngularVelocity(body:RigidBody,v:number):void;setPosition(body:RigidBody,v:Vector):void;setAngle(body:RigidBody,v:number):void};
 Composite:{add(world:unknown,object:unknown):void;remove(world:unknown,object:unknown):void;clear(world:unknown,keepStatic?:boolean):void};
 Constraint:{create(options:{pointA:Vector;bodyB:RigidBody;pointB:Vector;length:number;stiffness:number;damping:number}):Constraint};
 Sleeping:{set(body:RigidBody,sleeping:boolean):void};
};
export default Matter;
