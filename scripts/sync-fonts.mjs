import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const ref='ef2597cfc42f4797676df105517ccc0a1cfa6569';
const root='https://raw.githubusercontent.com/vercel/geist-font/'+ref+'/';
const files=[
 ['Geist.woff2','fonts/Geist/webfonts/Geist%5Bwght%5D.woff2','71dab8bedba3bfef5dccd7875ed05cac44c7345d'],
 ['GeistMono.woff2','fonts/GeistMono/webfonts/GeistMono%5Bwght%5D.woff2','0e746fc18223dfcb107a85502a0abe1b1a02d51a'],
 ['OFL.txt','OFL.txt','999fa2373263f4ce66077075c9ede594c6a49510']
];
const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const dir=new URL('../public/fonts/',import.meta.url);await mkdir(dir,{recursive:true});
await Promise.all(files.map(async ([name,path,expected])=>{
 const dest=new URL(name,dir);try{if(sha(await readFile(dest))===expected)return;}catch{}
 const response=await fetch(root+path,{signal:AbortSignal.timeout(25000)});
 if(!response.ok)throw Error('Font source returned '+response.status+' for '+name);
 const data=Buffer.from(await response.arrayBuffer());
 if(sha(data)!==expected)throw Error('Font integrity mismatch: '+name);
 await writeFile(dest,data);
 console.log('Verified pinned font asset: '+name);
}));
