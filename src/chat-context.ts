import { knowledge } from './data.js';
export type HistoryMessage={role:'user'|'assistant';content:string;failed?:boolean};
export const CONTEXT_TOKENS=4096;
export const OUTPUT_TOKENS=1024;
// Deliberately conservative UTF-8 budget (not an exact tokenizer count).
// Leave 256 positions for role markers, template overhead and tokenization variance.
export const INPUT_BUDGET=CONTEXT_TOKENS-OUTPUT_TOKENS-256;
export const QUESTION_BYTES=720;
export const MAX_HISTORY_MESSAGES=80;
const enc=new TextEncoder();
export const bytes=(s:string)=>enc.encode(s).length;
export function clip(s:string,n:number){let result='',used=0;for(const c of s){const cost=bytes(c);if(used+cost>n)break;result+=c;used+=cost;}return result;}
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
const domains=[
 {rx:/ai|llm|rag|模型|人工智慧|人工智能|推論|檢索|衛教|chatbot|prenatal/i,terms:'ai llm rag inference faiss prenatal chatbot'},
 {rx:/護理|醫療|臨床|病人|長照|照護|health|nurs|clinical|care/i,terms:'nursing clinical prenatal health care hospital'},
 {rx:/八號球|8ball|eight ball|ios|swift|app|決策/i,terms:'eight ball ios swift core ml decision'},
 {rx:/研究|論文|發表|學術|research|publication|paper/i,terms:'research nursing education journal publication poster'},
 {rx:/工作|實習|國泰|經歷|職涯|公司|experience|intern|career|cathay/i,terms:'experience cathay intern benq deloitte'},
 {rx:/技術|能力|程式|工程|skill|engineering|backend/i,terms:'python sql backend engineering software'},
];
const broad=/特別|特色|優勢|亮點|介紹|背景|是誰|厲害|與眾不同|適合|價值|跨領域|比較|優點|unique|different|special|strength|introduc|who is|background|why |fit|stand out/i;
function terms(q:string){const x=q.toLowerCase();return [...new Set([...(x.match(/[a-z0-9]{2,}/g)??[]),...domains.filter(d=>d.rx.test(x)).flatMap(d=>d.terms.split(' '))])];}
function score(s:string,keywords:string[]){const low=s.toLowerCase();return keywords.reduce((n,k)=>n+(low.includes(k)?1:0),0);}
const core=()=>[
 'Eric Tung (董哲豪) has an NTU B.S. in Nursing and a software/backend/AI background.',
 'Cathay Holdings DDT AI engineering internship: local LLM inference optimization, prompt/evaluation harnesses and multilingual AI Coach site.',
 'BenQ Guru: .NET MAUI maintenance; Deloitte: SAP ABAP and MySQL ERP work; NTU Hospital: clinical nursing rotations.',
 'Projects: prenatal education LINE chatbot (local LLM, FAISS RAG, official maternal-health PDFs); low-cost long-term care HIS (clinical records, optional AI voice entry); independently published Eight Ball iOS app (SwiftUI, on-device Core ML).',
 ...knowledge.publications?.map(p=>'Publication: '+p.title+' ('+p.journal+', '+p.year+').')??[],
 'Skills: Python, SQL, Node.js/Express, SQLite, MySQL, RAG, local inference. NTU nursing forum poster; 2026 global health innovation grand finalist.'
].join('\n');
export function buildMessages(language:'en'|'zh',question:string,history:HistoryMessage[],resumeText:string){
 const q=question.trim();
 if(bytes(q)>QUESTION_BYTES)throw new Error('Question exceeds the local context budget.');
 const instruction='You are Eric Tung’s portfolio assistant, not Eric. '+(language==='zh'?'Reply in natural Traditional Chinese. Use 護理學士, not medical engineering. ':'Reply in natural English. ')+'Answer directly. Use the profile evidence to explain, compare and make reasonable inferences about strengths, transferable skills and fit; label inferences when needed. Use concrete examples. Do not invent facts. If a detail is unknown, say so only for that detail. Follow-up pronouns refer to Eric unless context says otherwise. Plain text, no HTML entities, no Markdown links, no repeated sentences.';
 const valid=history.slice(-MAX_HISTORY_MESSAGES).filter(m=>!m.failed);
 const pairs:HistoryMessage[][]=[];
 for(let i=0;i<valid.length-1;i++)if(valid[i].role==='user'&&valid[i+1].role==='assistant'&&valid[i+1].content.trim()){pairs.push([valid[i],valid[i+1]]);i++;}
 const recentQuestions=pairs.slice(-2).map(p=>p[0].content).join(' ');
 const keywords=terms(q+' '+recentQuestions);
 const candidates=[
  ...knowledge.projects.map(p=>p.title+': '+p.description.join(' ')),
  ...knowledge.experience.map(e=>e.company+' '+e.role+' '+e.period+': '+(e.achievements??[]).join(' ')),
  ...knowledge.education.map(e=>e.institution+' '+e.degree+': '+(e.details??[]).join(' ')),
  ...knowledge.publications?.map(p=>p.title+' '+p.journal+' '+p.year)??[],
  ...resumeText.split(/\r?\n/).map(clean).filter(s=>s.length>15)
 ].map((s,i)=>({s:clean(s),i,rank:score(s,keywords)})).sort((a,b)=>b.rank-a.rank||a.i-b.i);
 let system=instruction+'\nPROFILE EVIDENCE:\n'+core();
 let remaining=INPUT_BUDGET-bytes(system)-bytes(q);
 const selected:HistoryMessage[]=[];
 // A sliding window of complete pairs, keeping recent turns verbatim when they fit.
 // Bound long messages individually to reserve evidence for the current query.
 const historyBudget=Math.max(0,Math.min(800,remaining-(broad.test(q)?100:250)));
 let used=0;
 for(let i=pairs.length-1;i>=0&&selected.length<6;i--){
  const [u,a]=pairs[i],available=historyBudget-used-32;
  if(available<80)break;
  const user=clip(clean(u.content),Math.min(240,Math.floor(available*.42)));
  const answer=clip(clean(a.content),Math.min(440,available-bytes(user)));
  if(!user||!answer)break;
  used+=bytes(user)+bytes(answer)+32;
  selected.unshift({role:'user',content:user},{role:'assistant',content:answer});
 }
 remaining-=used;
 // Recover an older relevant exchange, only if spare space is available.
 const older=pairs.slice(0,Math.max(0,pairs.length-selected.length/2)).map(p=>({p,rank:score(p[0].content,terms(q))})).filter(p=>p.rank>0).sort((a,b)=>b.rank-a.rank)[0];
 if(older&&remaining>430){const extra='\nEarlier conversation (not verified evidence): '+clip(clean(older.p[0].content),90)+' / '+clip(clean(older.p[1].content),160);system+=extra;remaining-=bytes(extra);}
 // Structured knowledge precedes raw CV excerpts. Zero lexical matches do not erase the profile.
 for(const item of candidates){if(remaining<85||item.rank===0)break;const line='\n'+clip(item.s,Math.min(260,remaining-1));system+=line;remaining-=bytes(line);}
 return [{role:'system' as const,content:system},...selected,{role:'user' as const,content:q}];
}
