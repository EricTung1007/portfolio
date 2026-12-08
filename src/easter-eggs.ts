import {resolvePath} from './shell-paths.js';
import {virtualCommand} from './virtual-shell.js';
import {discover} from './visitor-memory.js';
import {knowledge} from './data.js';
import {moonPhase,MOON_NAMES,suggestRoute} from './hidden-helpers.js';
import {manPage,manPageNames,hasManPage} from './man-pages.js';
import {deviceFilename} from './platform-filename.js';
import {setHaptics,hapticsStatus} from './haptics.js';
import {answerPair,currentReading,recordReading} from './ball-behavior.js';
import {GREETING_IDS,parsePreview} from './seasons.js';
import {activeGreeting,nextReading,setPreview} from './season-state.js';
import {parseTopic,topicOfSearch,topicRest,setTopicPreview,currentTopicPreview,wantedTopic,LISTED_TOPICS} from './ball-topic.js';
type Lang='en'|'zh';
export type ShellResult={text:string;action?:'clear'|'exit'|'gravity'|'moon'|'zero'|'reverse'|'gravity-reset'|'morse'|'billiards'|'disassemble'|'blame'|'sbar'|'instrument' |'reboot'|'forty-two'|'pong'|'pendulum'|'minerva'|'ouroboros'|'minerva-documents'|'ouroboros-documents'|'topic';cwd?:string;href?:string;label?:string;query?:string};
export function publicChecksum(){
 // FNV-1a of the actual public record JSON, a checksum rather than a security claim.
 let h=2166136261;for(const byte of new TextEncoder().encode(JSON.stringify(knowledge))){h=Math.imul(h^byte,16777619);}
 return (h>>>0).toString(16).padStart(8,'0');
}
// Feed addresses are real URLs of this deployment, resolved from where the page was opened.
function feedUrl(name:string){const base=import.meta.env?.BASE_URL??'./';try{return new URL(base+name,location.href.split('#')[0]).href;}catch{return './'+name;}}
export function shellCommand(input:string,lang:Lang,chat=false,elapsed=performance.now(),now=new Date(),cwd='~'):ShellResult|null{
 let q=input.trim().replace(/^\$\s+/,'').replace(/\s+/g,' ').toLowerCase();const zh=lang==='zh';
 const path=q.match(/^cat (\S+)$/);if(path){const candidate=resolvePath(path[1],cwd);if(/^~\/\.(answer|plan|sig|gravity|dream|morse|history)$/.test(candidate))q='cat '+candidate.slice(2);}
 const explicit=/^\$\s/.test(input.trim());
 const t=(en:string,cn:string)=>zh?cn:en;
 // The AI's factual questions are not a shell. Only exact, distinctive commands
 // or an explicit shell prompt are intercepted there.
 // Single words that are also topics a visitor may ask the AI about (Minerva, Ouroboros): a scene only from a shell prompt.
 const topic=q.match(/^(minerva|ouroboros|oroboros)(?: (?:--documents|-documents|-d))?$/);
 if(topic&&(!chat||explicit||q.includes(' '))){const name=topic[1]==='minerva'?'minerva':'ouroboros';return {text:'',action:q.includes(' ')?(name==='minerva'?'minerva-documents':'ouroboros-documents'):name};}
 if((q==='pong'||q==='pendulum')&&(!chat||explicit))return {text:'',action:q};
 if(q==='42'||q==='42 --replay')return {text:'',action:'forty-two'};
 const virtual=virtualCommand(input,lang,cwd);if(virtual)return virtual;
 // On the AI page "man ..." is a command only when the page exists. Otherwise it stays a question.
 const man=q.match(/^man(?: (.+))?$/);
 if(man){
  if(chat&&!explicit&&!(man[1]&&hasManPage(man[1])))return null;
  if(!man[1])return {text:t("What manual page do you want?\nFor example: man portfolio","你要看哪一頁手冊？\n例如：man portfolio")};
  const page=manPage(man[1],lang);
  if(page)return {text:page};
  const guess=suggestRoute(man[1],manPageNames.map(name=>({name})));
  return {text:t('No manual entry for ','沒有這一頁手冊：')+man[1]+'\n'+(guess?t('did you mean: man ','你是不是想找：man ')+guess.name:t('try man portfolio','試試 man portfolio'))};
 }
 // Secret: preview a seasonal greeting on any day. No manual page, no help line. Nothing is saved.
 const season=q.match(/^season(?: (.+))?$/);
 if(season){
  const arg=season[1],id=parsePreview(arg);
  if(chat&&!explicit&&arg&&!id&&arg!=='off')return null;
  if(arg==='off'){setPreview(null);return {text:t('preview ended · the calendar decides again','預覽結束 · 回到依日期決定')};}
  if(id){setPreview(id);return {text:t('preview: ','預覽：')+id+'\n'+t('sent to the log · the next oracle reading is the greeting · nothing is saved\nseason off ends the preview','已送到紀錄 · 下一次八號球答案是祝福 · 不會儲存\nseason off 結束預覽')};}
  const today=activeGreeting(now);
  return {text:(arg?t('unknown season: ','不認得的節日：')+arg:today?t('today: ','今天：')+today.id:t('no festival today','今天不是節日'))+'\nseason '+['christmas','newyear','lny','pi','birthday'].join(' | ')+'\n'+t('also: ','還有：')+GREETING_IDS.filter(g=>!['christmas','newyear','lny','pi','birthday'].includes(g)).join(' ')+'\n'+t('URL: ?season=pi · season off ends a preview','網址：?season=pi · season off 結束預覽')};
 }
 // Topics. `minerva`, `ouroboros` and `topic <name>` open the weekly list on that topic: the ball opens on its art with room to look at it,
// and the related posts follow. More words narrow the posts (`minerva documents`, `ouroboros --linux`). `topic novel` and `topic none` only
// preview, on the page you are on. No manual page, no help line. Nothing is saved: a new session starts from the page itself.
const topicCmd=q.match(/^(topic|minerva|ouroboros)(?: (.+))?$/);
if(topicCmd){
 const bare=topicCmd[1]!=='topic',arg=((bare?topicCmd[1]+' ':'')+(topicCmd[2]??'')).trim();
 const named=parseTopic(arg),words=arg.split(/\s+/).map(w=>w.replace(/^-+/,'')).filter(Boolean);
 let listed=topicOfSearch(arg),rest=topicRest(arg);
 if(!listed){const head=parseTopic(words[0]);if(head&&head!=='off'){listed=head;rest=words.slice(1).join(' ');}}
 if(chat&&!explicit&&(bare||arg&&!named&&!listed&&arg!=='off'))return null;
 const reading=/^(weekly|post:[^.])/.test(document.documentElement.dataset.routeView??'');
 if(arg==='off'){setTopicPreview(null);return {text:t('preview ended · the page decides again','預覽結束 · 回到由頁面決定')};}
 if(listed&&LISTED_TOPICS.includes(listed)){
  const query=listed+(rest?' '+rest:'');
  const cover=!rest&&!!document.querySelector('.topic-stage[data-cover]');
  if(cover)return {text:t('showing ','展示 ')+listed+'\n'+t('only the ball changes · the page stays\ncd weekly lists the posts','只換球的作品 · 頁面不變\ncd weekly 列出相關文章'),action:'topic',query};
  return {text:t('showing ','展示 ')+listed+(rest?' · '+rest:'')+'\n'+t('the ball opens on its art, the related posts follow\nclear the search to put the ball away','球打開展示它的作品，相關文章在下方\n清除搜尋框，球就合上'),action:'topic',query};
 }
 if(named){setTopicPreview(named);return {text:named==='off'?t('the ball stays shut · topic off ends this','球保持合上 · topic off 結束預覽'):t('preview: ','預覽：')+named+'\n'+t(reading?'the ball opens on this page · nothing is saved\ntopic off ends the preview':'the ball opens on reading pages · nothing is saved\ntopic off ends the preview',reading?'球在這一頁打開 · 不會儲存\ntopic off 結束預覽':'球在文章頁打開 · 不會儲存\ntopic off 結束預覽')};}
 const now0=wantedTopic(),preview=currentTopicPreview();
 return {text:(arg?t('unknown topic: ','不認得的主題：')+arg:now0?t('open now: ','現在打開：')+now0+(preview?t(' (preview)','（預覽）'):''):t('the ball is shut','球是合上的'))+'\ntopic '+LISTED_TOPICS.join(' | ')+' | none\n'+t('then add words to narrow the posts: minerva documents','再加字縮小文章：minerva documents')+'\n'+t('URL: ?topic=minerva · topic off ends a preview','網址：?topic=minerva · topic off 結束預覽')};
}
const names:Record<string,string>={'cat .plan':'plan','cat .sig':'signature','cat .gravity':'gravity','cat .morse':'morse','morse':'morse','sudo':'sudo','uname':'platform'};if(names[q])discover(names[q]);
 // 42 written as a byte. Asking the shell for the number a hex way is how a curious visitor finds the file that holds it.
 if((!chat||explicit)&&(/^(?:echo|printf)\b.*(?:\b0x2a\b|\b0b101010\b|\$\(\(\s*(?:0x2a|42)\s*\)\))/.test(q)||/^printf ['"]?%[xX](?:\\n)?['"]? 42$/.test(q)))return {text:q.includes('%x')?'2a\n'+t('That byte has a file: .answer','這個位元組有個檔案：.answer'):'42\n'+t('That byte has a file: .answer','這個位元組有個檔案：.answer'),href:'#/writing/.answer',label:'.answer'};
 switch(q){
 case 'help':return {text:'whoami  pwd  cd  ls  tree  uptime  date  fortune\nls -a  cat <file>  grep  wc -l  diff  checksum  clear  exit\nls .eggs  cat .eggs/ID  [spoilers gated]\ncat experience | grep AI | wc -l\n'+t('man <command>  how a command works · man portfolio lists the pages\nrss  subscribe to the weekly articles','man <指令>  指令怎麼用 · man portfolio 列出所有頁面\nrss  訂閱週刊文章')};
 case 'rss':return {text:t('RSS feeds\nEnglish  ','RSS 摘要\nEnglish  ')+feedUrl('feed.xml')+'\n中文      '+feedUrl('feed.zh.xml')+'\n'+t('Copy an address into your feed reader.','把網址複製到你的摘要閱讀器。'),href:(import.meta.env?.BASE_URL??'./')+(zh?'feed.zh.xml':'feed.xml'),label:zh?'feed.zh.xml':'feed.xml'};
 case 'haptics':case 'haptics on':case 'haptics off':{if(q!=='haptics')setHaptics(q==='haptics on');return {text:hapticsStatus(zh).text};}
 case 'whoami':return {text:knowledge.profile.name+'\n'+knowledge.profile.tagline};
 case 'pwd':return {text:'~/work'};
 case 'ls':return {text:'projects/  experience/  research/  weekly/  CV.pdf'};
 case 'ls -a':return {text:'.  ..   .answer  .plan   .sig  .gravity  .dream  .morse  .history\nprojects/  experience/  research/  weekly/  CV.pdf'};
 case 'tree':return {text:'~\n├── work\n│   ├── projects ('+knowledge.projects.length+')\n│   ├── experience ('+knowledge.experience.length+')\n│   └── research\n├── chat\n└── weekly'};
 case 'cat .answer':case '0x2a':return {text:t('0x2A? Not quite. One bit is wrong.\nOpen it and fix the byte.','0x2A？還不對。有一個位元錯了。\n打開它，把位元改對。'),href:'#/writing/.answer',label:'0x2A'};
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
 case 'fortune':{let i=currentReading();if(i===null){i=nextReading();recordReading(i);}if(answerPair(i)[0]==='42')discover('answer');return {text:answerPair(i)[zh?1:0]};}
 case 'moon':{const m=moonPhase(now);discover('moon');return {text:MOON_NAMES[lang][m.index]+' · '+Math.round(m.illumination*100)+'%'};}
 case 'date':return {text:now.toLocaleString(zh?'zh-TW':'en-GB',{dateStyle:'medium',timeStyle:'medium'})};
 case 'uptime':{const seconds=Math.max(0,Math.floor(elapsed/1000));return {text:t('page session','本頁工作階段')+' '+Math.floor(seconds/3600)+'h '+Math.floor(seconds%3600/60)+'m '+seconds%60+'s'};}
 case 'reboot':return {text:t('rebooting · the firmware check runs again','重新開機 · 重新執行韌體自檢'),action:'reboot'};
 case 'clear':return {text:'',action:'clear'};
 case 'exit':return {text:'',action:'exit'};
 default:return chat&&!explicit?null:{text:t('command not found · try man portfolio','找不到指令 · 試試 man portfolio')};
 }
}

export function applyShellEffect(action:ShellResult['action'],query?:string){
 if(action==='topic'){window.dispatchEvent(new CustomEvent('portfolio-topic-search',{detail:query??''}));return false;}
 if(action==='reboot'){setTimeout(()=>window.dispatchEvent(new Event('portfolio-reboot')),450);return false;}
 if(action==='gravity-reset'){window.dispatchEvent(new Event('portfolio-gravity-restore'));return true;}
 if(action==='sbar'||action==='instrument'){window.dispatchEvent(new CustomEvent('portfolio-'+action));return true;}
 if(action==='billiards'||action==='disassemble'||action==='blame'||action==='forty-two'||action==='pong'||action==='pendulum'||action==='minerva'||action==='ouroboros'||action==='minerva-documents'||action==='ouroboros-documents'){window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:action}));return true;}
 if(action==='morse'){window.dispatchEvent(new Event('portfolio-morse'));return false;}
 if(action==='gravity'||action==='moon'||action==='zero'||action==='reverse'){discover('gravity');window.dispatchEvent(new CustomEvent('portfolio-gravity',{detail:action==='gravity'?'earth':action}));return true;}return false;
}
