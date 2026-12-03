export const ORACLE_ANSWERS=[
 ['It is certain','確定無疑'],['It is decidedly so','必定如此'],['Without a doubt','毫無疑問'],['Yes, definitely','肯定是'],['You may rely on it','可以相信'],
 ['As I see it, yes','依我看，是'],['Most likely','很有可能'],['Outlook good','前景良好'],['Yes','是'],['Signs point to yes','跡象顯示是'],
 ['Reply hazy, try again','答案不明，請再試'],['Ask again later','稍後再問'],['Better not tell you now','現在不宜告訴你'],['Cannot predict now','目前無法預測'],['Concentrate and ask again','專心再問一次'],
 ['Don’t count on it','別太指望'],['My reply is no','我的答案是否'],['My sources say no','我的消息來源說不'],['Outlook not so good','前景不太好'],['Very doubtful','非常可疑']
] as const;
export const AIM_DWELL=3000;
export const AIM_DOT=Math.cos(25*Math.PI/180);
export const REARM_DOT=Math.cos(55*Math.PI/180);
export type OracleGate={since:number|null;revealed:boolean};
export function advanceOracle(gate:OracleGate,now:number,dot:number,angularSpeed:number,blocked:boolean){
 if(dot<REARM_DOT)return {since:null,revealed:false};
 if(gate.revealed)return gate;
 if(blocked||dot<AIM_DOT||angularSpeed>.10)return {since:null,revealed:false};
 const since=gate.since??now;
 return {since,revealed:now-since>=AIM_DWELL};
}
export const DRAIN_MS=2200;
export function drainOpacity(elapsed:number,seed:number){
 const start=Math.max(0,Math.min(1,seed))*1050;
 const f=Math.max(0,Math.min(1,(elapsed-start)/(DRAIN_MS-1050)));
 return 1-f*f*(3-2*f);
}
export function randomAnswerIndex(){
 // Rejection sampling avoids modulo bias.
 const n=new Uint32Array(1),limit=Math.floor(4294967296/20)*20;
 do{crypto.getRandomValues(n);}while(n[0]>=limit);
 return n[0]%20;
}
