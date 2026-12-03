import {knowledge} from './data.js';
import type {Knowledge} from './types.js';
// Keep English facts canonical; translate exact source strings so changes cannot silently inherit stale translations.
const zh:Record<string,string>={
  "Hi, I'm Eric — a backend/AI developer with a nursing background. Ask me anything about my education, skills, or projects.": "我是 Eric，具有護理背景的後端與 AI 開發者。歡迎詢問我的學歷、技能或專案。",
  "Enhancing Students' Critical Evaluation of AI Versus Human-Generated Literature Reviews: Deliberative Pedagogy": "提升學生對 AI 與人類撰寫之文獻回顧的批判性評估能力：審議式教學法",
  "National Taiwan University": "國立臺灣大學",
  "B.S. in Nursing": "護理學士",
  "Taipei, Taiwan": "臺灣臺北",
  "12 credits in Python, programming, data analysis, and machine learning": "修習 Python、程式設計、資料分析與機器學習共 12 學分",
  "2026 Global Health Innovation Grand Challenge: Grand Finalist, 1 of 8 finalist teams from 48 global submissions": "2026 全球健康創新挑戰賽：進入決賽，全球 48 組投稿中選出 8 組決賽團隊",
  "2025 NTU Nursing International Forum: Poster presentation on an AI-driven RAG chatbot for personalized prenatal education": "2025 臺大護理國際論壇：發表個人化產前衛教 AI RAG 聊天機器人海報",
  "TOEIC 925; GEPT High-Intermediate": "TOEIC 925 分；全民英檢中高級",
  "Cathay Holdings Digital, Data & Technology Center (DDT)": "國泰金控數位數據暨科技發展中心（DDT）",
  "AI Engineering Intern": "AI 工程實習生",
  "Feb 2026 - Jun 2026": "2026 年 2 月至 6 月",
  "Optimized local LLM inference and developed prompt/evaluation harness workflows for enterprise AI use cases; contributed to vendor-independent AI pipeline architecture.": "針對企業 AI 應用最佳化本地大型語言模型推論，開發提示詞與評估框架流程，並參與不依賴特定供應商的 AI 流程架構。",
  "Built a multilingual (EN/ZH/VI) promotional site for an LLM + RAG-powered AI Coach platform.": "為結合 LLM 與 RAG 的 AI Coach 平台開發英、中、越三語推廣網站。",
  "BenQ Guru": "明基逐鹿（BenQ Guru）",
  "Software Research & Development Intern": "軟體研發實習生",
  "Jun 2024 - Mar 2025": "2024 年 6 月至 2025 年 3 月",
  "Maintained and contributed to an existing .NET MAUI cross-platform application, including basic JavaScript/HTML frontend work, code review, and sprint planning.": "維護並參與既有 .NET MAUI 跨平台應用程式開發，包含基礎 JavaScript／HTML 前端工作、程式碼審查及迭代規劃。",
  "Deloitte Consulting": "勤業眾信顧問（Deloitte Consulting）",
  "SAP ABAP Developer Intern": "SAP ABAP 開發實習生",
  "Feb 2024 - Jun 2024": "2024 年 2 月至 6 月",
  "Customized ERP workflows with SAP ABAP, implemented MySQL stored procedures, and produced technical documentation.": "使用 SAP ABAP 客製化 ERP 工作流程，實作 MySQL 預存程序並撰寫技術文件。",
  "National Taiwan University Hospital": "國立臺灣大學醫學院附設醫院",
  "Clinical Training / Nursing Practice": "臨床訓練／護理實習",
  "Apr 2023 - 2026": "2023 年 4 月至 2026 年",
  "Completed clinical rotations across medical, surgical, and specialty units, with direct experience in nursing assessment, patient education, documentation, and bedside workflow.": "完成內科、外科及專科病房的臨床輪訓，具備護理評估、病人衛教、紀錄與床邊照護流程的實務經驗。",
  "Clinical experience informs the design of healthcare software around real users, documentation burden, safety, privacy, and varied levels of digital literacy.": "臨床經驗使醫療軟體設計能考量真實使用者、紀錄負擔、安全、隱私及不同數位素養。",
  "Eight Ball (八號球) | iOS Decision App": "八號球｜iOS 決策 App",
  "Independent Developer · Product & Engineering": "獨立開發者｜產品與工程",
  "Independently designed, developed, and published a native iOS decision app using SwiftUI, Core ML on-device option comparison, and motion-based Magic 8 Ball interactions.": "獨立設計、開發並上架原生 iOS 決策 App，採用 SwiftUI、Core ML 裝置端選項比較及動作感應魔法八號球互動。",
  "The codebase also includes WidgetKit integration, a decision journal, weighted comparisons, tournament-style selection, and automated Swift core checks.": "程式亦包含 WidgetKit 整合、決策日誌、加權比較、淘汰賽式選擇及 Swift 核心自動化檢查。",
  "AI-Driven Prenatal Education Chatbot": "AI 產前衛教聊天機器人",
  "Principal Developer & Student Researcher": "主要開發者與學生研究者",
  "Built a bilingual (ZH/EN) RAG chatbot delivered through LINE, using a locally hosted chat model (LM Studio), FAISS vector retrieval over official Taiwanese maternal-health PDFs, and per-user memory for pregnancy week, G/P, and role.": "透過 LINE 提供中英雙語 RAG 聊天機器人，採用本地部署的聊天模型（LM Studio）、FAISS 向量檢索臺灣官方孕產衛教 PDF，並保存個別使用者的孕週、孕產次（G/P）及角色資訊。",
  "Applied clinical-domain knowledge to structure prenatal education content, reduce hallucination risk, and align responses with government-verified health materials. Capstone prototype presented at the 2025 NTU Nursing International Forum.": "運用臨床知識整理產前衛教內容、降低模型幻覺風險，並使回覆符合政府核實的衛教資料。專題原型於 2025 臺大護理國際論壇發表。",
  "Low-Cost Long-Term Care Health Information System": "低成本長照健康資訊系統",
  "Independent Project": "獨立專案",
  "Open-source prototype HIS for under-resourced long-term care institutions in Taiwan, designed around low-friction workflows for caregivers with varied digital literacy.": "為臺灣資源有限的長照機構開發開源健康資訊系統（HIS）原型，設計易於操作的照護流程，以因應不同數位素養。",
  "Built resident records, medication orders, MAR, intake/output, vitals, PE (Morse/Braden), and SOAP/DAR nursing notes; added an optional AI voice assistant (OpenAI-compatible or local Ollama/LM Studio) that writes care actions directly into records.": "實作住民紀錄、用藥醫囑、給藥紀錄（MAR）、輸入輸出量、生命徵象、身體評估（Morse／Braden）及 SOAP／DAR 護理紀錄；另加入選用的 AI 語音助理（支援 OpenAI 相容介面或本地 Ollama／LM Studio），直接將照護行為寫入紀錄。",
  "On-device AI": "裝置端 AI",
  "Product Design": "產品設計",
  "Decision Journal": "決策日誌",
  "LM Studio (local LLM)": "LM Studio（本地 LLM）",
  "JWT authentication": "JWT 驗證",
  "stored procedures": "預存程序",
  "local LLM inference": "本地 LLM 推論",
  "prompt engineering": "提示詞工程",
  "evaluation harnesses": "評估框架",
  "2024 - 2025": "2024 至 2025 年"
};
export function localText(value:string,lang:'en'|'zh'){return lang==='zh'?(zh[value]??value):value;}
export function localizedKnowledge(lang:'en'|'zh'):Knowledge{
 if(lang==='en')return knowledge;
 const tr=(s:string)=>localText(s,lang);
 return {...knowledge,profile:{...knowledge.profile,tagline:tr(knowledge.profile.tagline)},projects:knowledge.projects.map(p=>({...p,title:tr(p.title),role:tr(p.role),year:p.year?tr(p.year):undefined,description:p.description.map(tr),stack:p.stack.map(tr)})),experience:knowledge.experience.map(e=>({...e,company:tr(e.company),role:tr(e.role),period:tr(e.period),achievements:e.achievements?.map(tr)})),education:knowledge.education.map(e=>({...e,institution:tr(e.institution),degree:tr(e.degree),location:e.location?tr(e.location):undefined,details:e.details?.map(tr)})),publications:knowledge.publications?.map(p=>({...p,title:tr(p.title)})),skills:Object.fromEntries(Object.entries(knowledge.skills).map(([key,values])=>[key,values.map(tr)]))};
}
export function missingProfileTranslations(){const values=[knowledge.profile.tagline,...knowledge.projects.flatMap(p=>[p.title,p.role,...p.description]),...knowledge.experience.flatMap(e=>[e.company,e.role,e.period,...(e.achievements??[])]),...knowledge.education.flatMap(e=>[e.institution,e.degree,...(e.details??[])]),...(knowledge.publications??[]).map(p=>p.title)];return values.filter(s=>!zh[s]);}
