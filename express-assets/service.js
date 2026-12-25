import {group,box,ball,tube,line,shadow,bake} from './models.js';
import {neighborhood} from './neighborhood.js';
import {mug} from './street.js';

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
  for(let i=0;i<6;i++){
    const pt=n=>[(n-3)*.028,1.294+.004*(n-3)**2,.36];
    line(body,ink,pt(i),pt(i+1),.011);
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
  return {root,arms};
}

// The camera looks out through the passenger window, toward the +X sidewalk.
// Local X runs left to right on screen. Positive local Z points into the car.
export function serviceWindow(scene){
  const curb=group(scene,5.54,.205,0);
  curb.rotation.y=-Math.PI/2;
  curb.visible=false;
  const setHouse=neighborhood(curb);
  const neighbors=coats.map((_,i)=>neighbor(curb,i));
  const ledge=group(curb);
  box(ledge,'#132036',0,0,1.92,12,.58,.31);
  box(ledge,'#435371',0,.303,1.93,12,.055,.35);
  box(ledge,'#d19c63',0,.207,2.08,12,.04,.03);
  box(ledge,'#182237',0,-.36,2.12,12,.95,.34);
  for(const x of [-.38,.38])shadow(ledge,x,.338,1.92,.52,.46);
  bake(ledge);
  const slots=[-1,1].map(side=>{
    const cup=mug(curb),shade=group(curb);
    shadow(shade,0,.011,0,1.48,.96);
    return {side,cup,shade};
  });
  const buttons=[...document.querySelectorAll('.guest')];
  let waiting=0,serial=0;
  function arrive(i){
    const slot=slots[i],button=buttons[i];
    slot.cup.visible=slot.shade.visible=false;
    if(slot.person)slot.person.root.visible=false;
    slot.person=null;
    button.hidden=true;
    if(!waiting)return;
    waiting--;
    // Each side cycles through a separate queue of neighbors.
    slot.person=neighbors[i*3+(serial+slot.turn++)%3];
    slot.x=slot.side*.69;
    slot.person.root.visible=false;
    slot.shade.position.x=slot.x;
    slot.shade.position.y=.033;
    slot.age=null;slot.enter=0;slot.served=false;
    button.hidden=button.disabled=false;
    button.classList.remove('received');
  }
  function show(round,count){
    waiting=count;serial=round;
    neighbors.forEach(n=>n.root.visible=false);
    curb.visible=true;setHouse(round);
    slots.forEach((slot,i)=>{slot.turn=0;arrive(i)});
  }
  function offer(index){
    const slot=slots[index];
    if(!slot?.person||slot.age!==null)return;
    slot.age=0;
    buttons[index].disabled=true;
  }
  const ease=t=>t*t*(3-2*t);
  function update(dt,camera,aspect,onDelivery,closed=false){
    const d=4.2,viewHeight=Math.max(3.94,3.16/aspect),viewWidth=viewHeight*aspect;
    camera.position.set(5.54-d,1.49,0);
    camera.lookAt(5.54,1.49,0);
    camera.fov=2*Math.atan(viewHeight/(2*d))*180/Math.PI;
    camera.updateProjectionMatrix();
    const trayY=1.285-.36*viewHeight*(1-1.92/d);
    ledge.position.y=trayY-.33;
    for(const [i,n] of slots.entries()){
      if(!n.person)continue;
      const button=buttons[i],{root,arms}=n.person;
      root.visible=n.cup.visible=n.shade.visible=true;
      button.style.left=(50+100*n.x/viewWidth)+'%';
      button.style.width=Math.min(49,136/viewWidth)+'%';
      // Keep the order marker above the hat across narrow and wide windows.
      button.style.setProperty('--hat',(50-89/viewHeight)+'%');

      n.enter+=dt;
      if(n.age!==null)n.age+=dt;
      const elapsed=n.age??0;
      const flight=ease(Math.min(1,elapsed/.29));
      const bob=.012*Math.sin(n.enter*4+i);
      const hop=.11*Math.sin(Math.PI*Math.min(1,Math.max(0,(elapsed-.29)/.32)));
      const retreat=ease(Math.max(0,Math.min(1,(elapsed-.62)/.21)));
      const enter=1-ease(Math.min(1,n.enter/.21));
      const offset=n.side*viewWidth*.58*(retreat+enter);
      root.position.set(n.x+offset,.028+bob+hop,0);
      root.rotation.y=-n.x*.16;
      n.shade.position.x=n.x+offset;
      const hold=Math.min(1,flight*1.8);
      arms.forEach((arm,j)=>{
        arm.rotation.y=(j===0?1:-1)*.29*hold;
        arm.rotation.x=-(1-hold)*(j===i?1+.27*Math.sin(n.enter*8):-.45);
      });
      const height=trayY+.19;
      n.cup.position.set(n.x*(.55+.36*flight)+offset*flight,
        height+(1.11+bob+hop-height)*flight+.38*Math.sin(Math.PI*flight),
        1.92-1.395*flight);
      n.cup.scale.setScalar(.39+.05*flight);
      n.cup.rotation.y=-.14*n.side;
      if(flight===1&&!n.served){
        n.served=true;
        button.classList.add('received');
        onDelivery();
      }
      if(elapsed>=.83&&!closed)arrive(i);
    }
    return slots.every(n=>!n.person);
  }
  function hide(){curb.visible=false}
  return {show,offer,update,hide};
}
