import {W,H,R,POCKET} from './billiards-engine.js';
export type Camera={scale:number;x:number;y:number;vertical:boolean};
export function tableLayout(width:number,height:number,portrait?:boolean):Camera{
 // Preserve the table's 2:1 physical aspect ratio. Rotate the camera, never the match.
 const vertical=portrait??(height>width*1.12);
 const tw=vertical?H:W,th=vertical?W:H;
 const padding=Math.max(6,Math.min(24,Math.min(width,height)*.032));
 // Include all six pocket rims and the rail diamonds in the visible rectangle.
 const scale=Math.max(.01,Math.min((width-padding*2)/(tw+2*POCKET*1.12),(height-padding*2)/(th+2*POCKET*1.12)));
 return {scale,x:(width-tw*scale)/2,y:(height-th*scale)/2,vertical};
}
export function projected(x:number,y:number,vertical:boolean){return vertical?{x:y,y:W-x}:{x,y};}
export function toScreen(c:Camera,x:number,y:number){const p=projected(x,y,c.vertical);return {x:c.x+p.x*c.scale,y:c.y+p.y*c.scale};}
export function toTable(c:Camera,x:number,y:number){const a=(x-c.x)/c.scale,b=(y-c.y)/c.scale;return c.vertical?{x:W-b,y:a}:{x:a,y:b};}
export function aimAt(cx:number,cy:number,x:number,y:number,previous:number,scale:number){
 // Touches on the cue ball itself do not unexpectedly flip the cue.
 return Math.hypot(x-cx,y-cy)<Math.max(R*.55,7/scale)?previous:Math.atan2(y-cy,x-cx);
}
