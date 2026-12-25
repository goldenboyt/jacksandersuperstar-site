import {route,distance,goal} from './route.js';
import {createTicket} from './ticket.js';
import * as T from './three.module.min.js';
import {group,glow,shadow,makeCar,fir,star,ball,bake} from './models.js';
import {street,customer,mug,snowman} from './street.js';
const $=id=>document.getElementById(id),game=$('game'),song=$('song');
const clamp=(x,l,r)=>Math.min(r,Math.max(l,x));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.1,112);
const canvas=$('world');
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})}
catch{
  $('play').hidden=true;
  document.querySelector('.intro p').textContent='Enable WebGL in your browser to drive.';
  throw new Error('WebGL unavailable');
}
scene.fog=new T.FogExp2(0x203861,.031);
scene.add(new T.HemisphereLight(0xfff4ef,0x637ace,1.42));
function sun(c,i,x,y,z){
  const light=new T.DirectionalLight(c,i);light.position.set(x,y,z);scene.add(light)
}
sun(0xffe2b0,1.75,-5,8,5);sun(0xa5ccff,1.78,4,5,-4);
const scenery=street(scene);
const car=await makeCar(scene).catch(error=>{
  $('play').disabled=false;
  $('play').querySelector('span').textContent='Reload';
  $('play').onclick=()=>location.reload();
  document.querySelector('.intro p').textContent='The car didn’t load. Check your connection.';
  throw error;
});
const finish=group(scene,0,0,-700);
fir(finish,0,0,0,10);star(finish,0,10,0,.82);
for(let i=0;i<90;i++){
  const y=i*.089+1.48,r=(10-y)*.32;
  ball(finish,i%3?'!#ffe795':'!#ff493b',r*Math.cos(i*.45),y,r*Math.sin(i*.45),.1);
}
bake(finish);
const good=mug(scene),gold=mug(scene,true),bad=snowman(scene);
const guests=[customer(scene,-1),customer(scene,1)];
const pool=group(scene);
shadow(pool,0,.03,0,1.88,1.2);
glow(pool,'#ffbf56',0,.04,0,1.85,2,.7).rotation.x=-Math.PI/2;
const prototypes=[good,gold,bad,...guests,pool];
prototypes.forEach(m=>m.removeFromParent());
let aspect;
function resize(){
  const w=game.clientWidth,h=game.clientHeight;
  aspect=w/h;camera.aspect=aspect;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(2050000/(w*h))));
  renderer.setSize(w,h,false);camera.updateProjectionMatrix();
  if(prev)renderer.render(scene,camera);
}

let now=0,prev=0,dist=0,score=0,streak=0,best=0,slow=0,boost=0,lane=0,transition=0,items=[],throws=[],messageTime=0;
resize();addEventListener('resize',resize);
function titleScene(dt){
  camera.position.set(0,3.05,Math.max(aspect>1.9?11.7:10.72,5.83/aspect+1));
  camera.lookAt(-.14,1.97,0);
  car.rotation.y=-.705+.053*Math.sin(now*.55);
  car.userData.shine(now,-car.rotation.y);
  scenery(0,dt,0,aspect);
}
function render(timestamp){
  const dt=Math.min(.072,(timestamp-prev)/1000);prev=timestamp;
  if(!document.hidden&&game.dataset.state!=='paused'&&game.dataset.state!=='finish'){
    now+=dt;
    if(game.dataset.state==='title')titleScene(dt);else drive(dt);
    renderer.render(scene,camera);
  }
  requestAnimationFrame(render);
}
requestAnimationFrame(render);
$('play').disabled=false;$('play').querySelector('span').textContent='Play';


