import * as T from './three.module.min.js';

const pi=Math.PI, geo=new Map(), mats=new Map();
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
function material(color){
  if(color.isMaterial)return color;
  if(!mats.has(color)){
    const bright=color.startsWith('!');
    mats.set(color,bright?new T.MeshBasicMaterial({color:color.slice(1)}):new T.MeshStandardMaterial({color,roughness:.56}));
  }
  return mats.get(color);
}
function mesh(parent,geometry,color,x,y,z){
  const m=new T.Mesh(geometry,material(color));m.position.set(x,y,z);parent.add(m);return m;
}
function shape(g,k,make,c,x,y,z,w,h,d){
  if(!geo.has(k))geo.set(k,make());
  const m=mesh(g,geo.get(k),c,x,y,z);m.scale.set(w,h,d);return m;
}
export const box=(g,c,x,y,z,w,h,d)=>shape(g,'box',()=>new T.BoxGeometry(),c,x,y,z,w,h,d);
export const ball=(g,c,x,y,z,r,h=r,d=r)=>shape(g,r<.15?'bead':'ball',()=>new T.SphereGeometry(1,r<.15?6:10,r<.15?4:6),c,x,y,z,r,h,d);
export const tube=(g,c,x,y,z,r,h,top=1,n=16)=>shape(g,'tube'+top+'-'+n,()=>new T.CylinderGeometry(top,1,1,n),c,x,y,z,r,h,r);
export function line(g,c,a,b,r=.02){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a));
  const m=tube(g,c,...a,r,v.length(),1,7);
  m.position.addScaledVector(v,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;
}
export function texture(w,h,draw){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t;
}
export function plane(g,mat,x,y,z,w,h){
  return shape(g,'plane',()=>new T.PlaneGeometry(),mat,x,y,z,w,h,1);
}
const halo=texture(64,64,ctx=>{
  const a=ctx.createRadialGradient(32,32,0,32,32,32);
  a.addColorStop(0,'#fff');a.addColorStop(.22,'#ffffff85');a.addColorStop(.56,'#ffffff25');a.addColorStop(1,'#ffffff00');
  ctx.fillStyle=a;ctx.fillRect(0,0,64,64);
});
const lights=new Map();
export function glow(g,color,x,y,z,w,h=w,opacity=.75){
  const key=color+opacity;
  if(!lights.has(key))lights.set(key,new T.MeshBasicMaterial({color,map:halo,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,opacity}));
  return plane(g,lights.get(key),x,y,z,w,h);
}
const shade=new T.MeshBasicMaterial({map:halo,color:0x020b25,transparent:true,depthWrite:false,opacity:.97});
export function shadow(g,x,y,z,w,d){const m=plane(g,shade,x,y,z,w,d);m.rotation.x=-pi/2;return m}

