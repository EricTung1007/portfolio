export const ORACLE_ANSWERS=[
 ['It is certain','確定無疑'],['It is decidedly so','必定如此'],['Without a doubt','毫無疑問'],['Yes, definitely','肯定是'],['You may rely on it','可以相信'],
 ['As I see it, yes','依我看，是'],['Most likely','很有可能'],['Outlook good','前景良好'],['Yes','是'],['Signs point to yes','跡象顯示是'],
 ['Reply hazy, try again','答案不明，請再試'],['Ask again later','稍後再問'],['Better not tell you now','現在不宜告訴你'],['Cannot predict now','目前無法預測'],['Concentrate and ask again','專心再問一次'],
 ['Don’t count on it','別太指望'],['My reply is no','我的答案是：否'],['My sources say no','我的消息來源說不'],['Outlook not so good','前景不太好'],['Very doubtful','非常可疑'],['42','42']
] as const;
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
