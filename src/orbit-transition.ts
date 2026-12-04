export type OrbitGeometry={x:number;y:number;radius:number;ring:number};
export type OrbitTransition={from:OrbitGeometry;to:OrbitGeometry;start:number;duration:number};
export function orbitFrame(t:OrbitTransition,now:number):OrbitGeometry{
 const u=Math.max(0,Math.min(1,(now-t.start)/Math.max(1,t.duration))),p=u*u*(3-2*u),mix=(a:number,b:number)=>a+(b-a)*p;
 return {x:mix(t.from.x,t.to.x),y:mix(t.from.y,t.to.y),radius:mix(t.from.radius,t.to.radius),ring:mix(t.from.ring,t.to.ring)};
}
