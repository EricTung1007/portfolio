import type { EnemyId, Language } from './case-engine.js';
const portraits:Record<EnemyId,string>={
 gatekeeper:['    _______    ','   /_______\\   ','  [=========]  ','   | #   # |   ','   |   -   |   ','  /|_______|\\  ',' / |   |   | \\ ','[#]|   |   |[_]','   |___|___|   ','   /_/   \\_\\   '].join('\n'),
 auditor:['   __________  ','  /_________/| ','  |[][][][]| | ','  |  .  .  | | ','  |   __   |/  ','  +--------+   ',' /| ====== |\\  ','[ ] ====== [ ] ','  |________|   ','   /_/  \\_\\    '].join('\n'),
 engine:['    .-------.   ','  ./=========\\. ',' +-------------+',' | :  _____  : |',' | : (  O  ) : |',' | :  -----  : |',' +-------------+',' |#| |#| |#| |#|',' /_\\ /_\\ /_\\ /_\\'].join('\n')
};
export function EnemySprite({id,language}:{id:EnemyId;language:Language}){
 const label=language==='zh'?({gatekeeper:'學歷守門員',auditor:'稽核官',engine:'分類機器'}[id]):id;
 return <pre role="img" aria-label={label}>{portraits[id]}</pre>;
}
