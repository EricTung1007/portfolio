// Full article Markdown. Imported dynamically by posts.ts so it stays out of the main chunk.
export const en = import.meta.glob('/content/posts/*.md', {
  query: '?raw', import: 'default', eager: true,
}) as Record<string, string>;

export const zh = import.meta.glob('/content/posts/zh/*.md', {
  query: '?raw', import: 'default', eager: true,
}) as Record<string, string>;
