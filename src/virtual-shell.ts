import {knowledge} from './data.js';
import {folders,resolvePath,lineDiff} from './shell-paths.js';
import {eggs} from './visitor-memory.js';
import {localizedKnowledge} from './localization.js';
let weeklyRows:(lang:Lang)=>string=()=>'';
export const registerWeeklyRows=(fn:(lang:Lang)=>string)=>{weeklyRows=fn;};
import {compareVisit,lastVisit,spoilerFile,previousVisit,discovered} from './visitor-memory.js';
import type {ShellResult} from './easter-eggs.js';
type Lang='en'|'zh';
const root=['projects/','experience/','research/','weekly/','CV.pdf','profile.en','profile.zh','.eggs/','.answer','.plan','.sig','.gravity','.dream','.morse','.history','.visit'];
const files=['projects','experience','research','weekly','profile.en','profile.zh'];
export const shellWords=['help','whoami','pwd','cd ','sbar','instrument','ls','ls -a','ls .eggs','cat ','cat .eggs/','tree','grep ','wc -l','diff profile.en profile.zh','find . -name \'.*\'','git blame','git diff --since-last-visit','cat .visit','billiards','disassemble','time travel','clear','exit',...files.map(f=>'cat '+f)];
function readFile(name:string,lang:Lang):string|null{
 const f=name.replace(/^~?\//,'').replace(/\/$/,'');const k=localizedKnowledge(lang);
 switch(f){
  case 'profile.en':return JSON.stringify(localizedKnowledge('en'),null,2);
  case 'profile.zh':return JSON.stringify(localizedKnowledge('zh'),null,2);
  case 'projects':return k.projects.map(p=>p.title+' | '+p.year+' | '+p.stack.join(', ')).join('\n');
  case 'experience':return k.experience.map(e=>e.period+' | '+e.role+' | '+e.company).join('\n');
  case 'research':return [...(k.publications??[]).map(p=>p.title+' | '+p.doi),...k.education.map(e=>e.institution+' | '+e.degree)].join('\n');
  case 'weekly':return weeklyRows(lang);
  default:return null;
 }
}
function words(s:string){const out:string[]=[];let token='',quote='',active=false;for(const c of s){if(quote){if(c===quote)quote='';else token+=c;active=true;}else if(c==='"'||c==="'"){quote=c;active=true;}else if(/\s/.test(c)){if(active){out.push(token);token='';active=false;}}else{token+=c;active=true;}}if(quote)return null;if(active)out.push(token);return out;}
function pipeline(s:string){const parts:string[]=[];let quote='',part='';for(const c of s){if(quote){part+=c;if(c===quote)quote='';}else if(c==='"'||c==="'"){quote=c;part+=c;}else if(c==='|'){parts.push(part.trim());part='';}else part+=c;}parts.push(part.trim());return quote||parts.some(p=>!p)||parts.length>8?null:parts;}
export function completeShell(input:string,cwd='~'){const names=[...root,...eggs.map(e=>'.eggs/'+e.id)];const local=names.map(n=>cwd==='~'?n:n.startsWith(cwd.slice(2)+'/')?n.slice(cwd.length-1):'../'+n);const verbs=['cat ','ls ','cd ','grep '];return [...new Set([...shellWords,...verbs.flatMap(v=>local.map(n=>v+n)),...verbs.flatMap(v=>names.map(n=>v+'~/'+n))])].filter(w=>w.startsWith(input));}
export function virtualCommand(input:string,lang:Lang,cwd='~'):ShellResult|null{
 const q=input.trim().replace(/^\$\s+/,'');const zh=lang==='zh',err=(s:string)=>({text:s});
 const parsed=words(q);
 if(q==='pwd')return {text:cwd};
 if(parsed?.[0]==='cd'&&parsed.length<=2){const dest=resolvePath(parsed[1]??'~',cwd);return folders.includes(dest)?{text:'',cwd:dest}:err(zh?'cd：沒有這個目錄':'cd: no such directory: '+(parsed[1]??''));}
 if(cwd!=='~'&&q==='ls')return cwd==='~/.eggs'?spoilerFile('ls .eggs',lang):{text:readFile(cwd.slice(2),lang)??'(empty)'};
 if(cwd!=='~'&&q==='ls -a')return cwd==='~/.eggs'?spoilerFile('ls .eggs',lang):{text:'.  ..\n'+(readFile(cwd.slice(2),lang)??'(empty)')};
 const candidate=parsed?.[0]==='cat'&&parsed[1]?resolvePath(parsed[1],cwd).slice(2):'';
 const spoiler=spoilerFile(candidate.startsWith('.eggs/')?'cat '+candidate+(parsed?.[2]==='--spoiler'?' --spoiler':''):q,lang);if(spoiler)return spoiler;
 if(q==='tree')return {text:'~\n'+root.map((name,i)=>(i===root.length-1?'└── ':'├── ')+name).join('\n')};
 if(q==='ls -a')return {text:'.  ..  '+root.join('  ')};
 if(q==='find . -name \'.*\''||q==='find . -name ".*"')return {text:root.filter(f=>f.startsWith('.')).join('\n')};
 if(q==='sbar')return {text:'SBAR',action:'sbar'};
 if(q==='instrument')return {text:'oracle / instrument',action:'instrument'};
 if(q==='cat .visit'||candidate==='.visit'){const prior=lastVisit(),current=previousVisit();return {text:prior?('last session  '+new Date(prior.at).toISOString()+'\nrevision      '+prior.commit+'\nroute         '+prior.route+'\nscroll        '+Math.round(prior.scroll)+' px\nvisited articles\n'+(current?.read.join('\n')||'(none)')+'\noracle quaternion '+(current?.pose?.map(n=>n.toFixed(3)).join(' ')??'(unset)')+'\n.eggs         '+discovered().length+' found'):(zh?'沒有前次造訪紀錄。':'No previous visit.')};}
 if(q==='git blame')return {text:zh?'顯示公開履歷來源。':'Inspect provenance of public profile records.',action:'blame'};
 if(q==='git diff --since-last-visit'){const url=compareVisit(typeof __BUILD_COMMIT__==='string'?__BUILD_COMMIT__:'dev'),prior=lastVisit();return {text:!prior?(zh?'尚無前次造訪紀錄。':'No previous visit.'):url?(zh?'前次版本：':'Previous revision: ')+prior.commit:(zh?'版本未改變，或目前為開發版本。':'No revision change, or development build.'),...(url?{href:url,label:'git diff'}:{})};}
 if(q==='billiards'||q==='billiards --8ball'||q==='pool')return {text:'rack / 8ball',action:'billiards'};
 if(q==='disassemble'||q==='disassemble 8ball')return {text:'oracle / D20',action:'disassemble'};
 if(q==='ls')return {text:root.filter(f=>!f.startsWith('.')).join('  ')};


 if(q==='cat CV.pdf')return {text:'CV.pdf',href:(import.meta.env?.BASE_URL??'./')+(lang==='zh'?'CV_zh_TW.pdf':'CV.pdf'),label:'CV.pdf'};
 const parts=pipeline(q);if(!parts)return q.includes('|')?err('syntax error'):null;
 if(parts.length===1&&!(parsed?.[0]==='cat'&&candidate&&readFile(candidate,lang)!==null)&&!/^(diff |ls |grep )/.test(q))return null;
 let data='';
 for(let i=0;i<parts.length;i++){
  const args=words(parts[i]);if(!args?.length)return err('syntax error');const [cmd,...a]=args;
  if(cmd==='cat'&&i===0&&a.length===1){const v=readFile(resolvePath(a[0],cwd).slice(2),lang);if(v===null)return err('cat: no such file');data=v;}
  else if(cmd==='ls'&&i===0){if(!a.length||a[0]==='-a')data=root.filter(f=>a[0]==='-a'||!f.startsWith('.')).join('\n');else{const v=readFile(resolvePath(a[0],cwd).slice(2),lang);if(v===null)return err('ls: no such file');data=v;}}
  else if(cmd==='grep'&&(a.length===1||i===0&&a.length===2)){if(i===0){if(a.length!==2)return err('usage: grep PATTERN FILE');const v=readFile(resolvePath(a[1],cwd).slice(2),lang);if(v===null)return err('grep: no such file');data=v;}data=data.split('\n').filter(l=>l.toLowerCase().includes(a[0].toLowerCase())).join('\n');}
  else if(cmd==='wc'&&i>0&&a.length===1&&a[0]==='-l')data=String(data?data.split('\n').length:0);
  else if(cmd==='diff'&&i===0&&a.length===2){const x=readFile(a[0],lang),y=readFile(a[1],lang);if(x===null||y===null)return err('diff: no such file');data='--- '+a[0]+'\n+++ '+a[1]+'\n'+lineDiff(x,y);}
  else return err('command not found · read-only virtual shell');
 }
 return {text:data||'(empty)'};
}
