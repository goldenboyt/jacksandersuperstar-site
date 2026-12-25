import {route,retry,rounds,goal,stopTime,flavors,perFlavor} from './route.js';
import {serviceWindow} from './service.js';
import {createTicket} from './ticket.js';
import * as T from './three.module.min.js';
import {group,glow,shadow,makeCar} from './models.js';
import {street,mug,snowman} from './street.js';
const $=id=>document.getElementById(id),game=$('game'),song=$('song');
$('target').textContent=$('intro-goal').textContent=goal;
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
const mugs=flavors.map((_,i)=>mug(scene,i)),bad=snowman(scene);
const service=serviceWindow(scene,mugs);
const counters=flavors.map(({name,color,accent})=>{
  const chip=document.createElement('div');
  chip.style.setProperty('--color',color);
  chip.style.setProperty('--accent',accent);
  chip.innerHTML='<i class="cup"></i><span>'+name+'</span><b>0/'+perFlavor+'</b>';
  $('flavors').append(chip);
  return chip;
});
const pool=group(scene);
shadow(pool,0,.03,0,1.88,1.2);
glow(pool,'#ffbf56',0,.04,0,1.85,2,.7).rotation.x=-Math.PI/2;
const prototypes=[...mugs,bad,pool];
prototypes.forEach(m=>m.removeFromParent());
let aspect;
function resize(){
  const w=game.clientWidth,h=game.clientHeight;
  aspect=w/h;camera.aspect=aspect;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(2050000/(w*h))));
  renderer.setSize(w,h,false);camera.updateProjectionMatrix();
  if(prev){
    if(serving)service.update(0,camera,aspect,delivered,remaining<=0,blend/.49);
    renderer.render(scene,camera);
  }
}

