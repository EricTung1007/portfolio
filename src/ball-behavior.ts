export const ORACLE_ANSWERS=[
 ['It is certain','確定無疑'],['It is decidedly so','必定如此'],['Without a doubt','毫無疑問'],['Yes, definitely','肯定是'],['You may rely on it','可以相信'],
 ['As I see it, yes','依我看，是'],['Most likely','很有可能'],['Outlook good','前景良好'],['Yes','是'],['Signs point to yes','跡象顯示是'],
 ['Reply hazy, try again','答案不明，請再試'],['Ask again later','稍後再問'],['Better not tell you now','現在不宜告訴你'],['Cannot predict now','目前無法預測'],['Concentrate and ask again','專心再問一次'],
 ['Don’t count on it','別太指望'],['My reply is no','我的答案是：否'],['My sources say no','我的消息來源說不'],['Outlook not so good','前景不太好'],['Very doubtful','非常可疑'],['42','42']
] as const;
/** Seasonal readings. They are not on the twenty-face die: the first reading of a visit on a festival day is the greeting. */
export const SEASON_KINDS=['christmas','newyear','lny','pi','birthday'] as const;
export const SEASON_ANSWERS:Record<typeof SEASON_KINDS[number],readonly [string,string]>={
 christmas:['Merry Christmas','聖誕快樂'],newyear:['Happy New Year','元旦快樂'],lny:['Happy Lunar New Year','新年快樂'],pi:['3.14159265','3.14159265'],birthday:['It’s my birthday','今天是我的生日'],
};
export const seasonAnswerIndex=(kind:typeof SEASON_KINDS[number])=>ORACLE_ANSWERS.length+SEASON_KINDS.indexOf(kind);
export const ANSWER_COUNT=ORACLE_ANSWERS.length+SEASON_KINDS.length;
/** The pair of words for a reading index: a die face or a seasonal greeting. */
export function answerPair(index:number):readonly [string,string]{
 if(index<ORACLE_ANSWERS.length)return ORACLE_ANSWERS[index]??ORACLE_ANSWERS[0];
 return SEASON_ANSWERS[SEASON_KINDS[index-ORACLE_ANSWERS.length]]??ORACLE_ANSWERS[0];
}
const SEASON_NOTES:Record<typeof SEASON_KINDS[number],readonly [string,string]>={christmas:['12/25','12/25'],newyear:['1/1','1/1'],lny:['lunar 1/1','農曆 1/1'],pi:['3/14','3/14'],birthday:['10/7','10/7']};
/** The short line under the ball when a seasonal greeting shows, the same place the 42 reading shows its hex. */
export const seasonNote=(index:number,zh:boolean)=>index<ORACLE_ANSWERS.length?null:SEASON_NOTES[SEASON_KINDS[index-ORACLE_ANSWERS.length]]?.[zh?1:0]??null;
export const AIM_DWELL=550;
export const AIM_DOT=Math.cos(45*Math.PI/180);
export const REARM_DOT=Math.cos(65*Math.PI/180);
export const AIM_MAX_SPEED=.15;
// Frame-rate-independent, non-overshooting settle. Dragging cancels it immediately.
export const aimStep=(dt:number)=>1-Math.exp(-12*Math.max(0,dt));
export type OracleGate={since:number|null;revealed:boolean};
export function advanceOracle(gate:OracleGate,now:number,dot:number,angularSpeed:number,blocked:boolean){
 if(dot<REARM_DOT)return {since:null,revealed:false};
 if(gate.revealed)return gate;
 if(blocked||dot<AIM_DOT||angularSpeed>AIM_MAX_SPEED)return {since:null,revealed:false};
 const since=gate.since??now;
 return {since,revealed:now-since>=AIM_DWELL};
}
export const DRAIN_MS=2800;
export const GLYPH_LIMIT=2048;
/** A FIFO surface tape. Sequence numbers survive truncation of the stored suffix. */
export function tapeHead(current:number,target:number,dt:number){
 const lag=Math.max(0,target-current);
 return Math.min(target,Math.max(current,target-96)+Math.min(lag,Math.max(2,lag*9)*Math.max(0,dt)));
}
export function drainHead(start:number,count:number,capacity:number,elapsed:number){
 const t=Math.max(0,Math.min(1,elapsed/DRAIN_MS));
 // Monotonic motion, gently accelerates and eases to the last departing character.
 const eased=t*t*(3-2*t);
 return start+(Math.max(start,count+capacity)-start)*eased;
}
export function tapePosition(sequence:number,head:number,capacity:number){return sequence-head+capacity;}
export function oracleLines(text:string,zh:boolean){
 if(zh){const chars=Array.from(text);const lines:string[]=[];for(let i=0;i<chars.length;i+=5)lines.push(chars.slice(i,i+5).join(''));return lines;}
 const lines:string[]=[];let line='';
 for(const word of text.toUpperCase().split(' ')){
  if(line&&(line+' '+word).length>12){lines.push(line);line=word;}else line+=(line?' ':'')+word;
 }
 if(line)lines.push(line);return lines;
}
export function randomAnswerIndex(draw=()=>crypto.getRandomValues(new Uint32Array(1))[0]){
 // Include every answer (including the easter egg), without modulo bias.
 const count=ORACLE_ANSWERS.length,limit=Math.floor(4294967296/count)*count;
 let n:number;do{n=draw();}while(n>=limit);
 return n%count;
}

