export type Profession='ENGINEER'|'NURSE';
export const ROLE_TRANSITION_MS=540;
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
/** Resolve left to right, leaving unsettled positions as uppercase random letters. */
export function scrambleRole(target:Profession,progress:number,random=Math.random):string{
 if(progress>=1)return target;
 const resolved=Math.floor(Math.max(0,progress)*target.length);
 return Array.from(target,(letter,i)=>{
  if(i<resolved)return letter;
  const candidates=alphabet.replace(letter,'');
  return candidates[Math.min(candidates.length-1,Math.max(0,Math.floor(random()*candidates.length)))];
 }).join('');
}
export const roleArticle=(role:Profession)=>role==='ENGINEER'?'an':'a';
