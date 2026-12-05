import {localizedKnowledge} from './localization.js';
export type DeskLanguage='en'|'zh';
const unknown={en:"That detail isn't verified in Eric's published profile or CV. Please check with Eric directly.",zh:'Eric 公開的履歷與個人資料沒有經過確認的相關資訊，我不會猜測。你可以查看履歷或直接向本人確認。'};
const normalize=(s:string)=>s.toLowerCase().trim().replace(/[？?！!.,，。:：]/g,' ').replace(/\s+/g,' ').trim();
// Interview phrasing ("you") points at the same verified records as the third-person questions.
const interview:Record<string,string>={'tell me about yourself':'who is eric','what is your education':'what is his education','walk me through your experience':'what is his experience','what ai projects have you built':'what ai projects has eric built','what are your strongest skills':'what skills does he have','have you published research':'what has he published','how can i reach you':'how can i contact eric','where can i find your cv':'cv','請簡單介紹你自己':'你是誰','你的學歷是什麼':'學歷','請說明你的工作經歷':'工作經歷','你做過哪些 ai 專案':'專案','你最強的技術能力是什麼':'技能','你發表過哪些論文':'論文','如何聯絡你':'聯絡方式','你的履歷在哪裡':'履歷'};
export function resolveProfileQuestion(question:string,language:DeskLanguage){
 const asked=normalize(question),q=interview[asked]??asked,zh=language==='zh',k=localizedKnowledge(language);
 const cv='CV.pdf';
 const result=(content:string,href=cv,label='CV')=>({content,href,label});
 const local=(a:string,b:string)=>zh?b:a;
 const exact=(r:RegExp)=>r.test(q);
 if(!q)return null;
 if(exact(/^(?:(?:what is |what's |tell me )?(?:eric(?:'s)?|his|your) (?:gender|sex|age|birthday|marital status)|(?:他|eric|他的|eric 的)?\s*(?:性別|年齡|生日|婚姻)(?:為何|是什麼|是甚麼)?|(?:is (?:he|eric) (?:male|female|married))|他是男生還是女生)$/i))return result(unknown[language]);
 if(exact(/^(who (?:is eric|are you)|introduce (?:eric|him|yourself)|tell me about eric|eric\s*是誰|介紹(?:一下)?(?:eric|他|自己)|你是誰|關於 eric)$/i)){
  return result(local('Eric Tung is a software engineer and registered nurse with a B.S. in Nursing from National Taiwan University. His work spans Genesys IVR, enterprise AI, local LLM inference, RAG and clinical software.','Eric Tung 是具有國立臺灣大學護理背景的軟體工程師及護理師。經歷涵蓋 Genesys IVR、企業 AI、本地 LLM 推論、RAG 與臨床軟體。'));
 }
 if(exact(/^(?:where does (?:he|eric) work(?: now)?|what is (?:his|eric's) current (?:job|role|employer)|(?:他的|eric 的)?現職(?:為何|是什麼)?|(?:他|eric)\s*(?:現在|目前)(?:在(?:哪裡|哪家(?:公司)?)工作|在哪(?:裡)?上班|做什麼工作|的工作是什麼|在哪任職))$/i)){const e=k.experience[0];return result(e.company+' / '+e.role+' ('+e.period+')\n'+e.achievements?.join('\n'));}
 if(exact(/^(?:(?:is|was) (?:he|eric) a (?:registered )?nurse|(?:他|eric)\s*(?:有護理師證照|是護理師|當過護理師|做過護理師)|(?:他的|eric 的)?護理師經歷)$/i)){const e=k.experience[1];return result(local('Yes. His CV lists RN qualification and registered nursing practice: ','是。履歷列有護理師資格及實際任職經歷：')+e.company+' / '+e.role+' ('+e.period+')');}
 if(exact(/^(?:(?:what (?:ai )?projects has eric built|what are (?:his|eric's) projects|list (?:his )?projects|projects)|(?:eric|他)\s*(?:做過哪些|有哪些)(?: ai)?\s*(?:專案|作品)|(?:專案|作品))$/i))return result(k.projects.map(p=>'• '+p.title+'：'+p.description[0]).join('\n'),'#/portfolio',local('Projects','作品集'));
 if(exact(/^(?:what is (?:his|eric's) experience|list (?:his )?experience|experience|(?:eric|他)\s*有哪些工作經歷|工作經歷|經歷)$/i))return result(k.experience.map(e=>'• '+e.role+' / '+e.company+' ('+e.period+')').join('\n'));
 if(exact(/^(?:what skills does (?:he|eric) have|what are (?:his|eric's) skills|skills|(?:eric|他)\s*有哪些技術能力|技術能力|技能)$/i))return result(Object.values(k.skills).map(s=>s.join(', ')).join('\n'));
 if(exact(/^(?:what is (?:his|eric's) education|education|(?:eric|他)\s*的學歷|學歷)$/i))return result(k.education.map(e=>e.institution+' / '+e.degree).join('\n'));
 if(exact(/^(?:what has (?:he|eric) published|publications|(?:eric|他)\s*發表過哪些論文|論文|研究成果)$/i)){const p=k.publications?.[0];return p?result(p.title+' ('+p.journal+', '+p.year+')',p.doi??cv,p.journal):null;}
 if(exact(/^(?:how can i contact eric|contact|(?:如何|怎麼)聯絡 eric|聯絡方式)$/i))return result(k.profile.contact.email+'\n'+k.profile.contact.github+'\n'+k.profile.contact.linkedin,'mailto:'+k.profile.contact.email,local('Email','電子郵件'));
 if(exact(/^(?:where is eric's github|eric's github|github|eric\s*的 github)$/i))return result(k.profile.contact.github,k.profile.contact.github,'GitHub');
 if(exact(/^(?:where is eric's cv|cv|resume|履歷|eric\s*的履歷在哪裡)$/i))return result(local('Open Eric’s CV from the link below.','請開啟下方履歷。'));
 if(exact(/^(?:who is the (?:man|guy|person) (?:with|in) (?:an? |the )?(?:eight ?ball|8 ?ball|ball)(?: (?:on|over|covering) his face)?|who is the man (?:with|behind) the (?:eight ?ball|8 ?ball)|臉上有(?:一)?顆球的(?:那個)?人是誰|臉被八號球(?:擋住|遮住)的人是誰)$/i))return result(local('That is a drawing Eric made of himself, after René Magritte’s The Son of Man (1964), with the apple replaced by an eight ball. On the home page, double-click the portrait.','那是 Eric 畫的自己，致敬馬格利特 1964 年的《人之子》，把蘋果換成八號球。在首頁雙擊頭像即可看到。'),'#/portfolio',local('Home','首頁'));
 if(exact(/^(?:what(?:'s| is) the meaning of life|the answer to life the universe and everything|生命的意義(?:是什麼)?|人生的意義(?:是什麼)?)$/i))return result(local('42 = 0x2A = 101010₂. A joke, not a profile fact.','42 = 0x2A = 101010₂。這是玩笑，不是個人資料。'),'#/writing/.answer','0x2A');
 const projectIndex=[/^(?:what is (?:the )?(?:eight ball|8ball)|(?:什麼是|介紹)(?:八號球|8ball)|八號球|8ball)$/i,/^(?:what is (?:the )?prenatal (?:education )?chatbot|(?:介紹|什麼是)產前衛教(?:聊天)?機器人)$/i,/^(?:what is (?:the )?his|(?:介紹|什麼是)長照(?:健康)?資訊系統)$/i,/^(?:what is minerva[’']s den|(?:什麼是|介紹)\s*minerva[’']s den|minerva[’']s den)$/i].findIndex(r=>r.test(q));
 if(projectIndex>=0){const p=k.projects[projectIndex];return result(p.title+'\n'+p.description.join('\n'),p.link,p.title);}
 return null;
}
export function answerFromVerifiedProfile(question:string,language:DeskLanguage){return resolveProfileQuestion(question,language)?.content??null;}
export function unknownDeskAnswer(language:DeskLanguage){return unknown[language];}
