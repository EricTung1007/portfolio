// Stable role identifiers are shared by construction and physical repair.
// Display names are independent of routing, task assignment and CSS classes.
export type Agent='profile'|'eng'|'care'|'research';
const labels:Record<Agent,Record<'en'|'zh',string>>={profile:{en:'profile',zh:'個人'},eng:{en:'eng',zh:'工程'},care:{en:'care',zh:'臨床'},research:{en:'academia',zh:'學術'}};
export function agentLabel(agent:Agent,lang:'en'|'zh'){return labels[agent][lang];}