const state=()=>game.dataset.state;
const laneWidth=3.04;
const chase=new T.Vector3();
let muted=false,trackReady=false,ticketFile,ticketUrl,run=0;
function soundUI(){
  const off=muted||(!trackReady&&state()!=='title');
  $('audio').classList.toggle('muted',off);
  $('audio').title=off?'Play music':'Mute music';
  $('audio').setAttribute('aria-label',$('audio').title);
}
function music(){
  song.muted=muted;
  if(!muted&&state()!=='paused'){
    song.play().then(()=>{trackReady=true;soundUI()}).catch(()=>{trackReady=false;soundUI()});
  }
  soundUI();
}
$('audio').onclick=()=>{
  muted=state()==='title'?!muted:trackReady&&!muted;
  music();
};
function stateTo(next){
  game.dataset.state=next;
  $('splash').hidden=next!=='title';$('hud').hidden=next!=='play';
  $('pause').hidden=next!=='play';$('exit').hidden=next==='play';
  $('break').hidden=next!=='paused';$('finish').hidden=next!=='finish';
}
function tell(text,seconds=.83){
  $('message').textContent=text;messageTime=seconds;
  $('message').animate([{transform:'translateY(10px) scale(.88)',opacity:.3},{transform:'translateY(0) scale(1)',opacity:1}],{duration:180,easing:'ease-out'});
}
function begin(){
  run++;
  for(const item of items)item.root.removeFromParent();
  for(const t of throws)t.m.removeFromParent();
  items=[];throws=[];transition=score=dist=streak=best=boost=slow=lane=0;
  car.position.set(0,0,0);car.rotation.set(0,-.705,0);
  $('served').textContent='0';$('hint').style.opacity=1;
  $('hint').textContent=matchMedia('(pointer:coarse)').matches?'Swipe or tap to steer':'Use ← → to steer';
  $('notice').textContent='';
  stateTo('play');music();tell('Drive through the cups!',4.1);
  for(const record of route()){
    const root=group(scene),cup=(record.golden?gold:good).clone(),guest=guests[record.side===1?1:0].clone();
    root.add(cup,guest);guest.position.z=-6;
    const light=pool.clone();root.add(light);light.position.x=cup.position.x=record.lane*laneWidth;
    if(record.hazard!==null){const hazard=bad.clone();root.add(hazard);hazard.position.x=record.hazard*laneWidth}
    root.visible=false;
    items.push({...record,root,cup,guest,light});
  }
}
function serve(item){
  score++;streak++;best=Math.max(streak,best);
  $('served').textContent=String(score);
  item.light.visible=false;item.served=true;
  const m=item.cup;scene.add(m);
  throws.push({m,item,age:0,x:car.position.x});
  if(item.golden)boost=3.75;
  if(score===goal)tell('15 served!',1.55);
  else if(item.golden)tell('Cocoa rush!',1.2);
  else tell(streak>=3?streak+' in a row!':'+1 cup');
}
function drive(dt){
  transition=Math.min(1,transition+dt/1.25);
  const f=transition*transition*(3-2*transition);
  boost=Math.max(0,boost-dt);slow=Math.max(0,slow-dt);
  const speed=(boost?15.6:slow?7:12.25)*f;
  dist+=speed*dt;
  const dx=lane*laneWidth-car.position.x;
  car.position.x+=dx*(1-Math.exp(-dt*10));
  car.position.y=slow ? .068*Math.abs(Math.sin(slow*12)):.012*Math.sin(now*6)*f;
  car.rotation.y=-.705-(Math.PI-.705)*f-clamp(dx*.084,-.21,.21)*f;
  car.rotation.z=clamp(dx*.025,-.068,.068)*f;
  car.userData.shine(now,-car.rotation.y);
  const narrow=clamp((1.02-aspect)/.6,0,1);
  const z=11.7+narrow*5.6,cy=7.2+narrow*2;
  const follow=car.position.x*(.11+.46*narrow);
  chase.set(follow,cy,z);
  camera.position.set(0,3.05,Math.max(aspect>1.9?11.7:10.72,5.83/aspect+1)).lerp(chase,f);
  camera.fov=44+6*f;camera.updateProjectionMatrix();
  camera.lookAt(-.14*(1-f)+follow,1.97+(1.84+1.4*narrow)*f,0);
  scenery(dist,dt,speed,aspect);
  finish.position.z=dist-distance-9;
  finish.visible=finish.position.z>-82;
  $('route').firstElementChild.style.transform='scaleX('+Math.min(1,dist/distance)+')';
  if(dist>55)$('hint').style.opacity=0;
  messageTime-=dt;
  if(messageTime<0)$('message').textContent=boost?'Cocoa rush!':'';
  for(const item of items){
    const z=dist-item.at;
    item.root.visible=z>-80&&z<23;
    if(!item.root.visible)continue;
    item.root.position.z=z;
    if(!item.served){
      item.cup.position.y=1.12+.12*Math.sin(now*3+item.at);
      item.cup.rotation.y=.32*Math.sin(now*2);
    }else if(z>3){
      item.guest.position.y=.12+.27*Math.max(0,Math.sin((z-3)*.82));
      item.guest.rotation.z=.1*Math.sin((z-3)*.81);
    }
    if(item.passed)continue;
    const near=x=>Math.abs(car.position.x-x*laneWidth)<1.64;
    if(z>=-2.2&&(near(item.lane)||boost)){
      serve(item);item.passed=true;
    }else if(z>=.65){
      item.passed=true;streak=0;
      if(item.hazard!==null&&near(item.hazard)){slow=.88;tell('Snow bump!')}
    }
  }
  throws=throws.filter(t=>{
    t.age+=dt;const q=Math.min(1,t.age/.52);
    t.m.position.set(t.x+(t.item.side*5.22-t.x)*q,1.57+2.22*Math.sin(Math.PI*q),t.item.root.position.z-6*q);
    t.m.rotation.z=-.25*Math.sin(q*Math.PI)*t.item.side;t.m.scale.setScalar(1-.52*q);
    if(q<1)return true;
    t.m.removeFromParent();return false;
  });
  if(dist>=distance)complete();
}
function steer(d){
  if(state()!=='play')return;
  lane=clamp(lane+d,-1,1);
  $('hint').style.opacity=0;
}
let contact=null;
canvas.addEventListener('pointerdown',e=>{
  if(state()!=='play'||!e.isPrimary)return;
  canvas.setPointerCapture(e.pointerId);
  contact={x:e.clientX,y:e.clientY,swiped:false};
});
canvas.addEventListener('pointermove',e=>{
  if(!contact||!e.isPrimary)return;
  const dx=e.clientX-contact.x;
  if(Math.abs(dx)>Math.min(50,game.clientWidth*.09)){
    steer(Math.sign(dx));contact.x=e.clientX;contact.swiped=true;
  }
});
canvas.addEventListener('pointerup',e=>{
  if(contact&&!contact.swiped&&e.isPrimary)steer(e.clientX<game.clientWidth/2?-1:1);
  contact=null;
});
canvas.addEventListener('pointercancel',()=>contact=null);
$('left').onclick=()=>steer(-1);$('right').onclick=()=>steer(1);
function pause(){
  if(state()!=='play')return;
  stateTo('paused');contact=null;song.pause();$('resume').focus();
}
function resume(){
  stateTo('play');prev=performance.now();music();
}
$('play').onclick=$('again').onclick=$('restart').onclick=begin;
$('pause').onclick=pause;$('resume').onclick=resume;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pause();song.pause()}
  else if(state()==='finish')music();
});
document.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.key==='Escape'){if(state()==='paused')resume();else pause()}
  if(state()!=='play')return;
  if(['ArrowLeft','a','A'].includes(e.key))steer(-1);
  if(['ArrowRight','d','D'].includes(e.key))steer(1);
  if(e.code==='Space'){e.preventDefault();pause()}
});
function complete(){
  stateTo('finish');contact=null;
  const id=run;
  $('result').textContent=score>=goal?'Route complete!':'End of the line';
  $('ticket').alt=score+' cups served, best streak of '+best+'. Goal 15.';
  $('share').disabled=true;$('download').hidden=false;$('download').removeAttribute('href');
  const ticket=createTicket(score,best);
  $('ticket').src=ticket.toDataURL();$('download').href=$('ticket').src;
  ticket.toBlob(blob=>{
    if(run!==id||!blob)return;
    if(ticketUrl)URL.revokeObjectURL(ticketUrl);
    ticketUrl=URL.createObjectURL(blob);
    ticketFile=new File([blob],'hot-chocolate-express.png',{type:'image/png'});
    $('download').href=ticketUrl;$('download').hidden=false;$('share').disabled=false;
  });
}
$('share').onclick=async()=>{
  const text='I served '+score+' cups on the Hot Chocolate Express! Can you beat my score? https://jacksandersuperstar.com/express';
  try{
    if(navigator.share){
      const files=[ticketFile];
      await navigator.share(navigator.canShare?.({files})?{text,files}:{text});
    }else{
      await navigator.clipboard.writeText(text);
      $('notice').textContent='Result and game link copied.';
    }
  }catch(error){
    if(error.name!=='AbortError')$('notice').textContent='Download your ticket to send it as a photo.';
  }
};