let now=0,prev=0,dist=0,score=0,streak=0,best=0,slow=0,lane=0,transition=0,items=[],messageTime=0;
let round=0,stock=0,remaining=0,serving=false,lastServe=0,blockLength=0,points=0;
let inventory=[],counts=[],blend=0;
const overlay=$('blend'),still=overlay.getContext('2d');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function dissolve(){
  if(motion.matches)return;
  // Capture the outgoing view before changing cameras, including on WebGL
  // implementations that discard the drawing buffer after each frame.
  renderer.render(scene,camera);
  overlay.width=canvas.width;overlay.height=canvas.height;
  still.drawImage(canvas,0,0);overlay.style.opacity=1;blend=.49;
}
function updateBlend(dt){
  if(blend<=0)return;
  blend=Math.max(0,blend-dt);
  const t=blend/.49;
  overlay.style.opacity=t*t*(3-2*t);
  if(!blend)overlay.width=overlay.height=1;
}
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
  blend=score=points=streak=best=round=0;
  overlay.style.opacity=0;
  counts=flavors.map(()=>0);
  counters.forEach(chip=>{
    chip.lastElementChild.textContent='0/'+perFlavor;
    chip.classList.remove('full');
  });
  $('served').textContent='0';$('points').textContent='0 pts';
  $('notice').textContent='';
  stateTo('play');music();
  startDrive();
}
function startDrive(){
  for(const item of items)item.root.removeFromParent();
  items=[];inventory=[];stock=transition=dist=slow=lane=0;
  serving=false;contact=null;service.hide();
  game.classList.remove('serving');
  $('window').hidden=true;$('controls').hidden=false;
  $('round').textContent='Stop '+(round+1)+' / '+rounds;
  $('cups').textContent='0';
  $('hint').style.opacity=round?0:1;
  $('hint').textContent=matchMedia('(pointer:coarse)').matches?'Swipe or tap to steer':'Use ← → to steer';
  car.visible=true;car.position.set(0,0,0);car.rotation.set(0,round?-Math.PI:-.705,0);
  tell(round===rounds-1?'Last stop!':'Collect 8 of each!',2);
  for(const record of route(round)){
    const root=group(scene),cup=mugs[record.flavor].clone(),light=pool.clone();
    root.add(cup,light);light.position.x=cup.position.x=record.lane*laneWidth;
    cup.scale.setScalar(1.28);
    let hazard;
    if(record.hazard!==null){
      hazard=bad.clone();root.add(hazard);hazard.position.x=record.hazard*laneWidth;
    }
    root.visible=false;
    items.push({...record,root,cup,light,obstacle:hazard});
  }
  blockLength=items.at(-1).at+52;
}
function collect(item){
  stock++;inventory.push(item.flavor);
  item.light.visible=item.cup.visible=false;
  $('cups').textContent=stock;
  const chip=counters[item.flavor],count=++counts[item.flavor];
  chip.lastElementChild.textContent=count+'/'+perFlavor;
  chip.classList.toggle('full',count===perFlavor);
  chip.animate([{transform:'scale(1.13)',color:'#ffda80'},{transform:'scale(1)'}],{duration:310});
  tell(flavors[item.flavor].name+(count===perFlavor?' ✓':' +1'),.68);
}
function reschedule(item){
  // Reuse missed geometry so extended drives have a fixed memory cost.
  const record=retry(item,items.at(-1));
  items.splice(items.indexOf(item),1);
  Object.assign(item,record);
  item.root.visible=false;
  item.light.position.x=item.cup.position.x=item.lane*laneWidth;
  if(item.obstacle)item.obstacle.visible=false;
  items.push(item);
  blockLength=item.at+52;
}
function nextStop(){
  if(++round===rounds){complete();return}
  dissolve();startDrive();drive(0);
}
function openWindow(){
  dissolve();
  serving=true;remaining=stopTime;contact=null;streak=0;lastServe=-Infinity;
  game.classList.add('serving');
  $('timer').textContent=stopTime+'s';
  $('timer').classList.remove('urgent');
  car.visible=false;
  $('window').hidden=false;$('controls').hidden=true;
  $('flick').textContent=matchMedia('(pointer:coarse)').matches?'Flick up toward a neighbor':'Drag and release to throw • or use ← →';
  tell(round?'Serve them fast!':'Flick to serve!',2.5);
  service.show(round,inventory);
  scenery(blockLength,0,0,aspect,true);
  service.update(0,camera,aspect,delivered,false,blend/.49);
}
function delivered(value){
  if(!value){streak=0;tell('Try again!',.55);return}
  points+=value;score++;stock--;
  streak=now-lastServe<1.85?streak+1:1;lastServe=now;
  best=Math.max(streak,best);
  $('served').textContent=score;$('points').textContent=points+' pts';
  $('cups').textContent=stock;
  if(score===goal)tell(goal+' served!',1.2);
  else if(stock===0)tell('All served!',.9);
  else if(streak>=3)tell(streak+' in a row!',.72);
}
function progress(n){
  $('route').firstElementChild.style.transform='scaleX('+((round+n)/rounds)+')';
}
function drive(dt){
  updateBlend(dt);
  messageTime-=dt;
  if(messageTime<=0&&$('message').textContent)$('message').textContent='';
  if(serving){
    scenery(blockLength,dt,0,aspect,true);
    if(blend<=0)remaining-=dt;
    const seconds=Math.max(0,Math.ceil(remaining));
    if($('timer').textContent!==seconds+'s')$('timer').textContent=seconds+'s';
    $('timer').classList.toggle('urgent',seconds<=3);
    progress(.6+.4*clamp(1-remaining/stopTime,0,1));
    // Honor a handoff started just before the bell.
    const cleared=service.update(dt,camera,aspect,delivered,remaining<=0,blend/.49);
    if(cleared||remaining<-.67)nextStop();
    return;
  }
  transition=Math.min(1,transition+dt/(round ? .68 : 1.25));
  const ramp=transition*transition*(3-2*transition);
  const f=round?1:ramp;
  slow=Math.max(0,slow-dt);
  const braking=clamp((blockLength-dist)/31,0,1);
  const speed=(slow?11:20)*ramp*Math.sqrt(Math.max(.09,braking));
  dist=Math.min(blockLength,dist+speed*dt);
  const parking=dist>blockLength-41;
  if(parking){
    lane=1;
    if(messageTime<=0)tell('Pulling over!',3.7);
  }
  const dx=lane*laneWidth-car.position.x;
  car.position.x+=dx*(1-Math.exp(-dt*(parking?2.65:10)));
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
  const pull=motion.matches?0:1-braking*braking*(3-2*braking);
  camera.position.y-=pull*1.82;camera.position.z-=pull*2.9;
  camera.lookAt(-.14*(1-f)+follow+pull*2.3,1.97+(1.84+1.4*narrow)*f-pull*1.26,0);
  scenery(dist,dt,speed,aspect);
  const collected=stock/items.length;
  progress(.55*collected+.05*pull);
  if(dist>66)$('hint').style.opacity=0;
  for(const item of items){
    const z=dist-item.at;
    item.root.visible=z>-80&&z<23;
    if(!item.root.visible)continue;
    item.root.position.z=z;
    item.cup.position.y=1.24+.12*Math.sin(now*3+item.at);
    item.cup.rotation.y=.32*Math.sin(now*2);
    if(item.passed)continue;
    const near=x=>Math.abs(car.position.x-x*laneWidth)<1.64;
    if(z>=-2.2&&near(item.lane)){
      collect(item);item.passed=true;
    }else if(z>=.65){
      if(item.hazard!==null&&near(item.hazard)){slow=.88;tell('Snow bump!')}
      reschedule(item);
      break;
    }
  }
  if(dist>=blockLength)openWindow();
}
function steer(d){
  if(state()!=='play'||serving||dist>blockLength-41)return;
  lane=clamp(lane+d,-1,1);
  $('hint').style.opacity=0;
}
let contact=null;
function gesture(e){
  return [e.clientX-contact.x,contact.y-e.clientY,e.timeStamp-contact.time,game.clientHeight];
}
// A second finger cancels the current aim instead of releasing a throw.
game.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'&&!e.isPrimary){contact=null;service.preview()}
});
canvas.addEventListener('pointerdown',e=>{
  if(state()!=='play'||!e.isPrimary||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  contact={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,swiped:false};
});
canvas.addEventListener('pointermove',e=>{
  if(contact?.id!==e.pointerId)return;
  if(serving){
    if(remaining>0&&contact.y-e.clientY>10)service.preview(...gesture(e));
    else service.preview();
    return;
  }
  const dx=e.clientX-contact.x;
  if(Math.abs(dx)>Math.min(50,game.clientWidth*.09)){
    steer(Math.sign(dx));contact.x=e.clientX;contact.swiped=true;
  }
});
canvas.addEventListener('pointerup',e=>{
  if(contact?.id!==e.pointerId)return;
  if(serving){
    service.preview();
    if(remaining>0){
      if(contact.y-e.clientY>16)service.toss(...gesture(e));
      else tell('Flick up to throw!',.8);
    }
  }else if(!contact.swiped)steer(e.clientX<game.clientWidth/2?-1:1);
  contact=null;
});
canvas.addEventListener('pointercancel',()=>{contact=null;service.preview()});
function directional(side){
  if(!serving)steer(side);
  else if(remaining>0)service.keyboard(side);
}
$('left').onclick=()=>steer(-1);$('right').onclick=()=>steer(1);
function pause(){
  if(state()!=='play')return;
  stateTo('paused');contact=null;service.preview();song.pause();$('resume').focus();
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
  if(['ArrowLeft','a','A'].includes(e.key))directional(-1);
  if(['ArrowRight','d','D'].includes(e.key))directional(1);
  if(e.code==='Space'){e.preventDefault();pause()}
});
function complete(){
  stateTo('finish');contact=null;serving=false;game.classList.remove('serving');
  const id=run;
  $('result').textContent=score>=goal?'Route complete!':'End of the line';
  $('ticket').alt=score+' cups served, '+points+' points, best streak of '+best+'. Goal '+goal+'.';
  $('share').disabled=true;$('download').hidden=false;$('download').removeAttribute('href');
  const ticket=createTicket(score,best,points);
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
  const text='I served '+score+' cups for '+points+' points on the Hot Chocolate Express! Can you beat my score? https://jacksandersuperstar.com/express';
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
