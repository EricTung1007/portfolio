export type GravityMode='earth'|'moon'|'zero'|'reverse';
export const gravityModes:GravityMode[]=['earth','moon','zero','reverse'];
export const acceleration:Record<GravityMode,number>={earth:1500,moon:260,zero:0,reverse:-1500};
export const gravityLabel:Record<GravityMode,string>={earth:'9.81',moon:'1.62',zero:'0',reverse:'-9.81'};
export function approachGravity(value:number,target:number,dt:number,reduced=false){
 if(reduced)return target;
 const next=target+(value-target)*Math.exp(-Math.max(0,dt)*7);
 return Math.abs(next-target)<1?target:next;
}
