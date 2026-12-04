import {execFileSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const docs = /^(?:README\.md|HANDOFF\.md|FEATURES\.md|docs\/[^\\]*\.md)$/;
const content = /^content\/posts\/(?:zh\/)?[^/]+\.md$/;
export function classify(paths) {
  if (!paths.length) return 'full';
  if (paths.every(p => docs.test(p))) return 'docs';
  if (paths.every(p => docs.test(p) || content.test(p))) return 'content';
  return 'full';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let scope = 'full';
  const {BASE_SHA, HEAD_SHA, GITHUB_OUTPUT} = process.env;
  if (BASE_SHA && HEAD_SHA) {
    try {
      if (!/^[a-f0-9]{40}$/i.test(BASE_SHA) || !/^[a-f0-9]{40}$/i.test(HEAD_SHA)) throw Error('invalid revision');
      const paths = execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', BASE_SHA+'...'+HEAD_SHA], {encoding:'utf8'}).split('\0').filter(Boolean);
      scope = classify(paths);
    } catch (error) { console.warn('Cannot determine scope; running full CI:', error.message); }
  }
  console.log('CI scope:', scope);
  if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, 'scope='+scope+'\n');
}