export function instrumentStatus(state:'idle'|'loading'|'thinking'|'ready'|'error',draining:boolean,zh:boolean){
 const label=state==='ready'&&draining?'done':state;
 const values={idle:['OFFLINE','未載入'],loading:['LOADING','載入中'],thinking:['GENERATING','生成中'],done:['DONE','完成'],ready:['READY','待命'],error:['ERROR','錯誤']} as const;
 return values[label][zh?1:0];
}


// Free spin is independent of auto-alignment. Exact exponential integration
// keeps the same rotation and velocity at different screen refresh rates.
export const SPIN_DAMPING=.95,SPIN_LIMIT=10,SPIN_STOP=.035;
export function spinStep(vx:number,vy:number,dt:number){
 const t=Math.max(0,dt),decay=Math.exp(-SPIN_DAMPING*t),travel=-Math.expm1(-SPIN_DAMPING*t)/SPIN_DAMPING;
 const x=vx*decay,y=vy*decay,stopped=Math.hypot(x,y)<SPIN_STOP;
 return {dx:vx*travel,dy:vy*travel,vx:stopped?0:x,vy:stopped?0:y};
}
export function sampleSpin(vx:number,vy:number,dx:number,dy:number,seconds:number){
 const dt=Math.max(.004,seconds),weight=1-Math.exp(-dt/.035);
 const tx=dx/dt,ty=dy/dt,speed=Math.hypot(tx,ty),factor=Math.min(1,SPIN_LIMIT/(speed||1));
 return {vx:vx+(tx*factor-vx)*weight,vy:vy+(ty*factor-vy)*weight};
}
export function releaseSpin(vx:number,vy:number,ageMs:number){
 const factor=ageMs>=180?0:Math.exp(-Math.max(0,ageMs-65)/45);
 return {vx:vx*factor,vy:vy*factor};
}

// Small physical responses, not extra labels. Pure functions for regression tests.
export function contactGlow(x:number,y:number){
 const r=Math.hypot(x,y);return Math.max(0,Math.min(1,(1.08-r)/.22));
}
export function contactEase(current:number,target:number,dt:number,tau=.075){
 return current+(target-current)*(-Math.expm1(-Math.max(0,dt)/tau));
}
export function loadRim(x:number,y:number,progress:number){
 const angle=(Math.atan2(x,-y)+Math.PI*2)%(Math.PI*2);
 return Math.max(0,Math.min(1,(Math.max(0,Math.min(1,progress))*Math.PI*2-angle)/.18));
}

// Virtual trackball: map the contact position onto a sphere, blending into a
// hyperbolic sheet outside its center. Edge drags naturally introduce axial twist.
type Vec3=[number,number,number];
function trackPoint(x:number,y:number):Vec3{
 const r2=x*x+y*y,z=r2<=.5?Math.sqrt(1-r2):.5/Math.sqrt(r2),n=Math.hypot(x,y,z)||1;
 return [x/n,y/n,z/n];
}
export function trackballDelta(ax:number,ay:number,bx:number,by:number):Vec3{
 const a=trackPoint(ax,ay),b=trackPoint(bx,by);
 const cross:Vec3=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const s=Math.hypot(...cross),dot=a.reduce((n,x,i)=>n+x*b[i],0);
 if(s<1e-8)return [0,0,0];
 const angle=Math.atan2(s,dot)/s;
 return [cross[0]*angle,cross[1]*angle,cross[2]*angle];
}
export function angularStep(v:Vec3,dt:number){
 const t=Math.max(0,dt),decay=Math.exp(-SPIN_DAMPING*t),travel=-Math.expm1(-SPIN_DAMPING*t)/SPIN_DAMPING;
 const next=v.map(x=>x*decay) as Vec3;
 return {delta:v.map(x=>x*travel) as Vec3,velocity:Math.hypot(...next)<SPIN_STOP?[0,0,0] as Vec3:next};
}
export function sampleAngular(v:Vec3,delta:Vec3,seconds:number):Vec3{
 const dt=Math.max(.004,seconds),weight=1-Math.exp(-dt/.035),speed=Math.hypot(...delta)/dt,factor=Math.min(1,SPIN_LIMIT/(speed||1));
 return v.map((x,i)=>x+(delta[i]/dt*factor-x)*weight) as Vec3;
}

// The shell and visible oracle share the same actual reading, not parallel random answers.
let lastReading:number|null=null;
export function recordReading(index:number){if(Number.isInteger(index)&&index>=0&&index<ANSWER_COUNT)lastReading=index;}
export function currentReading(){return lastReading;}
export function shellReading(draw?:()=>number){if(lastReading===null)recordReading(randomAnswerIndex(draw));return lastReading!;}

/** Inference applies a distinct motor impulse to the current quaternion.
 * Manual input and reduced motion take precedence. No simulated tokens. */
export function tokenFlowOwnsSurface(active:boolean,draining:boolean,glyphCount:number){return glyphCount>0&&(active||draining);}
/** Terminal cells are discrete, with one glyph per projected position. */
export function tapeCellIndex(sequence:number,head:number,capacity:number){return sequence-Math.floor(head)+capacity;}
export function visibleTapeCell(sequence:number,head:number,cells:readonly {protected:boolean}[]){const i=tapeCellIndex(sequence,head,cells.length);return i>=0&&i<cells.length&&!cells[i].protected?i:-1;}
export function inferenceMotor(current:number,thinking:boolean,dt:number){
 const target=thinking?3.8:0;
 const next=target+(current-target)*Math.exp(-Math.max(0,dt)/(thinking?.095:.32));
 return Math.abs(next-target)<.008?target:next;
}
