// Keep every change to one lane and give the driver time to anticipate it.
export const lanes=[0,0,-1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,-1,0,1,1,0,1,1,0,-1,0,1,1,0,-1,0];
export const distance=lanes.length*20+30,goal=15;
export function route(){
  return lanes.map((lane,i)=>({
    lane,at:32+i*20,side:lane||((i%3===0)?-1:1),
    golden:[5,14,23].includes(i),
    hazard:i%3===2?(lane===0?(i%2?-1:1):0):null
  }));
}
