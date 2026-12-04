export const MAX_BUILD_PACE=20;
/** Remaining visible work measured in authored milliseconds. Each role gets
 * about 0.9s to finish its visible queue. A missed frame or fast scroll may
 * demand more; the authored cadence is the floor, not the default backlog. */
export function backlogPace(remainingMs:number,visibleUnfinishedRatio:number,scrollPace:number){
 const ratio=Math.max(0,Math.min(1,visibleUnfinishedRatio));
 const pressure=1+ratio*7;
 return Math.max(1,Math.min(MAX_BUILD_PACE,Math.max(scrollPace,remainingMs/900,pressure)));
}
