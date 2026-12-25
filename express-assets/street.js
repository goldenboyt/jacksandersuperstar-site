import * as T from './three.module.min.js';
import {group,box,ball,tube,line,plane,texture,glow,bake,fir,shadow,star} from './models.js';

const pi=Math.PI;
let seed=17;
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
function skyline(){
  const tex=texture(2048,1536,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,0,h);
    ['#030d2d','#102c64','#5266ab','#e09eaf'].forEach((v,i)=>gradient.addColorStop([0,.48,.78,1][i],v));
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    for(let i=0;i<480;i++){
      c.fillStyle='rgba(255,255,245,'+(.23+.76*random())+')';
      c.beginPath();c.arc(random()*w,random()*h,random()*2.3+.45,0,pi*2);c.fill();
    }
    const x=1550,y=420;
    const halo=c.createRadialGradient(x,y,48,x,y,260);
    halo.addColorStop(0,'#fff4d66e');halo.addColorStop(1,'#fff7d300');
    c.fillStyle=halo;c.fillRect(0,0,w,h);
    c.fillStyle='#fff5cd';c.beginPath();c.arc(x,y,64,0,pi*2);c.fill();
    for(let row=0;row<2;row++){
      c.fillStyle=row?'#233668':'#49578a';c.beginPath();c.moveTo(0,h);
      for(let i=0;i<=48;i++)c.lineTo(i*w/48,1040+Math.cos(i*.54)*65-random()*115+row*85);
      c.lineTo(w,h);c.fill();
    }
    for(let i=0;i<96;i++){
      const x=random()*w,y=1110-160*random();
      c.fillStyle='#172956';c.fillRect(x,y,54,600);
      c.fillStyle='#ffd8a1';
      for(let j=0;j<30;j++)if(random()<.29)c.fillRect(x+6+j%4*11,y+12+Math.floor(j/4)*16,4,7);
    }
  });
  tex.colorSpace=T.SRGBColorSpace;return tex;
}
const snow='#d3e7ff';
function house(g,x,z,color,h,side){
  const b=group(g,x,0,z);b.rotation.y=-side*pi/2;
  const trim='#e4b6a2',wood='#522640',w=6.45;
  box(b,color,0,h/2,0,w,h,4.4);
  box(b,wood,0,h+.04,0,w+.5,.31,4.9);
  box(b,snow,0,h+.25,0,w+.55,.28,4.98);
  box(b,'#512b43',1.86,h+.8,0,.63,1.4,.69);
  box(b,snow,1.86,h+1.54,0,.78,.18,.8);
  for(const i of [-1,1])box(b,trim,i*3.05,h/2,2.225,.15,h,.14);
  for(let i=0;i<3;i++){
    const a=(i-1)*1.89;
    for(let y=1.52;y<h-.75;y+=2.63){
      const door=i===1&&y===1.52;
      box(b,wood,a,y,2.26,1.48,2.11,.14);
      box(b,random()>.22?'!#ffd794':'!#ffac58',a,y,2.341,1.23,1.83,.055);
      box(b,wood,a,y,2.38,.077,1.87,.06);
      box(b,wood,a,y+.22,2.38,1.28,.09,.06);
      box(b,snow,a,y-1.02,2.385,1.65,.135,.32);
      if(door)box(b,'#173955',a,.48,2.4,1.29,.85,.14);
    }
  }
  for(let i=0;i<15;i++){
    const x=(i-7)*.408;
    box(b,i%2?'#bf223c':'#ffddbd',x,2.96,2.64,.413,.16,.98).rotation.x=.34;
    box(b,i%2?'#bf223c':'#ffddbd',x,2.72,3.055,.412,.24,.15);
    ball(b,'!#ffea9c',x,h-.16-.28*Math.sin((i%7)/7*pi),2.37,.073);
  }
  box(b,snow,0,3.15,2.61,6.12,.11,.93).rotation.x=.34;
}
function lamp(g,x,z){
  tube(g,'#112239',x,1.95,z,.079,3.9,.78,10);
  tube(g,'#15243a',x,.36,z,.21,.72,.61);
  tube(g,'#162439',x,3.84,z,.32,.16);
  tube(g,'!#ffe1a1',x,4.2,z,.235,.6,1.22,6);
  tube(g,'#1b293e',x,4.63,z,.405,.32,.15,8);
  ball(g,snow,x,4.78,z,.19,.084,.19);
  glow(g,'#ffb153',x,4.17,z+.26,3,3,.76);
  glow(g,'#ffcf91',x,4.17,z+.28,1.58,1.7);
  tube(g,'#16624a',x,3.51,z,.24,.33,1.1,8);
  ball(g,'#f31f2a',x,3.44,z+.23,.14);
}
function block(scene,index){
  const g=group(scene),stone=['#963953','#455887','#277574','#753d65','#914143','#38517c'];
  for(const side of [-1,1]){
    box(g,snow,side*9,.045,0,8,.26,15.04);
    box(g,'#839ece',side*5,.032,0,.19,.19,15);
    for(let i=0;i<2;i++)house(g,side*11.4,(i-.5)*7.35,stone[(i+index*2+(side>0?3:0))%6],3.5+Math.floor(random()*3)*2.55,side);
    for(let i=0;i<3;i++){
      const z=-5.5+i*5;
      const tree=fir(g,side*(7.2+random()*.8),.1,z,3.35+random()*2.55);
      if(i!==1)for(let j=0;j<10;j++){
        const u=j/10,a=u*12;
        ball(tree,'!#ffe896',Math.sin(a)*(.29-u*.2),.17+u*.58,Math.cos(a)*(.29-u*.2),.012);
      }
    }
    lamp(g,side*5.49,side*3.4);
    for(let i=0;i<9;i++)ball(g,snow,side*(5.28+random()*.59),.14,i*1.72-7,.49+random()*.33,.16+random()*.22,.97);
    for(let i=0;i<3;i++)box(g,'#b6cde3',side*1.53,.009,i*5-5,.064,.014,1.9);
    glow(g,'#ffbd64',side*4.96,.024,side*3.4,4.5,7,.31).rotation.x=-pi/2;
  }
  if(index!==1){
    for(let i=0;i<29;i++){
      const x=(i-14)*.388,y=5.03+x*x*.044,z=-5.6;
      line(g,'#152139',[x,y,z],[x+.388,5.03+(x+.388)**2*.044,z],.016);
      ball(g,'!#fff1c5',x,y-.08,z,.069);
      if(i%2===0)glow(g,'#ffce83',x,y-.08,z,.58,.58,.65);
    }
    for(const s of [-1,1])tube(g,'#1e324d',s*5.51,3.28,-5.6,.056,6.56);
  }
  return bake(g);
}
export function street(scene){
  const sky=skyline();scene.background=sky;
  const road=texture(1024,1024,(c,w,h)=>{
    const a=c.createLinearGradient(0,0,w,0);
    ['#9caed0','#4b6187','#41577e','#4b6187','#9caed0'].forEach((col,i)=>a.addColorStop([0,.1,.5,.9,1][i],col));
    c.fillStyle=a;c.fillRect(0,0,w,h);
    for(let i=0;i<38000;i++){
      c.fillStyle=random()>.5?'#fff3':'#1e386445';
      c.fillRect(random()*w,random()*h,random()*3,random()*4);
    }
    for(let i=0;i<3;i++)for(const s of [-1,1]){
      c.fillStyle='#172e541b';c.fillRect(512+(i-1)*314+s*80-16,0,32,h);
    }
  });
  road.wrapT=T.RepeatWrapping;road.repeat.y=12;
  const floor=plane(scene,new T.MeshStandardMaterial({map:road,roughness:.56}),0,0,-43,10.3,120);floor.rotation.x=-pi/2;
  const originals=[0,1,2].map(n=>block(scene,n));
  const blocks=originals.concat(originals.map(o=>o.clone()),originals.map(o=>o.clone()));
  blocks.slice(3).forEach(o=>scene.add(o));
  const flakes=new Float32Array(1600*3);
  for(let i=0;i<flakes.length;i+=3){flakes[i]=random()*31-15.5;flakes[i+1]=random()*14;flakes[i+2]=random()*60-50}
  const snowGeo=new T.BufferGeometry();
  snowGeo.setAttribute('position',new T.BufferAttribute(flakes,3));
  const dots=new T.Points(snowGeo,new T.PointsMaterial({color:0xeefaff,transparent:true,opacity:.87,size:.055,depthWrite:false}));
  dots.frustumCulled=false;scene.add(dots);
  return (dist,dt,speed,aspect)=>{
    sky.repeat.x=Math.min(1,aspect*.74);sky.offset.x=(1-sky.repeat.x)/2;
    blocks.forEach((g,i)=>{
      g.position.z=((dist+i*15+113)%135)-113;
      g.visible=g.position.z>-76&&g.position.z<18;
    });
    road.offset.y=dist/10;
    for(let i=0;i<flakes.length;i+=3){
      flakes[i+1]-=dt*(.85+i%7*.18);flakes[i]+=dt*.21;
      flakes[i+2]+=(speed*.67+.26)*dt;
      if(flakes[i+1]<0||flakes[i]>16){flakes[i+1]=14;flakes[i]=random()*31-15.5}
      if(flakes[i+2]>10)flakes[i+2]-=60;
    }
    snowGeo.attributes.position.needsUpdate=true;
  };
}
export function customer(parent,side){
  const p=group(parent,side*5.6,.12,0);
  shadow(p,0,.06,0,1.9,1.4);
  const coat=side===1?'#eb243c':'#20746d',face=side===1?'#a35c36':'#f2af7d';
  for(const i of [-1,1]){
    tube(p,'#172337',i*.15,.34,0,.136,.53);
    ball(p,'#452a31',i*.15,.131,.066,.15,.116,.228);
    line(p,coat,[i*.25,.94,0],[i*.47,.85-i*side*.32,.1],.117);
    ball(p,'#ffce5b',i*.47,.85-i*side*.32,.12,.13);
  }
  tube(p,coat,0,.783,0,.365,.659,.74,12);
  ball(p,face,0,1.399,0,.345,.363,.341);
  tube(p,'#ffbd52',0,1.119,0,.336,.162);
  for(const i of [-1,1])ball(p,'#291b29',i*.119,1.39,.319,.034,.046,.033);
  ball(p,coat,0,1.645,0,.369,.246,.37);
  tube(p,'#fff3ce',0,1.547,0,.381,.113);
  ball(p,'#fff3ce',0,1.925,0,.121);
  p.rotation.y=-side*.69;return bake(p);
}
export function mug(g,gold=false){
  const p=group(g),color=gold?'#ffaa12':'#e71b33';
  tube(p,color,0,0,0,.402,.776,1.015,24);
  tube(p,'#fff0d6',0,.383,0,.423,.091);
  tube(p,'#632419',0,.437,0,.377,.024);
  for(let i=0;i<3;i++)tube(p,'#fff1da',-.145+i*.134,.496,(i%2)*.174-.077,.093,.112);
  for(let j=0;j<9;j++)ball(p,color,.4+Math.sin(j*pi/8)*.25,.21*Math.cos(j*pi/8),0,.066);
  star(p,0,0,.421,.213);glow(p,gold?'#ffcc00':'#ffd898',0,0,-.39,2.4,2.4,.71);
  return bake(p);
}
export function snowman(g){
  const p=group(g);
  shadow(p,0,.04,0,2.3,1.4);
  ball(p,snow,0,.5,0,.635,.54,.564);ball(p,snow,0,1.259,0,.43);
  tube(p,'#f22334',0,.956,0,.449,.149);
  for(const s of [-1,1])ball(p,'#141d36',s*.15,1.349,.385,.044);
  tube(p,'#ff7624',0,1.242,.52,.083,.32,0).rotation.x=pi/2;
  tube(p,'#1e223c',0,1.63,0,.54,.083);tube(p,'#1e223c',0,1.85,0,.32,.45);
  return bake(p);
}
