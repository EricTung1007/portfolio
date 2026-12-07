// Canonical topic membership. Ouroboros began inside Minerva's Den, so its
// slug/category wins over the legacy Minerva category. Include tagged related work.
export type ResearchTopic='minerva'|'ouroboros';
export function topicMatches(topic:ResearchTopic,p:{slug:string;category:string;tags:readonly string[]}){
 const slug=p.slug.toLowerCase(),category=p.category.toLowerCase(),tags=p.tags.map(t=>t.toLowerCase());
 const ouro=slug.startsWith('ouroboros-')||category==='ouroboros'||tags.includes('ouroboros');
 const min=slug.startsWith('minerva')||category.includes('minerva')||tags.some(t=>t.includes('minerva'));
 return topic==='ouroboros'?ouro:!ouro&&min;
}
