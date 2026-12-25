import {group,box,ball,tube,line,shadow,bake} from './models.js';
import {neighborhood} from './neighborhood.js';
import {aim,patience,reward} from './route.js';

const coats=['#df1934','#167d66','#4865be','#f99b22','#974ba1','#176185'];
const hats=['#ffbd32','#ec3145','#42b4ac','#ba2033','#ed8894','#ef9c29'];
const faces=['#a95633','#ffd0a6','#e59664','#713622','#f1b588','#bd7654'];
function neighbor(parent,index){
  const root=group(parent),body=group(root),coat=coats[index],hat=hats[index],skin=faces[index];
  const cream='#fff0cd',ink='#2a1721';
  for(const side of [-1,1]){
    tube(body,'#19233c',side*.14,.32,0,.128,.5);
    ball(body,'#482923',side*.14,.119,.072,.14,.11,.206);
  }
  tube(body,coat,0,.766,0,.366,.704,.75,20);
  tube(body,cream,0,.446,0,.37,.054,.99,20);
  for(const y of [.57,.72,.87])ball(body,'#ffda86',0,y,.34-(y-.57)*.13,.031);
  tube(body,hat,0,1.087,0,.358,.168,1,24);
  box(body,hat,-.155,.973,.32,.121,.31,.063).rotation.z=-.17;
  ball(body,skin,0,1.42,0,.388,.381,.382);
  for(const side of [-1,1]){
    ball(body,ink,side*.132,1.419,.353,.031,.051,.028);
    ball(body,'#fff4e7',side*.132+.009,1.439,.376,.009);
    ball(body,'#e8866a',side*.211,1.339,.307,.055,.029,.026);
    ball(body,skin,side*.367,1.39,0,.066,.099,.066);
  }
  if(index%3===1){
    ball(body,'#402333',0,1.62,-.058,.418,.337,.407);
    for(const s of [-1,1])ball(body,hat,s*.406,1.426,0,.094,.162,.153);
    for(let j=-3;j<=3;j++)ball(body,'#402333',j*.093,1.66-.006*j*j,.27-.013*j*j,.108);
    tube(body,hat,0,1.809,0,.343,.069,.85);
  }else{
    ball(body,coat,0,1.685,-.012,.418,.299,.404);
    tube(body,index%2?hat:cream,0,1.619,0,.416,.129,.99,24);
    ball(body,hat,0,1.977,-.035,.129);
  }
  bake(body);
  const arms=[];
  for(const side of [-1,1]){
    const arm=group(root,side*.28,.982,0);
    line(arm,coat,[0,0,0],[side*.125,-.09,.243],.103);
    line(arm,coat,[side*.125,-.09,.243],[side*.038,.026,.464],.099);
    ball(arm,hat,side*.018,.037,.494,.109,.124,.112);
    arms.push(bake(arm));
  }
  const brows=[-1,1].map(s=>box(root,ink,s*.131,1.51,.348,.126,.027,.032));
  const mouth=Array.from({length:9},()=>ball(root,ink,0,0,0,.016));
  function mood(anger){
    brows.forEach((b,i)=>{
      b.rotation.z=(i?1:-1)*(anger*.78-.17);
      b.position.y=1.524-anger*.039;
    });
    mouth.forEach((dot,i)=>{
      const x=(i-4)*.023;
      dot.position.set(x,1.289+.04*anger+(.051-.103*anger)*((i-4)/4)**2,.366);
    });
  }
  return {root,arms,mood};
}

