// RSS 2.0 feeds, built from the same Markdown files and release rules as the Weekly page.
// English is canonical. The Chinese feed uses a translation when one is released and
// otherwise lists the English article, marked as such, so both feeds hold the same posts.
import type {Plugin} from 'vite';
import {buildPostIndex} from './vite-post-index';
import {isReleased,type PostIndexEntry} from './src/post-parse';

export const SITE = (process.env.SITE_URL ?? 'https://erictung1007.github.io/portfolio/').replace(/\/?$/, '/');
const TITLES = {en: "Eric Tung's Weekly", zh: 'Eric 的週刊'};
const DESCRIPTIONS = {
  en: 'Weekly writing by Eric Tung on software, local AI and clinical software.',
  zh: 'Eric Tung 的每週文章，主題是軟體、本地 AI 與臨床軟體。',
};
export const FEED_FILES = {en: 'feed.xml', zh: 'feed.zh.xml'} as const;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rfc822 = (day: string) => new Date(day + 'T00:00:00Z').toUTCString();
const list = (v: string | string[] | undefined) => (Array.isArray(v) ? v : []).filter(Boolean);

export function buildFeeds(root: string, site = SITE, todayUTC = new Date().toISOString().slice(0, 10)): Record<'en' | 'zh', string> {
  const {index} = buildPostIndex(root);
  const zh = new Map<string, PostIndexEntry>();
  for (const e of index.zh) if (isReleased(e.meta, todayUTC)) zh.set(e.slug, e);
  // Same order as the Weekly page: newest first, file name order within one day.
  const posts = index.en.filter(e => isReleased(e.meta, todayUTC)).sort((a, b) => String(b.meta.date).localeCompare(String(a.meta.date)));
  const render = (lang: 'en' | 'zh') => {
    const items = posts.map(en => {
      const tr = lang === 'zh' ? zh.get(en.slug) : undefined, shown = tr ?? en;
      const link = site + '#/writing/' + encodeURIComponent(en.slug);
      const title = String(shown.meta.title ?? en.slug) + (lang === 'zh' && !tr ? '（英文原文）' : '');
      const categories = [String(en.meta.category ?? 'Journal'), ...list(en.meta.tags)];
      return '    <item>\n      <title>' + esc(title) + '</title>\n      <link>' + esc(link) + '</link>\n      <guid isPermaLink="true">' + esc(link) + '</guid>\n      <pubDate>' + rfc822(String(en.meta.date)) + '</pubDate>\n'
        + categories.map(c => '      <category>' + esc(c) + '</category>\n').join('')
        + '      <description>' + esc(shown.excerpt) + '</description>\n    </item>\n';
    }).join('');
    // The date of the newest post, not the build time, so an unchanged feed stays byte-identical.
    const updated = posts.length ? rfc822(String(posts[0].meta.date)) : rfc822(todayUTC);
    return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>' + esc(TITLES[lang]) + '</title>\n    <link>' + esc(site + '#/weekly') + '</link>\n    <description>' + esc(DESCRIPTIONS[lang]) + '</description>\n    <language>' + (lang === 'zh' ? 'zh-TW' : 'en') + '</language>\n    <lastBuildDate>' + updated + '</lastBuildDate>\n    <atom:link href="' + esc(site + FEED_FILES[lang]) + '" rel="self" type="application/rss+xml"/>\n' + items + '  </channel>\n</rss>\n';
  };
  return {en: render('en'), zh: render('zh')};
}

export function feeds(): Plugin {
  let root = process.cwd();
  return {
    name: 'portfolio-feeds',
    configResolved(c) { root = c.root; },
    generateBundle() {
      const built = buildFeeds(root);
      for (const lang of ['en', 'zh'] as const) this.emitFile({type: 'asset', fileName: FEED_FILES[lang], source: built[lang]});
    },
    // The dev server serves the same files, rebuilt on every request so edits show at once.
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = (req.url ?? '').split('?')[0].replace(/^\//, '');
        const lang = (Object.keys(FEED_FILES) as Array<'en' | 'zh'>).find(l => FEED_FILES[l] === name);
        if (!lang) return next();
        res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
        res.end(buildFeeds(root)[lang]);
      });
    },
  };
}
