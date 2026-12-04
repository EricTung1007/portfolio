/** Pure Markdown frontmatter helpers, shared by the build-time post index and the runtime. */
export interface PostIndexEntry {path:string;slug:string;meta:Record<string,string|string[]>;excerpt:string;minutes:number}
export type PostIndex = {en:PostIndexEntry[];zh:PostIndexEntry[]};

function plainValue(text: string): string {
  const trimmed = text.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1).replace(/\\'/g, "'").replace(/\\"/g, '"');
  }
  return trimmed;
}

export function parseFrontmatter(source: string): { meta: Record<string, string | string[]>; body: string } {
  const normalized = source.replace(/\r\n?/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/);
  if (!match) return { meta: {}, body: normalized.trim() };
  const meta: Record<string, string | string[]> = {};
  let listField: string | null = null;
  for (const line of match[1].split('\n')) {
    const keyValue = line.match(/^([\w-]+):(?:\s*(.*))?$/);
    if (keyValue) {
      const [, key, raw = ''] = keyValue;
      const value = raw.trim();
      if (!value) { meta[key] = []; listField = key; continue; }
      if (value.startsWith('[') && value.endsWith(']')) {
        meta[key] = value.slice(1, -1).split(',').map(plainValue).filter(Boolean);
      } else meta[key] = plainValue(value);
      listField = null;
    } else if (listField && /^\s+-\s+/.test(line)) {
      const items = meta[listField];
      if (Array.isArray(items)) items.push(plainValue(line.replace(/^\s+-\s+/, '')));
    }
  }
  return { meta, body: match[2].trim() };
}

export function excerptOf(body: string): string {
  const first = body.split(/\n\s*\n/).map(s => s.trim()).find(s => s && !s.startsWith('#') && !s.startsWith('!['));
  return first ? first.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`#]/g, '').slice(0, 190) : '';
}
