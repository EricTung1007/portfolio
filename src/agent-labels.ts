// Stable role identifiers are shared by construction and physical repair.
// Display names are independent of routing, task assignment and CSS classes.
export type Agent='profile'|'eng'|'care'|'research';
const labels:Record<Agent,Record<'en'|'zh',string>>={profile:{en:'editorial',zh:'編輯'},eng:{en:'engineering',zh:'工程'},care:{en:'nursing',zh:'護理'},research:{en:'academia',zh:'學術'}};
export function agentLabel(agent:Agent,lang:'en'|'zh'){return labels[agent][lang];}
