export const flavors=[
  {name:'White',color:'#fff1c6',accent:'#71cafa'},
  {name:'Peppermint',color:'#ef1936',accent:'#fffbe2'},
  {name:'Regular',color:'#874328',accent:'#ffbd65'},
  {name:'Mexican',color:'#13a780',accent:'#ffc73c'}
];
export const rounds=3,goal=20,stopTime=14,perFlavor=8;
const lanes=[
  [0,0,-1,0,1,1,0,-1,-1,0,1],
  [0,1,1,0,-1,0,1,0,-1,-1,0],
  [0,-1,-1,0,1,0,-1,0,1,1]
];
export const spacing=31;
export function route(round){
  const start=lanes.slice(0,round).flat().length;
  return lanes[round].map((lane,i)=>({
    lane,at:42+i*spacing,flavor:(start+i)%flavors.length,
    hazard:i%3===1?(lane===0?(i%2?-1:1):0):null
  }));
}
export function retry(item,last){
  const lane=last.lane===0?(item.lane||1):0;
  return {lane,at:last.at+spacing,flavor:item.flavor,hazard:null};
}
export const patience=seconds=>Math.min(1,Math.max(0,(seconds-.8)/5));
export const reward=seconds=>Math.round(100-75*patience(seconds));

// Project the flick to the depth of the catch. A little aim assistance near
// either hand keeps short flicks forgiving while wide or weak shots miss.
export function aim(dx,up,ms,height,viewHeight){
  const rise=up/height;
  const distance=Math.min(1.45,rise*2.55+up/Math.max(60,ms)*450/height);
  const slope=dx/Math.max(1,up);
  const x=slope*Math.min(1.59,viewHeight*.32);
  const target=Math.sign(x)*.69;
  const reaches=distance>=.40;
  const aimed=reaches&&target!==0&&Math.abs(x-target)<.61;
  return {x:aimed?target:Math.max(-2,Math.min(2,x)),index:aimed?(x<0?0:1):-1,
    power:distance,short:!reaches};
}
