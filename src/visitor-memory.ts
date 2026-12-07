// Visitor state stays in this browser. No identifiers or analytics.
import {clearBallState} from './ball-state.js';
import {resetPortraitEncounter} from './portrait-memory.js';
export type Egg={id:string;name:string;hint:string;zh:string;command:string};
export const eggs:Egg[]=[
 {id:'01',name:'answer',hint:'Turn the oracle or search 0x2a in writing.',zh:'翻轉八號球，或在週刊搜尋 0x2a。',command:'cat .answer'},
 {id:'02',name:'plan',hint:'Read the author’s hidden plan.',zh:'閱讀作者的隱藏計畫。',command:'cat .plan'},
 {id:'03',name:'signature',hint:'Checksum of the public profile.',zh:'公開履歷的校驗碼。',command:'cat .sig'},
 {id:'04',name:'gravity',hint:'Change the gravity of the interface; Esc or [ reset ] restores it.',zh:'改變介面重力；Esc 或 [ 還原 ] 復原。',command:'gravity enabled / gravity moon / gravity space (zero) / gravity australia (aus, reverse) / gravity reset (off)'},
 {id:'05',name:'dream',hint:'Visit the constellation.',zh:'探索星圖。',command:'cat .dream'},
 {id:'06',name:'morse',hint:'Transmit a signal through the page.',zh:'透過頁面傳送訊號。',command:'morse'},
 {id:'07',name:'history',hint:'Operate a historical revision.',zh:'操作歷史版本。',command:'time travel'},
 {id:'08',name:'portrait',hint:'Use the eight ball, then look again. If something seems off, investigate the portrait.',zh:'使用八號球，再看一次肖像。若察覺異常，試著探索肖像。',command:'play / look again / click or tap / Enter'},
 {id:'09',name:'handover',hint:'Type sbar outside an input; print for a handover sheet.',zh:'在輸入框外輸入 sbar；列印交班單。',command:'sbar'},
 {id:'10',name:'instrument',hint:'Hold d over the oracle.',zh:'指向八號球並按住 d。',command:'instrument / hold d over ball'},
 {id:'11',name:'platform',hint:'Triple-click the filename.',zh:'連按網站檔名三次。',command:'uname'},
 {id:'12',name:'build',hint:'Click the copyright line.',zh:'點擊版權文字。',command:'click copyright'},
 {id:'13',name:'moon',hint:'Inspect the theme button on a different lunar day.',zh:'在不同月相日期查看主題按鈕。',command:'moon / inspect theme button'},
 {id:'14',name:'night',hint:'Visit after midnight, before 05:00.',zh:'午夜至凌晨五點造訪。',command:'date'},
 {id:'15',name:'calendar',hint:'May 12 and November 21 have special details.',zh:'5 月 12 日和 11 月 21 日有特殊細節。',command:'date'},
 {id:'16',name:'tab',hint:'Switch to another tab and look at this tab title.',zh:'切換分頁並查看此分頁標題。',command:'switch tabs'},
 {id:'17',name:'eof',hint:'Finish a technical article and inspect the checksum.',zh:'閱讀技術文章到結尾並查看校驗碼。',command:'read to EOF'},
 {id:'19',name:'sudo',hint:'Try privilege escalation in the little shell.',zh:'在終端機嘗試提升權限。',command:'sudo'},
 {id:'20',name:'billiards',hint:'The eight ball is part of a whole rack.',zh:'八號球屬於一整組撞球。',command:'billiards'},
 {id:'21',name:'disassemble',hint:'See inside the oracle.',zh:'看見八號球內部。',command:'disassemble'},
 {id:'22',name:'blame',hint:'Trace the public profile to its commits.',zh:'追蹤履歷資料的提交紀錄。',command:'git blame'},
 {id:'23',name:'return',hint:'Return after another visit and compare revisions.',zh:'再次造訪並比較版本。',command:'git diff --since-last-visit'},
 {id:'24',name:'window',hint:'Resize a desktop window rapidly and watch the ball.',zh:'快速調整桌面視窗大小並觀察八號球。',command:'resize desktop window'},
 {id:'25',name:'roll',hint:'Press 8 on the home page.',zh:'在首頁按 8。',command:'8'},
 {id:'26',name:'keys',hint:'Press ? to see the keyboard shortcuts.',zh:'按 ? 查看快捷鍵。',command:'?'},
 {id:'27',name:'shell',hint:'Click the footer prompt or press :.',zh:'點擊頁尾提示符或按 :。',command:':'},
 {id:'28',name:'resume',hint:'Leave an article midway and return later.',zh:'離開未讀完的文章並稍後返回。',command:'return to article'},
 {id:'29',name:'not-found',hint:'Try a nonexistent route.',zh:'嘗試不存在的路徑。',command:'#/nonexistent'},
 {id:'30',name:'print',hint:'Print the home page.',zh:'列印首頁。',command:'browser print'},
 {id:'31',name:'forty-two',hint:'An answer without a question.',zh:'沒有問題的答案。',command:'42'},

 {id:'32',name:'season',hint:'Visit on Christmas Eve or Day, January 1, Lunar New Year, March 14, or October 7. The first oracle reading answers back.',zh:'在聖誕節前夕或當天、1 月 1 日、農曆新年、3 月 14 日或 10 月 7 日造訪。第一次八號球答案會回應你。',command:'date / season <name> (preview)'},
 {id:'33',name:'pong',hint:'Return the oracle across a court.',zh:'在球場上將八號球擊回。',command:'pong'},
 {id:'34',name:'pendulum',hint:'Suspend the oracle and change gravity.',zh:'懸掛八號球並改變重力。',command:'pendulum'},
 {id:'35',name:'minerva',hint:'Open the local thinking machine.',zh:'打開本地思考機械。',command:'minerva'},
 {id:'36',name:'ouroboros',hint:'Watch a machine test and rewrite itself.',zh:'觀察機械測試並改寫自己。',command:'ouroboros'},
];
export type Visit={commit:string;route:string;scroll:number;at:number;read:string[];pose?:number[]};
const key='eric_visit_v2',foundKey='eric_eggs_v1';
function read<T>(k:string,f:T):T{try{return JSON.parse(localStorage.getItem(k)||'null')??f;}catch{return f;}}
function write(k:string,v:unknown){try{localStorage.setItem(k,JSON.stringify(v));}catch{/* storage optional */}}
export const discovered=():string[]=>{const v=read<unknown>(foundKey,[]);return Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'&&eggs.some(e=>e.id===x)))]:[];};
export function discover(name:string){const egg=eggs.find(e=>e.name===name);if(!egg)return;const ids=discovered();if(!ids.includes(egg.id))write(foundKey,[...ids,egg.id]);}
export function previousVisit():Visit|null{const v=read<Visit|null>(key,null);return v&&typeof v.route==='string'&&typeof v.commit==='string'&&Number.isFinite(v.at)&&Number.isFinite(v.scroll)&&Array.isArray(v.read)?{...v,read:v.read.filter(x=>typeof x==='string')}:null;}
let prior=previousVisit();
export function clearVisitMemory(){try{localStorage.removeItem(key);localStorage.removeItem(foundKey);localStorage.removeItem('eric_spin_cue_v1');localStorage.removeItem('eric_dream_v1');for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k?.startsWith('eric_read:'))localStorage.removeItem(k);}}catch{/* optional */}prior=null;resetPortraitEncounter();clearBallState();}
export const lastVisit=()=>prior;
export function saveVisit(route:string,scroll:number,commit:string){
 const v=previousVisit(),readIds=v?.read??[];if(route.startsWith('post:')&&!route.startsWith('post:.')&&!readIds.includes(route.slice(5)))readIds.push(route.slice(5));
 write(key,{commit,route,scroll:Number.isFinite(scroll)?Math.max(0,scroll):0,at:Date.now(),read:readIds,pose:v?.pose});
}
export function savePose(pose:number[]){const v=previousVisit();if(v&&pose.length===4&&pose.every(Number.isFinite))write(key,{...v,pose});}
export function loadPose(){const q=previousVisit()?.pose;return q?.length===4&&q.every(Number.isFinite)&&Math.hypot(...q)>.01?q:null;}
export function compareVisit(commit:string){return prior&&/^[a-f0-9]{7,40}$/.test(prior.commit)&&/^[a-f0-9]{7,40}$/.test(commit)&&prior.commit!==commit?'https://github.com/EricTung1007/portfolio/compare/'+prior.commit+'...'+commit:null;}
export function spoilerFile(input:string,lang:'en'|'zh'){
 const zh=lang==='zh',q=input.trim(),index=/^(?:ls(?: -a)?|tree) (?:~\/)?\.eggs\/?$/.test(q);
 if(index){const found=discovered();return {text:'.eggs/ · '+found.length+'/'+eggs.length+'\n'+eggs.map(e=>e.id+' '+(found.includes(e.id)?'[found] '+e.name:'[locked] ........')).join('\n')+'\n'+(zh?'cat .eggs/編號；未發現的內容會先顯示劇透警告。':'cat .eggs/ID · undiscovered entries require spoiler confirmation.')};}
 const m=q.match(/^cat (?:~\/)?\.eggs\/([0-9]{1,2}|[a-z-]+)( --spoiler)?$/);
 if(!m)return null;
 const e=eggs.find(e=>e.id===m[1].padStart(2,'0')||e.name===m[1]);if(!e)return {text:zh?'沒有這個檔案。':'No such file.'};
 if(!discovered().includes(e.id)&&!m[2])return {text:zh?'警告：這個檔案會揭露尚未發現的彩蛋。\n若確定要閱讀，輸入：cat .eggs/'+e.id+' --spoiler':'SPOILER WARNING: this entry reveals an undiscovered secret.\nTo continue: cat .eggs/'+e.id+' --spoiler'};
 return {text:e.id+' / '+e.name+'\n'+(zh?e.zh:e.hint)+'\n'+e.command};
}
