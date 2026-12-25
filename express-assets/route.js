// Keep every change to one lane and give the driver time to anticipate it.
export const lanes=[
  0,0,-1,-1,0,1,1,0,-1,-1,
  0,1,1,0,-1,-1,0,1,1,0,
  1,1,0,-1,0,1,1,0,-1,0,
  -1,-1,-1,0,1,1,1,0
];
const firstCup=36,spacing=23,finishStretch=22;
export const distance=firstCup+(lanes.length-1)*spacing+finishStretch,goal=15;
export function route(){
  return lanes.map((lane,i)=>({
    lane,at:firstCup+i*spacing,side:lane||((i%3===0)?-1:1),
    golden:[5,14,23,32].includes(i),
    hazard:i%3===2?(lane===0?(i%2?-1:1):0):null
  }));
}