// The camera looks out through the passenger window, toward the +X sidewalk.
// Local X runs left to right on screen. Positive local Z points into the car.
export function serviceWindow(scene,mugs){
  const curb=group(scene,5.54,.205,0);
  curb.rotation.y=-Math.PI/2;
  curb.visible=false;
  const setHouse=neighborhood(curb);
  const neighbors=coats.map((_,i)=>neighbor(curb,i));
  neighbors.forEach(n=>n.root.visible=false);
  const ledge=group(curb);
  box(ledge,'#132036',0,0,1.92,12,.58,.31);
  box(ledge,'#435371',0,.303,1.93,12,.055,.35);
  box(ledge,'#d19c63',0,.207,2.08,12,.04,.03);
  box(ledge,'#182237',0,-.36,2.12,12,.95,.34);
  shadow(ledge,0,.338,1.92,.74,.49);
  bake(ledge);
  const markers=[...document.querySelectorAll('.guest')];
  const slots=markers.map((marker,i)=>{
    const shade=group(curb);
    shadow(shade,0,.044,0,1.48,.96);
    return {x:i ? .69 : -.69,marker,shade};
  });
  const ready=mugs.map(m=>{
    const cup=m.clone();curb.add(cup);cup.visible=false;
    return cup;
  });
  const guide=group(curb);
  for(let i=0;i<10;i++){
    const dot=ball(guide,'!#ffdf87',0,0,0,.026);
    dot.renderOrder=1;
    dot.material.depthTest=false;dot.material.depthWrite=false;
  }
  const distance=4.2;
  let queue=[],serial=0,shot=null,hand=null,viewHeight=4,trayY=0;
  function arrive(i){
    const n=slots[i];
    if(n.person)n.person.root.visible=false;
    if(n.catchCup)n.catchCup.removeFromParent();
    n.catchCup=null;
    n.shade.visible=false;
    n.marker.hidden=true;
    n.person=null;
    const others=slots.filter(other=>other!==n&&other.person&&!other.served).length;
    if(queue.length<=others)return;
    n.person=neighbors[i*3+(serial+n.turn++)%3];
    n.wait=0;n.served=false;n.elapsed=0;
    n.marker.classList.remove('received');
  }
  function refill(){
    if(hand)hand.visible=false;
    hand=ready[queue[0]];
    if(hand){
      hand.visible=true;
      hand.rotation.set(0,0,0);
      hand.position.set(0,trayY+.196,1.92);
      hand.scale.setScalar(.43);
    }
  }
  function show(round,flavors){
    serial=round;queue=flavors.slice();shot=null;
    guide.visible=false;
    curb.visible=true;setHouse(round);
    for(const n of slots){
      if(n.person)n.person.root.visible=false;
      n.person=null;n.turn=0;
    }
    slots.forEach((_,i)=>arrive(i));
    refill();
  }
  function target(dx,up,ms,height){
    const arc=aim(dx,up,ms,height,viewHeight);
    const guest=slots[arc.index];
    if(guest?.person&&!guest.served)arc.x=guest.x*.91;
    else arc.index=-1;
    return arc;
  }
  function position(pos,arc,t){
    const range=arc.short ? .5 : 1;
    const start=trayY+.196;
    // A parabola from the sill to the outstretched mittens, with a
    // shorter, lower arc for a weak toss and follow-through for misses.
    const end=arc.short ? .14 : 1.11;
    pos.set(arc.x*t,start+(end-start)*t+(2.1+arc.power)*t*(1-t),1.92-1.395*range*t);
  }
  function preview(...args){
    guide.visible=!!args.length&&!shot&&!!hand;
    if(!guide.visible)return;
    const arc=target(...args);
    guide.children.forEach((dot,i)=>position(dot.position,arc,(i+1)*.094));
  }
  function toss(...args){
    guide.visible=false;
    if(!hand||shot)return;
    shot={...target(...args),time:0};
  }
  function keyboard(side){
    toss(side*85,200,200,600);
  }
  const ease=t=>t*t*(3-2*t);
  function update(dt,camera,aspect,onDelivery,closed=false,approach=0){
    viewHeight=Math.max(3.94,3.16/aspect);
    const width=viewHeight*aspect;
    camera.position.set(5.54-distance-approach*.44,1.49+approach*.18,approach*.83);
    camera.lookAt(5.54,1.49,-approach*.39);
    camera.fov=2*Math.atan(viewHeight/(2*distance))*180/Math.PI;
    camera.updateProjectionMatrix();
    trayY=1.285-.36*viewHeight*(1-1.92/distance);
    ledge.position.y=trayY-.33;
    if(hand){
      hand.scale.setScalar(.43);
      hand.position.set(0,trayY+.196,1.92);
    }
    if(shot){
      shot.time+=dt;
      const t=shot.time/.42;
      position(hand.position,shot,t);
      hand.rotation.z=-shot.x*.4*Math.sin(Math.PI*t);
      if(shot.index>=0&&t>=1){
        const n=slots[shot.index];
        n.served=true;n.elapsed=0;
        n.catchCup=hand.clone();curb.add(n.catchCup);
        n.marker.classList.add('received');
        n.marker.textContent='+'+reward(n.wait);
        onDelivery(reward(n.wait));
        queue.shift();shot=null;refill();
      }else if(shot.index<0&&t>=1.34){
        onDelivery(0);
        shot=null;refill();
      }
    }
    for(const [i,n] of slots.entries()){
      if(!n.person)continue;
      const {root,arms,mood}=n.person;
      root.visible=n.shade.visible=true;
      if(n.served)n.elapsed+=dt;
      else if(!closed)n.wait+=dt;
      const anger=n.served?0:patience(n.wait);
      mood(anger);
      const departing=ease(Math.max(0,Math.min(1,(n.elapsed-.36)/.23)));
      const entering=1-ease(Math.min(1,n.wait/.2));
      const offset=Math.sign(n.x)*width*.58*(departing+entering);
      n.marker.hidden=entering>.35||departing>.55;
      n.marker.style.left=(50+100*n.x/width)+'%';
      n.marker.style.setProperty('--hat',(50-89/viewHeight)+'%');
      if(!n.served){
        n.marker.style.setProperty('--patience',Math.round(150*(1-anger)));
        const label=reward(n.wait)+' pts';
        if(n.marker.textContent!==label)n.marker.textContent=label;
      }
      const bob=.015*Math.sin(n.wait*(4+anger*7)+i);
      const hop=.115*Math.sin(Math.PI*Math.min(1,n.elapsed/.33));
      root.position.set(n.x+offset,.028+bob+hop,0);
      root.rotation.y=-n.x*.16;
      n.shade.position.x=n.x+offset;
      const hold=n.served?1:shot?.index===i?Math.min(1,shot.time/.32):0;
      arms.forEach((arm,j)=>{
        arm.rotation.y=(j===0?1:-1)*.29*hold;
        arm.rotation.x=-(1-hold)*(j===i?1+.27*Math.sin(n.wait*(8+anger*7)):-.45);
      });
      if(n.catchCup){
        n.catchCup.position.set(n.x*.91+offset,1.11+bob+hop,.525);
        n.catchCup.rotation.z=0;
      }
      if(n.elapsed>=.59)arrive(i);
    }
    return slots.every(n=>!n.person);
  }
  function hide(){curb.visible=false;guide.visible=false}
  return {show,toss,preview,keyboard,update,hide};
}
