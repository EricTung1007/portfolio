// The build-time post index must describe exactly the Markdown files, with the
// same excerpt and reading time the runtime would compute from the full body.
import assert from 'node:assert/strict';
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

const root=new URL('..',import.meta.url).pathname;
const entry='/tmp/portfolio-post-index-entry.ts',out='/tmp/portfolio-post-index.mjs';
writeFileSync(entry,`export {buildPostIndex} from '${root}vite-post-index';export {parseFrontmatter,excerptOf} from '${root}src/post-parse';export {readMinutes} from '${root}src/hidden-helpers';`);
execFileSync(join(root,'node_modules/.bin/esbuild'),[entry,'--bundle','--platform=node','--format=esm','--external:vite','--log-level=warning','--outfile='+out],{stdio:'inherit'});
const {buildPostIndex,parseFrontmatter,excerptOf,readMinutes}=await import(out);

const {index,files}=buildPostIndex(root);
for(const [lang,dir] of [['en','content/posts'],['zh','content/posts/zh']]){
 const names=readdirSync(join(root,dir)).filter(n=>/\.md$/i.test(n)).sort();
 assert.deepEqual(index[lang].map(e=>e.slug+'.md'),names,lang+' index lists every Markdown file');
 for(const e of index[lang]){
  assert.equal(e.path,'/'+dir+'/'+e.slug+'.md');
  const md=readFileSync(join(root,dir,e.slug+'.md'),'utf8');
  const {meta,body}=parseFrontmatter(md);
  assert.deepEqual(e.meta,meta,e.slug+' frontmatter');
  assert.equal(e.excerpt,excerptOf(body),e.slug+' excerpt');
  assert.equal(e.minutes,readMinutes(body),e.slug+' reading time');
  assert(!('body' in e),e.slug+' index carries no article body');
 }
}
assert.equal(files.length,index.en.length+index.zh.length,'every file is watched in dev');
console.log('PASS post index: '+index.en.length+' en / '+index.zh.length+' zh');
