/** Git-backed bilingual publication: English is canonical; Chinese is an optional translation. */
export type PublicationLanguage = 'en' | 'zh';

export interface Post {
  slug: string;
  title: string;
  date: string;
  tags: string[];
  category: string;
  body: string;
  excerpt: string;
  /** Reading time, computed at build time from the full body. */
  minutes: number;
  language: PublicationLanguage;
  translated: boolean;
  stamp: 'FIELD NOTES' | 'EXPERIMENTAL' | 'VERIFIED' | 'REVISED';
  sources: string[];
}

interface SourcePost extends Omit<Post, 'translated'> {
  path: string;
  draft: boolean;
}

import postIndex from 'virtual:post-index';
import {parseFrontmatter,isReleased,type PostIndexEntry} from './post-parse.js';

// Bodies live in their own chunk (about 150 kB gzip). The first screen does not need them, so
// they must not compete with its fonts and images: the boot warm-up asks for them right after
// the portraits, a deep link to an article asks at once, and a timer asks if nothing else did.
// Whoever needs bodies first calls loadPosts(); the request is sent only once.
const bodies = new Map<string, string>();
let settled = false;
let loading: Promise<void> | null = null;
/** Starts loading article bodies (once). Resolves when they arrived, or when loading failed (bodies then stay empty). Never rejects. */
export function loadPosts(): Promise<void> {
  return loading ??= import('./post-bodies.js').then(m => {
    for (const files of [m.en, m.zh]) for (const [path, md] of Object.entries(files)) bodies.set(path, parseFrontmatter(md).body);
  }, () => { /* offline: routes still open with empty article bodies */ }).finally(() => { settled = true; });
}
if (typeof window !== 'undefined') setTimeout(loadPosts, 4000);
/** True once waiting for bodies can no longer help. */
export const postsLoaded = () => settled;
/** Views that render or search full article text. Hidden `.` pages do not. */
export const viewNeedsPosts = (view: string) => view === 'weekly' || (view.startsWith('post:') && !view.startsWith('post:.'));

function readFiles(files: PostIndexEntry[], language: PublicationLanguage): Map<string, SourcePost> {
  const entries = new Map<string, SourcePost>();
  for (const { path, slug, meta, excerpt, minutes } of files) {
    const date = String(meta.date ?? '');
    // Schedule works without a server: only release once the daily build reaches publish_on.
    if (!isReleased(meta, new Date().toISOString().slice(0, 10))) continue;
    const rawSources = Array.isArray(meta.sources) ? meta.sources : [];
    const sources = rawSources.filter(s => /^(https?:\/\/)/i.test(s));
    const requestedStamp = String(meta.stamp ?? 'FIELD NOTES').toUpperCase();
    const stamp = (requestedStamp === 'VERIFIED' && sources.length === 0 ? 'FIELD NOTES' : requestedStamp);
    entries.set(slug, {
      slug, language, title: String(meta.title ?? slug),
      date, tags: Array.isArray(meta.tags) ? meta.tags : [],
      category: String(meta.category ?? 'Journal'), path, body: '', excerpt, minutes,
      stamp: (['FIELD NOTES','EXPERIMENTAL','VERIFIED','REVISED'].includes(stamp) ? stamp : 'FIELD NOTES') as Post['stamp'], sources,
      draft: false,
    });
  }
  return entries;
}

const english = readFiles(postIndex.en, 'en');
const chinese = readFiles(postIndex.zh, 'zh');
const timeline = [...english.values()].sort((a, b) => b.date.localeCompare(a.date));
const categories:Record<string,string>={'Technology':'技術','Product Engineering':'產品工程','Journal':'日誌'};

export function getPosts(language: PublicationLanguage = 'en'): Post[] {
  return timeline.map(en => {
    const zh = language === 'zh' ? chinese.get(en.slug) : undefined;
    const selected = zh ?? en;
    // The English article defines the stable publication section and date.
    // Translations only replace reader-facing text, not taxonomy.
    const { path, draft, ...rest } = selected;
    return { ...rest, body: bodies.get(path) ?? '', category: language==='zh'?(categories[en.category]??en.category):en.category, date: en.date, tags: en.tags, stamp: en.stamp, sources: en.sources, translated: Boolean(zh) };
  });
}

export function getPost(slug: string, language: PublicationLanguage = 'en'): Post | undefined {
  return getPosts(language).find(post => post.slug === slug);
}

export const posts = getPosts('en');
