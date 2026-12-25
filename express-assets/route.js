// Two servings per pickup. A golden pair collects the next three pairs too.
const lanes=[
  [0,0,-1,-1,0,1],
  [0,1,1,0,-1,-1],
  [0,-1,0,1,1,0]
];
export const rounds=lanes.length,blockLength=229,goal=20,stopTime=10;
export function route(round){
  return lanes[round].map((lane,i)=>({
    lane,at:38+i*28,golden:i===2,
    hazard:i===1||i===4?(lane===0?(i===1?-1:1):0):null
  }));
}
