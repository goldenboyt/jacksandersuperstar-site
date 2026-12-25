import * as T from './three.module.min.js';
import {group,box,ball,fir,glow,bake} from './models.js';

const snow='#dfecff',trim='#ffead6',pine='#0e5843';
function gable(g,x,y,z,w,h,d){
  const roof=group(g,x,y,z);
  const front=new T.Shape();
  front.moveTo(-w/2,0);front.lineTo(0,h);front.lineTo(w/2,0);
  const face=new T.Mesh(new T.ShapeGeometry(front),new T.MeshStandardMaterial({color:'#587492'}));
  roof.add(face);
  for(const s of [-1,1]){
    const length=Math.hypot(w/2,h);
    const tilt=-s*Math.atan2(h,w/2);
    box(roof,trim,s*w/4,h/2,0,length+.31,.16,d).rotation.z=tilt;
    box(roof,snow,s*w/4,h/2+.126,0,length+.38,.15,d+.06).rotation.z=tilt;
    for(let i=0;i<10;i++){
      const t=(i+.5)/10;
      ball(roof,['!#ffe289','!#ff5960','!#83ffd6'][i%3],s*w*t*.5,h*(1-t)-.103,d/2+.025,.054);
    }
  }
}
function cottage(parent,x,z,color,flip){
  const g=group(parent,x,0,z);
  g.scale.x=flip;
  box(g,color,0,1.69,-1.9,5.75,3.38,3.8);
  box(g,'#672c38',1.64,4.14,-1,.58,2.16,.62);
  box(g,snow,1.64,5.26,-1,.74,.16,.76);
  gable(g,0,3.34,-1.89,6.25,1.87,4.45);
  for(const sx of [-1,1]){
    const wx=sx*1.78;
    box(g,trim,wx,1.79,.04,1.46,1.61,.14);
    box(g,'!#ffb768',wx,1.79,.126,1.29,1.45,.06);
    for(const s of [-1,1])box(g,trim,wx+s*.218,1.79,.18,.062,1.45,.055);
    box(g,trim,wx,1.79,.18,1.3,.077,.064);
    box(g,snow,wx,.98,.15,1.69,.17,.33);
    glow(g,'#ff8b2d',wx,1.84,.24,3.3,3.24,.36);
    box(g,trim,sx*.895,1.28,1.14,.143,2.5,.143);
    box(g,'#385173',sx*.895,.47,1.14,.291,.89,.29);
    for(let j=0;j<6;j++)ball(g,'!#ffe5a1',sx*.895,1.02+j*.25,1.23,.046);
  }
  box(g,trim,0,1.22,.08,1.4,2.44,.16);
  box(g,'#ad2433',0,1.206,.19,1.164,2.22,.09);
  box(g,'!#ffdc86',0,1.85,.24,.893,.427,.051);
  for(let i=0;i<20;i++)ball(g,i%5?pine:'#fb2633',.287*Math.sin(i*.314),1.335+.287*Math.cos(i*.314),.28,.104);
  ball(g,'#ffc047',.436,1,.27,.07);
  gable(g,0,2.48,.71,2.56,.87,1.65);
  box(g,'#a2bada',0,.119,1.08,2.23,.244,1.2);
  box(g,'#90a7c9',0,.014,3.3,1.91,.032,4.2);
  box(g,color,4.58,1.4,-1.08,3.72,2.8,3.7);
  gable(g,4.58,2.78,-1.13,4.03,1.14,4.36);
  box(g,trim,4.58,1.2,.81,3.2,2.4,.14);
  for(let i=0;i<5;i++)box(g,'#b0bacc',4.58,.35+.378*i,.89,3.15,.03,.02);
  for(let i=0;i<4;i++)box(g,'!#ffcd7b',3.55+.68*i,2.07,.896,.59,.37,.05);
  box(g,'#95afd2',4.58,.013,3.1,3.23,.035,4.68);
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const xx=s*(1.27+i*.28);
      ball(g,pine,xx,.366,.78,.383,.422,.356);
      ball(g,snow,xx,.621,.78,.344,.206,.327);
      ball(g,'!#ffe18e',xx,.456,1.14,.036);
    }
  }
}
export function neighborhood(parent){
  const g=group(parent);
  box(g,'#c3dbfd',0,-.101,-13.5,80,.2,29);
  box(g,'#a1bbdc',0,.014,0,68,.025,1.6);
  const houses=group(g);
  for(let i=-2;i<=2;i++){
    cottage(houses,i*11,-6.24-(i%2)**2*.6,['#8b3a4a','#396784','#25615e','#814259','#525f85'][i+2],1);
    const x=i*11;
    for(const [dx,z,h] of [[-2.47,-3.45,3.45],[6.97,-4,4.6],[-4.63,-3.125,3.68]]){
      fir(houses,x+dx,0,z,h);
      for(let j=0;j<39;j++){
        const y=.14+j*.02,r=(1-y)*h*.36,a=j*.78;
        ball(houses,j%3?'!#fff199':'!#ff364b',x+dx+r*Math.cos(a),h*y,z+r*Math.sin(a),.044);
      }
    }
    box(houses,'#433345',x+1.8,.46,-1.68,.1,.92,.1);
    box(houses,'#b42134',x+1.8,.94,-1.68,.4,.31,.55);
    box(houses,snow,x+1.8,1.13,-1.68,.48,.112,.58);
    for(let j=0;j<9;j++){
      const xx=x-2.2-j*.32;
      box(houses,trim,xx,.4,-1.94,.163,.8,.085);
      ball(houses,snow,xx,.805,-1.94,.096,.063,.085);
    }
    for(const y of [.237,.59])box(houses,trim,x-3.53,y,-1.97,2.94,.109,.084);
  }
  bake(houses);
  // Different homes face the window on each pass.
  return round=>{houses.position.x=[.8,-12.38,11.95][round]};
}
