export type TiltPermission='granted'|'denied'|'unavailable'|'retry';
type OrientationAPI={requestPermission?:()=>Promise<string>};
let pending:Promise<TiltPermission>|null=null,decision:TiltPermission|null=null;
export function canUseTilt(){
 return typeof DeviceOrientationEvent!=='undefined'&&(matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0);
}
// Call directly from the activating UI event, BEFORE importing the physics engine.
// Safari requires transient activation, which may expire while a chunk downloads.
export function requestTiltPermission(retry=false):Promise<TiltPermission>{
 if(!canUseTilt())return Promise.resolve('unavailable');
 if(pending)return pending;
 if(decision&&!retry)return Promise.resolve(decision);
 const api=DeviceOrientationEvent as unknown as OrientationAPI;
 if(typeof api.requestPermission!=='function')return Promise.resolve('granted');
 try{
  pending=Promise.resolve(api.requestPermission()).then<TiltPermission>(v=>v==='granted'?'granted':'denied').catch(()=>'retry' as const).then(v=>{pending=null;if(v==='granted'||v==='denied')decision=v;return v;});
  return pending;
 }catch{return Promise.resolve('retry');}
}
