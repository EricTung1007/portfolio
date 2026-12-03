import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const k=JSON.parse(readFileSync('src/data/knowledge.json','utf8'));
const pdf=execFileSync('pdftotext',['-layout','public/CV.pdf','-'],{encoding:'utf8'}).replace(/\s+/g,' ');
for(const [check,label] of [[/Hualiteq International Corporation/i,'current employer'],[/Genesys IVR/i,'current duties'],[/colorectal surgery/i,'clinical employment'],[/Jul\s*[-–]\s*Sep 2026/i,'clinical dates'],[/Cathay Holdings/i,'Cathay'],[/BenQ Guru/i,'BenQ'],[/Deloitte Consulting/i,'Deloitte'],[/Eight Ball/i,'Eight Ball'],[/Prenatal Education Chatbot/i,'prenatal project'],[/Long.Term Care Health Information System/i,'HIS'],[/Journal of Nursing Education/i,'paper'],[/TOEIC 925/i,'language score']])assert(check.test(pdf),'Generated CV missing '+label);
for(const e of k.experience.slice(0,2))assert(pdf.toLowerCase().includes(e.company.toLowerCase())||e.company.includes('University Hospital'));
assert(k.projects[0].link.includes('apps.apple.com')&&!k.projects[0].sourceLink);
console.log('PASS generated PDF and structured profile required fact checks');
