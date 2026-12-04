export type OrbitGeometry={x:number;y:number;radius:number;ring:number};
export type OrbitTransition={from:OrbitGeometry;to:OrbitGeometry;start:number;duration:number};
export function orbitFrame(t:OrbitTransition,now:number):OrbitGeometry{
 const u=Math.max(0,Math.min(1,(now-t.start)/Math.max(1,t.duration))),p=u*u*(3-2*u),mix=(a:number,b:number)=>a+(b-a)*p;
 return {x:mix(t.from.x,t.to.x),y:mix(t.from.y,t.to.y),radius:mix(t.from.radius,t.to.radius),ring:mix(t.from.ring,t.to.ring)};
}

/** Fit the complete orbit, including the tilted ring and glyph margins, into the
 * current visual viewport. Coordinates stay relative to the physical layer. */
export function orbitTargetBox(left:number,top:number,width:number,height:number,headerBottom:number,dockTop:number):OrbitGeometry{
 const l=left+8,r=left+Math.max(0,width-8),t=Math.max(top+8,headerBottom+8),b=Math.max(t,Math.min(top+height-8,dockTop-8));
 const available=Math.max(0,Math.min(r-l,b-t));
 return {x:(l+r)/2,y:(t+b)/2,radius:Math.max(1,(available/2-8)/1.78),ring:1};
}
