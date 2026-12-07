import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync,mkdirSync,cpSync,symlinkSync,mkdtempSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
const root=resolve('.'),dist=join(root,'dist'),source='src/data/knowledge.json';
const commits=['3a60208900cca7993a11503aa9d15fef3eb439fc','a66caa5f4a1a727dae85e02eb7b257830c64f4a7','b4cb791a42381f73ea302abd7d0a5fefb7ff816a','1f2f409d2f9aff1294ee697955001cf60438a52d'];
const git=(args,opts={})=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024,...opts}).trim();
const full=()=>git(['rev-parse','--is-shallow-repository'])==='false';
const archiveRequested=process.env.PORTFOLIO_ARCHIVE!==undefined?process.env.PORTFOLIO_ARCHIVE==='1':process.env.GITHUB_REF==='refs/heads/main';
if(!full()&&process.env.GITHUB_ACTIONS){try{git(['fetch','--unshallow','origin'],{stdio:['ignore','pipe','inherit']});}catch(e){console.warn('History remains shallow:',e.message);}}
function records(k){
 const out=new Map();for(const section of ['projects','experience','publications','education'])for(const item of k[section]??[]){
  const id=section==='experience'?item.company+'|'+item.role:section==='education'?item.institution:item.title;
  if(id)out.set(section+':'+id,item);
 }return out;
}
const current=JSON.parse(readFileSync(join(root,source),'utf8')),currentText=readFileSync(join(root,source),'utf8').split('\n'),wanted=records(current),result={complete:full(),records:{}},previous=new Map();
try{
 const revisions=git(['log','--first-parent','--reverse','--format=%H%x09%as','HEAD','--',source]).split('\n').filter(Boolean);
 for(const row of revisions){
  const [sha,date]=row.split('\t');let snapshot;try{snapshot=records(JSON.parse(git(['show',sha+':'+source])));}catch{continue;}
  for(const [id,value] of snapshot){if(!wanted.has(id))continue;const serialized=JSON.stringify(value),existing=result.records[id];
   if(!existing)result.records[id]={first:{sha,date},last:{sha,date}};else if(previous.get(id)!==serialized){existing.last={sha,date};const old=previous.get(id);if(old){try{const prev=JSON.parse(old);existing.changes=Object.keys({...prev,...value}).filter(k=>JSON.stringify(prev[k])!==JSON.stringify(value[k])).map(k=>({field:k,before:prev[k]??null,after:value[k]??null}));}catch{}}}
  }
  previous.clear();for(const [id,item] of snapshot)previous.set(id,JSON.stringify(item));
 }
 // The source line is a real line in the currently deployed JSON; do not guess a line.
 for(const [id,item] of wanted){const r=result.records[id]??(result.records[id]={});const needle=JSON.stringify(item.title??item.role??item.institution);const line=currentText.findIndex(l=>l.includes(needle));if(line>=0)r.line=line+1;}
}catch(e){result.complete=false;console.warn('Profile history incomplete:',e.message);}
mkdirSync(dist,{recursive:true});writeFileSync(join(dist,'profile-provenance.json'),JSON.stringify(result));
const manifest={snapshots:{}};
if(archiveRequested){
 try{execFileSync('node',['scripts/sync-fonts.mjs'],{cwd:root,stdio:'inherit',timeout:60000});}catch(e){console.warn('Pinned font download failed; older revisions fetch their own:',e.message);}
 for(const sha of commits){
  let temp;
  try{
   try{git(['cat-file','-e',sha+'^{commit}']);}catch{git(['fetch','origin',sha]);}
   temp=mkdtempSync(join(tmpdir(),'portfolio-archive-'));const work=join(temp,'work');
   git(['worktree','add','--detach',work,sha]);
   const lock=join(work,'package-lock.json'),currentLock=join(root,'package-lock.json');
   if(existsSync(lock)&&readFileSync(lock).equals(readFileSync(currentLock))&&existsSync(join(root,'node_modules')))symlinkSync(join(root,'node_modules'),join(work,'node_modules'),'dir');
   else execFileSync('npm',['ci','--no-audit','--no-fund'],{cwd:work,stdio:'inherit',timeout:120000});
   if(!existsSync(join(work,'public/CV.pdf'))&&existsSync(join(work,'scripts/build-cv.py')))execFileSync('python3',['scripts/build-cv.py'],{cwd:work,stdio:'inherit',timeout:120000});
   // Older revisions serve the full pinned fonts from public/fonts. Seed them from the checked download, so those builds fetch nothing.
   for(const name of ['Geist.woff2','GeistMono.woff2','OFL.txt']){const from=join(root,'scripts/.font-source',name),to=join(work,'public/fonts',name);if(existsSync(from)&&!existsSync(to)){mkdirSync(join(work,'public/fonts'),{recursive:true});cpSync(from,to);}}
   // Isolate the archive's local/session storage without rewriting its UI.
   const index=join(work,'index.html'),html=readFileSync(index,'utf8');
   const preamble='<script>(()=>{const prefix="archive:'+sha.slice(0,12)+':";for(const key of ["localStorage","sessionStorage"]){try{const s=window[key],keys=()=>Array.from({length:s.length},(_,i)=>s.key(i)).filter(k=>k&&k.startsWith(prefix));const facade={getItem:k=>s.getItem(prefix+k),setItem:(k,v)=>s.setItem(prefix+k,v),removeItem:k=>s.removeItem(prefix+k),clear:()=>keys().forEach(k=>s.removeItem(k)),key:i=>keys()[i]?.slice(prefix.length)??null,get length(){return keys().length}};Object.defineProperty(window,key,{value:facade,configurable:true});}catch{}}})();</script>';
   writeFileSync(index,html.replace(/<head[^>]*>/i,m=>m+preamble));
   execFileSync('npm',['run','build','--','--base','./'],{cwd:work,stdio:'inherit',timeout:180000,env:{...process.env,GITHUB_SHA:sha,PORTFOLIO_ARCHIVE:'0',PORTFOLIO_ARCHIVE_REQUIRED:'0',GITHUB_REF:'refs/archive/'+sha}});
   const target=join(dist,'archive',sha);mkdirSync(target,{recursive:true});cpSync(join(work,'dist'),target,{recursive:true});
   if(!existsSync(join(target,'index.html')))throw Error('missing archive index');
   manifest.snapshots[sha]={available:true,path:'archive/'+sha+'/index.html'};
  }catch(e){console.warn('Historical revision unavailable',sha,e.message);manifest.snapshots[sha]={available:false};}
  finally{if(temp){try{git(['worktree','remove','--force',join(temp,'work')]);}catch{}rmSync(temp,{recursive:true,force:true});}}
 }
}
writeFileSync(join(dist,'history-archive.json'),JSON.stringify(manifest));
if(process.env.PORTFOLIO_ARCHIVE_REQUIRED==='1'&&archiveRequested&&commits.some(sha=>!manifest.snapshots[sha]?.available))throw Error('One or more historical builds failed; see archive diagnostics.');
console.log('Profile provenance:',Object.keys(result.records).length,'records; archive:',Object.values(manifest.snapshots).filter(x=>x.available).length,'/',commits.length);
