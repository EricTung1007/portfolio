import {suggestRoute,fnv1a} from './hidden-helpers.js';
import {folders,resolvePath,lineDiff} from './shell-paths.js';
import {localizedKnowledge} from './localization.js';
import {compareVisit,lastVisit,spoilerFile,previousVisit,discovered,eggs,clearVisitMemory} from './visitor-memory.js';
import {manPageNames} from './man-pages.js';
import type {ShellResult} from './easter-eggs.js';
type Lang='en'|'zh';
type WeeklyFile={slug:string;title:string;date:string;body:string};
let weeklyFiles:(lang:Lang)=>WeeklyFile[]=()=>[];
let weeklyRows:(lang:Lang)=>string=()=>'';
export const registerWeeklyRows=(fn:(lang:Lang)=>string)=>{weeklyRows=fn;};
export const registerWeeklyFiles=(fn:(lang:Lang)=>WeeklyFile[])=>{weeklyFiles=fn;};
const root=['projects/','experience/','research/','weekly/','CV.pdf','profile.en','profile.zh','.eggs/','.answer','.plan','.sig','.gravity','.dream','.morse','.history','.visit'];
const aggregate=['projects','experience','research','weekly','profile.en','profile.zh'];
export const shellWords=['help','man ','man portfolio','rss','whoami','pwd','cd ','ls','ls -a','ls .eggs','cat ','cat .eggs/','tree','grep ','wc -l','checksum ','diff profile.en profile.zh','find . -name \'.*\'','git blame','git diff --since-last-visit','cat .visit','billiards','disassemble','pong','pendulum','minerva','minerva --documents','minerva -d','ouroboros','ouroboros --documents','ouroboros -d','time travel','clear','exit','sbar','instrument','moon','forget','haptics','haptics off','haptics on','gravity enabled','gravity moon','gravity zero','gravity space','gravity reverse','gravity australia','gravity aus','gravity reset','gravity off',...aggregate.map(f=>'cat '+f)];
const slug=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function records(lang:Lang){
 const k=localizedKnowledge(lang),canonical=localizedKnowledge('en'),out=new Map<string,string>();
 k.projects.forEach((p,i)=>out.set('projects/'+String(i+1).padStart(2,'0')+'-'+slug(canonical.projects[i].title)+'.json',JSON.stringify(p,null,2)));
 k.experience.forEach((e,i)=>out.set('experience/'+String(i+1).padStart(2,'0')+'-'+slug(canonical.experience[i].company)+'.json',JSON.stringify(e,null,2)));
 (k.publications??[]).forEach((p,i)=>out.set('research/pub-'+String(i+1).padStart(2,'0')+'.json',JSON.stringify(p,null,2)));
 k.education.forEach((e,i)=>out.set('research/edu-'+String(i+1).padStart(2,'0')+'.json',JSON.stringify(e,null,2)));
 weeklyFiles(lang).forEach(p=>out.set('weekly/'+p.slug+'.md',p.body));
 return out;
}
function readFile(name:string,lang:Lang):string|null{
 const f=name.replace(/^~?\/?/,'').replace(/\/$/,'');const k=localizedKnowledge(lang);
 switch(f){
  case 'profile.en':return JSON.stringify(localizedKnowledge('en'),null,2);
  case 'profile.zh':return JSON.stringify(localizedKnowledge('zh'),null,2);
  case 'projects':return k.projects.map(p=>p.title+' | '+p.year+' | '+p.stack.join(', ')).join('\n');
  case 'experience':return k.experience.map(e=>e.period+' | '+e.role+' | '+e.company).join('\n');
  case 'research':return [...(k.publications??[]).map(p=>p.title+' | '+p.doi),...k.education.map(e=>e.institution+' | '+e.degree)].join('\n');
  case 'weekly':return weeklyRows(lang);
  default:return records(lang).get(f)??null;
 }
}
function listDir(path:string,lang:Lang,all=false):string|null{
 if(path==='~')return [...(all?['.','..']:[]),...root.filter(n=>all||!n.startsWith('.'))].join('\n');
 if(path==='~/.eggs')return spoilerFile('ls .eggs',lang)?.text??'';
 if(!folders.includes(path))return null;
 const prefix=path.slice(2)+'/';return [...(all?['.','..']:[]),...Array.from(records(lang).keys()).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length))].join('\n');
}
function words(s:string){const out:string[]=[];let token='',quote='',active=false;for(const c of s){if(quote){if(c===quote)quote='';else token+=c;active=true;}else if(c==='"'||c==="'"){quote=c;active=true;}else if(/\s/.test(c)){if(active){out.push(token);token='';active=false;}}else{token+=c;active=true;}}if(quote)return null;if(active)out.push(token);return out;}
function pipeline(s:string){const parts:string[]=[];let quote='',part='';for(const c of s){if(quote){part+=c;if(c===quote)quote='';}else if(c==='"'||c==="'"){quote=c;part+=c;}else if(c==='|'){parts.push(part.trim());part='';}else part+=c;}parts.push(part.trim());return quote||parts.some(p=>!p)||parts.length>8?null:parts;}
export function completeShell(input:string,cwd='~',lang:Lang='en'){
 const names=[...root,...records(lang).keys(),...eggs.map(e=>'.eggs/'+e.id)];
 const local=names.map(n=>cwd==='~'?n:n.startsWith(cwd.slice(2)+'/')?n.slice(cwd.length-1):'../'+n);
 const verbs=['cat ','ls ','cd ','grep ','checksum '];return [...new Set([...shellWords,...manPageNames.map(n=>'man '+n),...verbs.flatMap(v=>local.map(n=>v+n)),...verbs.flatMap(v=>names.map(n=>v+'~/'+n))])].filter(w=>w.startsWith(input));
}
export function virtualCommand(input:string,lang:Lang,cwd='~'):ShellResult|null{
 const q=input.trim().replace(/^\$\s+/,'');const zh=lang==='zh',err=(s:string)=>({text:s});
 const parsed=words(q);
 const noFile=(verb:string,path:string)=>{const full=resolvePath(path,cwd).slice(2),leaf=full.split('/').pop()??'',parent=full.slice(0,Math.max(0,full.length-leaf.length));const options=[...root,...records(lang).keys()].filter(n=>!n.startsWith('.')&&n.startsWith(parent)).map(n=>({name:n.slice(parent.length).replace(/\/$/,''),path:n})).filter(n=>!n.name.includes('/'));const guess=suggestRoute(leaf,options);return err(verb+': '+(zh?'找不到檔案或目錄':'no such file or directory')+' · '+path+(guess?'\n'+(zh?'你是不是想找：':'did you mean: ')+verb+' ~/'+guess.path:''));};
 if(q==='pwd')return {text:cwd};
 if(parsed?.[0]==='checksum'&&parsed.length===2){const file=resolvePath(parsed[1],cwd).slice(2);if(file.startsWith('.'))return noFile('checksum',parsed[1]);const body=readFile(file,lang);return body===null?noFile('checksum',parsed[1]):{text:'FNV-1a '+fnv1a(body)+'  '+file};}
 if(parsed?.[0]==='cd'&&parsed.length<=2){const dest=resolvePath(parsed[1]??'~',cwd);return folders.includes(dest)?{text:'',cwd:dest}:noFile('cd',parsed[1]??'');}
 const candidate=parsed?.[0]==='cat'&&parsed[1]?resolvePath(parsed[1],cwd).slice(2):'';
 const spoiler=spoilerFile(candidate.startsWith('.eggs/')?'cat '+candidate+(parsed?.[2]==='--spoiler'?' --spoiler':''):q,lang);if(spoiler)return spoiler;
 if(q==='tree'||q==='tree .'){const dir=listDir(cwd,lang,true);if(cwd==='~/.eggs')return {text:dir??''};const rows=(dir??'').split('\n').filter(n=>n!=='.'&&n!=='..');return {text:cwd+'\n'+rows.map((n,i)=>(i===rows.length-1?'└── ':'├── ')+n).join('\n')};}
 if(q==='ls'||q==='ls -a'){const dir=listDir(cwd,lang,q==='ls -a');return {text:cwd==='~'?dir?.replace(/\n/g,'  ')??'':dir??''};}
 if(q==='find . -name \'.*\''||q==='find . -name ".*"')return {text:root.filter(f=>f.startsWith('.')).join('\n')};
 if(q==='sbar')return {text:'SBAR',action:'sbar'};
 if(q==='instrument')return {text:'oracle / instrument',action:'instrument'};
 if(q==='forget')return {text:zh?'清除本機的造訪、閱讀、占卜球與彩蛋紀錄：forget --confirm。保留撞球存檔、指令歷史及語言與主題設定。':'Clear local visit, reading, oracle and discovery history: forget --confirm. Pool save, shell recall and language/theme preferences are kept.'};
 if(q==='forget --confirm'){clearVisitMemory();window.dispatchEvent(new Event('portfolio-memory-cleared'));return {text:zh?'已清除本機造訪、閱讀及彩蛋紀錄。':'Local visit, reading and discovery history cleared.'};}
 if(q==='cat .visit'||candidate==='.visit'){const prior=lastVisit(),current=previousVisit();return {text:prior?('last session  '+new Date(prior.at).toISOString()+'\nrevision      '+prior.commit+'\nroute         '+prior.route+'\nscroll        '+Math.round(prior.scroll)+' px\nvisited articles\n'+(current?.read.join('\n')||'(none)')+'\noracle quaternion '+(current?.pose?.map(n=>n.toFixed(3)).join(' ')??'(unset)')+'\n.eggs         '+discovered().length+' found'):(zh?'沒有前次造訪紀錄。':'No previous visit.')};}
 if(q==='git blame')return {text:zh?'顯示公開履歷來源。':'Inspect provenance of public profile records.',action:'blame'};
 if(q==='git diff --since-last-visit'){const url=compareVisit(typeof __BUILD_COMMIT__==='string'?__BUILD_COMMIT__:'dev'),prior=lastVisit();return {text:!prior?(zh?'尚無前次造訪紀錄。':'No previous visit.'):url?(zh?'前次版本：':'Previous revision: ')+prior.commit:(zh?'版本未改變，或目前為開發版本。':'No revision change, or development build.'),...(url?{href:url,label:'git diff'}:{})};}
 if(q==='billiards'||q==='billiards --8ball'||q==='pool')return {text:'rack / 8ball',action:'billiards'};
 if(q==='disassemble'||q==='disassemble 8ball')return {text:'oracle / D20',action:'disassemble'};
 if(candidate==='CV.pdf')return {text:'CV.pdf',href:(import.meta.env?.BASE_URL??'./')+(lang==='zh'?'CV_zh_TW.pdf':'CV.pdf'),label:'CV.pdf'};
 const parts=pipeline(q);if(!parts)return q.includes('|')?err('syntax error'):null;
 // Let the legacy hidden-file commands resolve in easter-eggs.ts. Never expose
 // hidden content through a pipeline or completion.
 if(parts.length===1&&candidate&&['.answer','.plan','.sig','.gravity','.dream','.morse','.history'].includes(candidate))return null;
 if(parts.length===1&&!['cat','ls','grep','wc','diff'].includes(parsed?.[0]??''))return null;
 let data='';
 for(let i=0;i<parts.length;i++){
  const args=words(parts[i]);if(!args?.length)return err('syntax error');const [cmd,...a]=args;
  const read=(name:string)=>readFile(resolvePath(name,cwd).slice(2),lang);
  if(cmd==='cat'&&i===0&&a.length===1){const v=read(a[0]);if(v===null)return noFile('cat',a[0]);data=v;}
  else if(cmd==='ls'&&i===0){const all=a.includes('-a'),names=a.filter(n=>n!=='-a');if(names.length>1)return err('usage: ls [-a] [directory]');const v=listDir(resolvePath(names[0]??'.',cwd),lang,all);if(v===null)return noFile('ls',names[0]??'.');data=v;}
  else if(cmd==='grep'){const numbered=a.includes('-n'),params=a.filter(n=>!['-i','-F','-n'].includes(n));if(params.length!==(i===0?2:1))return err('usage: grep [-i] [-n] PATTERN [FILE]');if(i===0){const v=read(params[1]);if(v===null)return noFile('grep',params[1]);data=v;}const pattern=params[0].normalize('NFKC').toLowerCase();data=data.split('\n').map((l,n)=>({l,n})).filter(({l})=>l.normalize('NFKC').toLowerCase().includes(pattern)).map(({l,n})=>numbered?(n+1)+':'+l:l).join('\n');}
  else if(cmd==='wc'&&a[0]==='-l'&&a.length===(i===0?2:1)){if(i===0){const v=read(a[1]);if(v===null)return noFile('wc',a[1]);data=v;}data=String(data?data.split('\n').length:0);}
  else if(cmd==='diff'&&i===0&&a.length===2){const x=read(a[0]),y=read(a[1]);if(x===null||y===null)return err('diff: no such file');data='--- '+a[0]+'\n+++ '+a[1]+'\n'+lineDiff(x,y);}
  else return err('command not found · read-only virtual shell');
 }
 return {text:data||'(empty)'};
}
