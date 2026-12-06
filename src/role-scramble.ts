export type Profession='ENGINEER'|'NURSE';
export const ROLE_TRANSITION_MS=540;
const alphabet=Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
/** Resolve left to right, leaving unsettled positions as uppercase random letters. */
export function scrambleRole(target:Profession,progress:number,random=Math.random):string{
 if(progress>=1)return target;
 const resolved=Math.floor(Math.max(0,progress)*target.length);
 return Array.from(target,(letter,i)=>{
  if(i<resolved)return letter;
  const candidates=alphabet.filter(c=>c!==letter);
  return candidates[Math.min(candidates.length-1,Math.max(0,Math.floor(random()*candidates.length)))];
 }).join('');
}
export const roleArticle=(role:Profession)=>role==='ENGINEER'?'an':'a';

export type RoleLang='en'|'zh';
const ZH_ROLE:Record<Profession,string>={ENGINEER:'工程師',NURSE:'護理師'};
/** Neighbouring professions and tools: unsettled Chinese positions stay in the same field. */
const ZH_POOL=Array.from('工程師護理醫藥學生員碼電腦術照顧');
/** The fixed words in front of the changing profession. */
export const roleLead=(lang:RoleLang='en')=>lang==='zh'?'這不是':'This is not ';
/** The accessible sentence for both professions, whichever one is on screen. */
export const roleLabel=(lang:RoleLang='en')=>lang==='zh'?'這不是工程師。這不是護理師。':'This is not an engineer. This is not a nurse.';
/** Reduced motion shows both professions at once instead of alternating. */
export const roleBoth=(lang:RoleLang='en')=>lang==='zh'?'工程師 / 護理師':'an engineer / a nurse';

/** The article and profession resolve as one phrase, including its single space.
 * The complete visible English phrase uses lowercase letters. */
export const rolePhrase=(role:Profession,lang:RoleLang='en')=>lang==='zh'?ZH_ROLE[role]:roleArticle(role)+' '+role.toLowerCase();
export function scrambleRolePhrase(role:Profession,progress:number,random=Math.random,lang:RoleLang='en'):string{
 const target=rolePhrase(role,lang);
 if(progress>=1)return target;
 const letters=Array.from(target),resolved=Math.floor(Math.max(0,progress)*letters.length);
 return letters.map((letter,i)=>{
  if(i<resolved||letter===' ')return letter;
  const pool=lang==='zh'?ZH_POOL:letter===letter.toLowerCase()?alphabet.map(c=>c.toLowerCase()):alphabet;
  const candidates=pool.filter(c=>c!==letter);
  return candidates[Math.min(candidates.length-1,Math.max(0,Math.floor(random()*candidates.length)))];
 }).join('');
}
