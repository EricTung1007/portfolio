import {knowledge} from './data.js';
type Lang='en'|'zh';
const lanes=[
 {key:'engineering',en:'engineering',zh:'工程',enText:()=>knowledge.projects.length+' published projects / prototypes',zhText:()=>knowledge.projects.length+' 項公開作品與原型',target:'projects',symbol:'{ }',tag:'eng'},
 {key:'clinical',en:'clinical',zh:'臨床',enText:()=> 'NTU Nursing / clinical practice',zhText:()=> '臺大護理 / 臨床實務',target:'experience',symbol:'[+]',tag:'care'},
 {key:'research',en:'research',zh:'研究',enText:()=> (knowledge.publications?.length??0)+' journal publication'+((knowledge.publications?.length??0)===1?'':'s'),zhText:()=> (knowledge.publications?.length??0)+' 篇期刊論文',target:'research',symbol:'[=]',tag:'research'},
] as const;
export function AgentIndex({lang}:{lang:Lang}){
 const zh=lang==='zh';
 return <nav className="agent-index" aria-label={zh?'從三個領域探索作品集':'Explore three areas of the portfolio'}>
   <div className="agent-index-head"><span>~/work/</span><span>{zh?'跨領域索引':'3 perspectives'}</span></div>
   {lanes.map(lane=><a className={'agent-lane agent-'+lane.key} key={lane.key} href={'#'+lane.target} onClick={e=>{e.preventDefault();document.getElementById(lane.target)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});document.getElementById(lane.target)?.focus({preventScroll:true});}}>
     <span className="agent-symbol" aria-hidden="true">{lane.symbol}</span><span className="agent-name">{zh?lane.zh:lane.en}</span>
     <span className="agent-detail">{zh?lane.zhText():lane.enText()}</span><span className="agent-arrow" aria-hidden="true">-&gt;</span>
     <span className="agent-highlight" aria-hidden="true"/>
     <span className="agent-pointer-track" aria-hidden="true"><span className="agent-pointer"><svg viewBox="0 0 16 20" width="13" height="17" fill="currentColor"><path d="M1 1 1 15 5 11.5 8.5 18 11 16.5 7.5 10.5 14 10Z" stroke="var(--paper)" strokeWidth="1.1" strokeLinejoin="round"/></svg><span>{lane.tag}</span></span></span>
   </a>)}
 </nav>;
}