// Bake a section into solid, luminous and textured batches. Repeated blocks
// can share these buffers without one draw call per branch or window.
export function bake(g){
  g.updateWorldMatrix(true,true);
  const inv=g.matrixWorld.clone().invert(),sets=new Map();
  g.traverse(m=>{
    if(!m.isMesh)return;
    const mat=m.material,key=mat.map?mat:mat.isMeshBasicMaterial?'basic':'solid';
    if(!sets.has(key))sets.set(key,{positions:[],normals:[],colors:[],uv:[],indices:[]});
    const data=sets.get(key),base=data.positions.length/3,geometry=m.geometry;
    const M=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld),N=new T.Matrix3().getNormalMatrix(M);
    const a=geometry.attributes,v=new T.Vector3();
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(M);data.positions.push(v.x,v.y,v.z);
      if(!mat.map){
        v.fromBufferAttribute(a.normal,i).applyNormalMatrix(N);data.normals.push(v.x,v.y,v.z);
        data.colors.push(mat.color.r,mat.color.g,mat.color.b);
      }else data.uv.push(a.uv.getX(i),a.uv.getY(i));
    }
    const idx=geometry.index;
    for(let i=0;i<(idx?.count??a.position.count);i++)data.indices.push(base+(idx?idx.getX(i):i));
  });
  g.clear();
  for(const [key,d] of sets){
    const geo=new T.BufferGeometry();
    for(const [name,array] of [['position',d.positions],['normal',d.normals],['color',d.colors],['uv',d.uv]])if(array.length)geo.setAttribute(name,new T.Float32BufferAttribute(array,name==='uv'?2:3));
    geo.setIndex(d.indices);
    const mat=key==='solid'?new T.MeshStandardMaterial({vertexColors:true,roughness:.56,side:T.DoubleSide}):key==='basic'?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):key;
    mesh(g,geo,mat,0,0,0);
  }
  return g;
}
export function star(g,x,y,z,r){
  const s=new T.Shape();
  for(let i=0;i<10;i++){
    const a=pi/2+i*pi/5,d=i%2?r*.48:r;
    s[i?'lineTo':'moveTo'](Math.cos(a)*d,Math.sin(a)*d);
  }
  const m=mesh(g,new T.ExtrudeGeometry(s,{depth:r*.17,bevelThickness:r*.07,bevelSize:r*.055,bevelSegments:1}),'!#ffdb68',x,y,z);
  return m;
}
export function fir(g,x,y,z,h,festive=false){
  const tree=group(g,x,y,z);tree.scale.setScalar(h);
  tube(tree,'#553341',0,.15,0,.05,.3);
  for(let i=0;i<4;i++){
    const base=.12+i*.185,r=.304-i*.049,height=.335-i*.018;
    tube(tree,['#084e42','#136750','#1d775e','#248463'][i],0,base+height/2,0,r,height,0,10);
    if(!festive)tube(tree,'#dceaff',0,base+height*.63,0,r*.8,height*.79,0,10);
    if(festive)for(let j=0;j<8;j++){
      const a=j*pi/4+i*.65,rr=r*.88;
      ball(tree,['#ed1829','#ffac32','#ba1028','#ffdf73'][(j+i)%4],rr*Math.cos(a),base+.038,rr*Math.sin(a),.035);
    }
  }
  if(festive){star(tree,0,.973,0,.1);glow(tree,'#ffb22d',0,.97,.01,.45)}
  return tree;
}
function gift(g,x,y,z,w,h,c,ribbon){
  const p=group(g,x,y,z);
  box(p,c,0,h*.5,0,w,h,w*.84);box(p,c,0,h*.93,0,w*1.045,h*.19,w*.89);
  box(p,ribbon,0,h*.51,0,w*.17,h*1.05,w*.91);box(p,ribbon,0,h*.51,0,w*1.06,h*1.05,w*.16);
  for(const side of [-1,1])ball(p,ribbon,side*w*.105,h*1.1,0,w*.14,w*.064,w*.074).rotation.z=side*.45;
  p.rotation.y=x*.32;
}
// Cross sections along the car's longitudinal axis, from tail to nose.
function shell(g,rings,color,power){
  const positions=[],indices=[],n=48;
  const pow=x=>Math.sign(x)*Math.abs(x)**power;
  rings.forEach(([z,r,low,high,topWidth=1],i)=>{
    for(let j=0;j<n;j++){
      const a=j*pi*2/n,f=(pow(Math.sin(a))+1)/2;
      positions.push(r*pow(Math.cos(a))*(1+(topWidth-1)*f),low+f*(high-low),z);
      if(i){
        const b=i*n+j,k=i*n+(j+1)%n;
        indices.push(b-n,k-n,b,k-n,k,b);
      }
    }
  });
  for(let j=1;j<n-1;j++){
    const end=n*(rings.length-1);indices.push(0,j+1,j,end,end+j,end+j+1);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
  mesh(g,geo,color,0,0,0);
}
export function makeCar(parent){
  const car=group(parent),g=group(car),white='#fffefd',black='#0b1323',glass='#20344f',trim='#212837';
  shadow(g,0,.018,0,4.3,7.4);shadow(g,0,.022,0,3.4,6.7);
  shell(g,[[-2.29,.78,.39,1.02],[-2.22,.95,.26,1.1],[-1.99,1.04,.23,1.16],[-1.45,1.08,.21,1.18],[-.7,1.035,.21,1.135],[.64,1.03,.21,1.095],[1.39,1.076,.22,1.038],[1.97,1.015,.24,.97],[2.23,.92,.29,.91],[2.31,.72,.36,.839]],white,.41);
  shell(g,[[-2.21,.77,.19,.39],[-2,.99,.16,.4],[1.91,1,.16,.35],[2.27,.85,.21,.33]],trim,.4);
  const roof=[[-2.14,.89,1.01,1.13,.91],[-1.71,.945,1.04,1.34,.87],[-1.02,.953,1.07,1.597,.81],[-.46,.955,1.075,1.695,.8],[.11,.95,1.061,1.68,.8],[.53,.945,1.04,1.55,.84],[1.18,.94,1.002,1.042,.99]];
  shell(g,roof,glass,.56);
  for(const side of [-1,1]){
    const rail=roof.map(([z,r,lo,hi,f])=>[side*r*f,hi-.049,z]);
    line(g,'#151d30',[side*.925,1.106,-1.88],[side*.961,1.05,1.03],.025);
    for(const z of [-1.13,.01,.91]){
      line(g,'#8998ad',[side*1.027,.94,z],[side*1.046,.495,z-.032],.007);
    }
    for(let i=1;i<rail.length;i++)line(g,white,rail[i-1],rail[i],.047);
    line(g,black,[side*.957,1.11,0],[side*.782,1.64,-.07],.048);
    line(g,black,[side*.965,1.12,-1.28],[side*.81,1.47,-1.05],.03);
    for(const z of [-1.43,1.425]){
      const wheel=group(g,side*1.002,.415,z);wheel.rotation.z=-side*pi/2;
      for(const [r,y,h,c] of [[.454,-.045,.22,black],[.388,.016,.186,'#10141e'],[.312,.112,.025,'#677182'],[.282,.132,.022,black],[.115,.164,.031,trim]]){
        tube(wheel,c,0,y,0,r,h,1,32);
      }
      for(let j=0;j<10;j++){
        const a=j*pi/5;box(wheel,'#435063',Math.sin(a)*.19,.155,Math.cos(a)*.19,.062,.04,.215).rotation.y=a+.19;
      }
      tube(wheel,'#a9b6ce',0,.187,0,.044,.012);
    }
    for(const z of [-.91,.114])box(g,black,side*1.019,.958,z,.04,.031,.22);
    line(g,trim,[side*.954,1.077,.71],[side*1.145,1.188,.68],.04);
    ball(g,black,side*1.146,1.19,.69,.158,.085,.125);
    ball(g,white,side*1.15,1.22,.7,.157,.062,.13);
    box(g,black,side*.868,.656,2.243,.239,.134,.07).rotation.y=side*.34;
    box(g,'!#e7faff',side*.862,.684,2.284,.16,.046,.03).rotation.y=side*.34;
    glow(g,'#b5eaff',side*.862,.68,2.32,.72,.49);
    line(g,black,[side*.71,.849,2.311],[side*.964,.883,2.142],.053);
    line(g,'!#ffffff',[side*.71,.86,2.33],[side*.964,.894,2.163],.024);
    line(g,black,[side*.784,1.018,-2.304],[side*1.013,1.018,-2.035],.078);
    line(g,'!#ff2034',[side*.765,1.03,-2.331],[side*1.02,1.036,-2.066],.034);
    glow(g,'#ff1033',side*.78,1.02,-2.34,.88,.44);
    const pool=glow(g,'#e5f6ff',side*.79,.032,3.95,2.95,6,.5);pool.rotation.x=-pi/2;
    glow(g,'#f6253d',side*.71,.029,-2.65,1.5,2.4,.26).rotation.x=-pi/2;
  }
  box(g,black,0,.844,2.299,1.45,.084,.06);box(g,'!#efffff',0,.856,2.335,1.47,.038,.015);
  glow(g,'#b8e4ff',0,.85,2.347,2.55,.32,.53);
  box(g,black,0,.365,2.292,1.45,.144,.05);
  box(g,black,0,1.023,-2.293,1.603,.139,.067);
  box(g,'!#ff182c',0,1.069,-2.332,1.56,.029,.015);
  box(g,trim,0,1.154,-2.091,1.84,.053,.195);
  const badge=texture(512,96,(ctx,w,h)=>{
    ctx.fillStyle='#121a23';ctx.fillRect(0,0,w,h);ctx.fillStyle='white';ctx.textAlign='center';ctx.font='600 47px Arial';ctx.fillText('T   E   S   L   A',256,65);
  });
  plane(g,new T.MeshBasicMaterial({map:badge}),0,1.007,-2.336,.694,.102).rotation.y=pi;
  const plate=texture(384,144,(ctx,w,h)=>{
    ctx.fillStyle='#fff0c8';ctx.fillRect(0,0,w,h);ctx.fillStyle='#a21225';ctx.font='bold 77px Arial';ctx.textAlign='center';ctx.fillText('COCOA',192,102);
  });
  plane(g,new T.MeshBasicMaterial({map:plate}),0,.64,-2.305,.483,.181).rotation.y=pi;
  for(const z of [-.69,.3])box(g,black,0,1.724,z,1.94,.064,.08);
  box(g,'#483031',0,1.784,-.23,1.97,.09,1.64);
  const dots=[];
  for(const side of [-1,1]){
    const x=side*.48;
    fir(g,x,1.8,-.25,1.48,true);
    for(let i=0;i<42;i++){
      const t=i/42,a=t*7.2*pi,r=.414*(1-t)+.108;
      dots.push([x+r*Math.sin(a),2.02+t*1.04,-.25+r*Math.cos(a)]);
    }
  }
  const colors=['#e32032','#117252','#ffba2d','#aa1233','#e54128'];
  for(const sign of [-1,1])for(let i=0;i<5;i++)
    gift(g,(i-2)*.39,1.83,-.23+sign*.642,.352,[.31,.23,.44,.29,.39][i],colors[sign===1?i:4-i],i===2?'#e72331':'#ffeb9f');
  for(const s of [-1,1])gift(g,s*.86,1.82,-.22,.31,.29,'#e12037','#fff4d1');
  for(let j=0;j<52;j++){
    const a=j*pi/26;
    dots.push([.988*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.5,1.96+.063*Math.sin(6*a),-.23+.874*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.5]);
  }
  bake(g);
  const sparkles=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xfffcea}),dots.length);
  car.add(sparkles);
  const matrix=new T.Matrix4(),vec=new T.Vector3();
  const flares=Array.from({length:19},(_,i)=>glow(car,'#fff8c5',...dots[i*7],.28));
  car.userData.shine=(t,yaw)=>{
    dots.forEach((pt,i)=>{
      const size=.017+.012*(.5+.5*Math.sin(i*11.5+t*(2+i%4)))**3;
      sparkles.setMatrixAt(i,matrix.makeScale(size,size,size).setPosition(...pt));
    });
    sparkles.instanceMatrix.needsUpdate=true;
    flares.forEach((m,i)=>{m.rotation.y=yaw;m.scale.setScalar(.14+.26*(.5+.5*Math.sin(t*3+i*5))**3);m.position.copy(vec.fromArray(dots[i*7]))});
  };
  return car;
}
