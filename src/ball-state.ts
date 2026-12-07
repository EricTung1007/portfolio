// The oracle is one object. Home and orbit own its live state in turn;
// the pool simulation and the internal die have separate, intentional physics.
export type BallSnapshot={q:number[];spin:number[];answer:number|null};
let shared:BallSnapshot|null=null;
const valid=(v:number[]|undefined,n:number)=>!!v&&v.length===n&&v.every(Number.isFinite);
export function ballSnapshot(q:number[],spin:number[]=[0,0,0],answer:number|null=null):BallSnapshot{
 const norm=valid(q,4)?Math.hypot(...q):0;
 return {q:norm>.0001?q.map(v=>v/norm):[0,0,0,1],spin:valid(spin,3)?spin.slice():[0,0,0],answer:Number.isInteger(answer)&&answer!==null&&answer>=0?answer:null};
}
export const readBallState=()=>shared&&ballSnapshot(shared.q,shared.spin,shared.answer);
export function writeBallState(value:BallSnapshot){shared=ballSnapshot(value.q,value.spin,value.answer);}
export function clearBallState(){shared=null;}
/** The pose of the last frame a ball really painted, with the page-change turn and the boot pose included.
 * The stored pose above leaves those out on purpose (they are never the visitor's). Anything that mirrors the ball
 * on screen, such as the favicon, reads this one, so there is a single source of what the ball looks like now. */
let drawn:number[]|null=null;
export const writeDrawnPose=(q:readonly number[])=>{drawn=q.slice();};
export const readDrawnPose=()=>drawn;
export function canvasBallState(canvas:HTMLCanvasElement|null):BallSnapshot{
 if(!canvas?.dataset.q)return readBallState()??ballSnapshot([0,0,0,1]);
 const q=canvas.dataset.q.split(',').map(Number),v=canvas.dataset.spinVector?.split(',').map(Number),answer=canvas.dataset.answer;
 return ballSnapshot(q,v,answer===undefined||answer===''?null:Number(answer));
}
export function rotateScreen(state:BallSnapshot,angle:number,omega=state.spin[2]):BallSnapshot{
 const [x,y,z,w]=state.q,s=Math.sin(angle/2),c=Math.cos(angle/2);
 return ballSnapshot([c*x-s*y,c*y+s*x,c*z+s*w,c*w-s*z],[c*c*state.spin[0]-2*s*c*state.spin[1]-s*s*state.spin[0],2*s*c*state.spin[0]+(c*c-s*s)*state.spin[1],omega],state.answer);
}
export function restoreBallState(value:BallSnapshot){writeBallState(value);window.dispatchEvent(new CustomEvent('portfolio-ball-restored',{detail:readBallState()}));}
