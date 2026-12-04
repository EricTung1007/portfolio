import {resolvePath} from './shell-paths.js';
import {virtualCommand} from './virtual-shell.js';
import {discover} from './visitor-memory.js';
import {knowledge} from './data.js';
import {moonPhase,MOON_NAMES} from './hidden-helpers.js';
import {deviceFilename} from './platform-filename.js';
import {ORACLE_ANSWERS,shellReading} from './ball-behavior.js';
type Lang='en'|'zh';
export type ShellResult={text:string;action?:'clear'|'exit'|'gravity'|'moon'|'zero'|'reverse'|'gravity-reset'|'morse'|'billiards'|'disassemble'|'blame'|'sbar'|'instrument';cwd?:string;href?:string;label?:string};
export function publicChecksum(){
 // FNV-1a of the actual public record JSON, a checksum rather than a security claim.
 let h=2166136261;for(const byte of new TextEncoder().encode(JSON.stringify(knowledge))){h=Math.imul(h^byte,16777619);}
 return (h>>>0).toString(16).padStart(8,'0');
}
export function shellCommand(input:string,lang:Lang,chat=false,elapsed=performance.now(),now=new Date(),cwd='~'):ShellResult|null{
 let q=input.trim().replace(/^\$\s+/,'').replace(/\s+/g,' ').toLowerCase();const zh=lang==='zh';
 const path=q.match(/^cat (\S+)$/);if(path){const candidate=resolvePath(path[1],cwd);if(/^~\/\.(answer|plan|sig|gravity|dream|morse|history)$/.test(candidate))q='cat '+candidate.slice(2);}
 const explicit=/^\$\s/.test(input.trim());
 const t=(en:string,cn:string)=>zh?cn:en;
 // The AI's factual questions are not a shell. Only exact, distinctive commands
 // or an explicit shell prompt are intercepted there.
 if(chat&&!explicit&&!['ls -a','man portfolio','cat .answer','cat .plan','cat .sig','fortune','uptime','pwd','tree','42','0x2a','gravity enabled','gravity on','gravity moon','gravity zero','cat .gravity','uname','cat .history','cat .dream','time travel','reverse gravity','gravity reverse','gravity australia','gravity aus','gravity space','gravity reset','gravity off','cat .morse','morse','sudo','billiards','billiards --8ball','pool','disassemble','disassemble 8ball','git blame','git diff --since-last-visit','ls .eggs','sbar','instrument','moon','forget','forget --confirm'].includes(q))return null;
 const virtual=virtualCommand(input,lang,cwd);if(virtual)return virtual;
 const names:Record<string,string>={'cat .plan':'plan','cat .sig':'signature','cat .gravity':'gravity','cat .morse':'morse','morse':'morse','sudo':'sudo','uname':'platform'};if(names[q])discover(names[q]);
 switch(q){
 case 'help':case 'man portfolio':return {text:'whoami  pwd  cd  ls  tree  uptime  date  fortune\nls -a  cat <file>  grep  wc -l  diff  checksum  clear  exit\nls .eggs  cat .eggs/ID  [spoilers gated]\ncat experience | grep AI | wc -l'};
 case 'whoami':return {text:knowledge.profile.name+'\n'+knowledge.profile.tagline};
 case 'pwd':return {text:'~/work'};
 case 'ls':return {text:'projects/  experience/  research/  weekly/  CV.pdf'};
 case 'ls -a':return {text:'.  ..   .answer  .plan   .sig  .gravity  .dream  .morse  .history\nprojects/  experience/  research/  weekly/  CV.pdf'};
 case 'tree':return {text:'~\n├── work\n│   ├── projects ('+knowledge.projects.length+')\n│   ├── experience ('+knowledge.experience.length+')\n│   └── research\n├── chat\n└── weekly'};
 case 'cat .answer':case '42':case '0x2a':return {text:t('42 = 0x2A = 101010₂\ntry grep 0x2a in weekly.','42 = 0x2A = 101010₂\n試著在週刊搜尋 0x2a。'),href:'#/writing/.answer',label:'0x2A'};
 case 'cat .plan':return {text:t('Local first. Evidence before inference.\nMake the interface respond to the hand, not a timer.\nLeave room for discovery.','本地優先。先有證據，再作推論。\n讓介面回應操作，而非計時器。\n保留探索的空間。')};
 case 'cat .sig':return {text:'FNV-1a / public profile\n'+publicChecksum()+'\n'+knowledge.projects.length+' projects · '+knowledge.experience.length+' experience records'};
 case 'cat .gravity':return {text:'g = 9.81 m/s²\ngravity enabled\ngravity moon\ngravity zero (space)\ngravity australia (aus / reverse)\ngravity reset'};
 case 'gravity enabled':case 'gravity on':return {text:'g = 9.81',action:'gravity'};
 case 'gravity moon':return {text:'g = 1.62',action:'moon'};
 case 'gravity space':case 'gravity zero':return {text:'g = 0',action:'zero'};
 case 'gravity australia':case 'gravity aus':case 'reverse gravity':case 'gravity reverse':return {text:'AUS / g = -9.81',action:'reverse'};
 case 'gravity reset':case 'gravity off':return {text:t('reassemble / eric himself · profile · eng · care · research','重新組裝 / eric himself · 識別 · 工程 · 臨床 · 研究'),action:'gravity-reset'};
 case 'cat .dream':return {text:'* . * . *\n./.dream',href:'#/writing/.dream',label:'.dream'};
 case 'time travel':case 'cat .history':return {text:'git log --oneline',href:'#/writing/.history',label:'.history'};
 case 'cat .morse':case 'morse':return {text:'.... . .-.. .-.. --- / transmitting HELLO',action:'morse'};
 case 'sudo':return {text:'You are already free.'};
 case 'uname':return {text:deviceFilename()};
 case 'fortune':{const i=shellReading();if(ORACLE_ANSWERS[i][0]==='42')discover('answer');return {text:ORACLE_ANSWERS[i][zh?1:0]};}
 case 'moon':{const m=moonPhase(now);discover('moon');return {text:MOON_NAMES[lang][m.index]+' · '+Math.round(m.illumination*100)+'%'};}
 case 'date':return {text:now.toLocaleString(zh?'zh-TW':'en-GB',{dateStyle:'medium',timeStyle:'medium'})};
 case 'uptime':{const seconds=Math.max(0,Math.floor(elapsed/1000));return {text:t('page session','本頁工作階段')+' '+Math.floor(seconds/3600)+'h '+Math.floor(seconds%3600/60)+'m '+seconds%60+'s'};}
 case 'clear':return {text:'',action:'clear'};
 case 'exit':return {text:'',action:'exit'};
 default:return chat&&!explicit?null:{text:t('command not found · try man portfolio','找不到指令 · 試試 man portfolio')};
 }
}

export function applyShellEffect(action:ShellResult['action']){
 if(action==='gravity-reset'){window.dispatchEvent(new Event('portfolio-gravity-restore'));return true;}
 if(action==='sbar'||action==='instrument'){window.dispatchEvent(new CustomEvent('portfolio-'+action));return true;}
 if(action==='billiards'||action==='disassemble'||action==='blame'){window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:action}));return true;}
 if(action==='morse'){window.dispatchEvent(new Event('portfolio-morse'));return false;}
 if(action==='gravity'||action==='moon'||action==='zero'||action==='reverse'){discover('gravity');window.dispatchEvent(new CustomEvent('portfolio-gravity',{detail:action==='gravity'?'earth':action}));return true;}return false;
}
