// Build-time post index: titles, dates, excerpts and reading time without article bodies.
// The home page lists posts on first paint, so this stays in the main chunk; bodies load lazily.
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import type {Plugin} from 'vite';
import {parseFrontmatter,excerptOf,type PostIndex,type PostIndexEntry} from './src/post-parse';
import {readMinutes} from './src/hidden-helpers';

const ID='virtual:post-index',RESOLVED='\0'+ID;

export function buildPostIndex(root:string):{index:PostIndex;files:string[]}{
 const files:string[]=[];
 const read=(dir:string):PostIndexEntry[]=>{
  let names:string[]=[];try{names=readdirSync(join(root,dir)).filter(n=>/\.md$/i.test(n)).sort();}catch{return [];}
  return names.map(name=>{
   const file=join(root,dir,name);files.push(file);
   const {meta,body}=parseFrontmatter(readFileSync(file,'utf8'));
   return {path:'/'+dir+'/'+name,slug:name.replace(/\.md$/i,''),meta,excerpt:excerptOf(body),minutes:readMinutes(body)};
  });
 };
 return {index:{en:read('content/posts'),zh:read('content/posts/zh')},files};
}

export function postIndex():Plugin{
 let root=process.cwd();
 return {
  name:'portfolio-post-index',
  configResolved(c){root=c.root;},
  resolveId(id){return id===ID?RESOLVED:null;},
  load(id){
   if(id!==RESOLVED)return null;
   const {index,files}=buildPostIndex(root);
   files.forEach(f=>this.addWatchFile(f));
   return 'export default '+JSON.stringify(index)+';';
  },
  handleHotUpdate({file,server}){
   if(!/[\\/]content[\\/]posts[\\/].*\.md$/i.test(file))return;
   const mod=server.moduleGraph.getModuleById(RESOLVED);
   if(mod)server.moduleGraph.invalidateModule(mod);
  },
 };
}
