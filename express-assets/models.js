import * as T from './three.module.min.js';
import {GLTFLoader,mergeGeometries} from './loader.min.js';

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
      if(!mat.map||mat.isMeshStandardMaterial){
        v.fromBufferAttribute(a.normal,i).applyNormalMatrix(N);data.normals.push(v.x,v.y,v.z);
        data.colors.push(mat.color.r,mat.color.g,mat.color.b);
      }
      if(mat.map)data.uv.push(a.uv.getX(i),a.uv.getY(i));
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
export function fir(g,x,y,z,h){
  const tree=group(g,x,y,z);tree.scale.setScalar(h);
  tube(tree,'#553341',0,.15,0,.05,.3);
  for(let i=0;i<4;i++){
    const base=.12+i*.185,r=.304-i*.049,height=.335-i*.018;
    tube(tree,['#084e42','#136750','#1d775e','#248463'][i],0,base+height/2,0,r,height,0,10);
    tube(tree,'#dceaff',0,base+height*.63,0,r*.8,height*.79,0,10);
  }
  return tree;
}
// Centreline measured on the House Rules glass every 10 cm from z=-1.5.
const crown=[1.49,1.51,1.54,1.56,1.58,1.60,1.61,1.62,1.63,1.64,1.65,1.65,1.65,1.64,1.64,1.62,1.61,1.59,1.56,1.53,1.49,1.45,1.40];
function roofHeight(x,z){
  const t=T.MathUtils.clamp((z+1.5)*10,0,crown.length-1.001),i=Math.floor(t);
  return T.MathUtils.lerp(crown[i],crown[i+1],t-i)-.095*x*x;
}
function blanket(g){
  const nx=44,nz=46,cloth=new T.PlaneGeometry(2,2,nx,nz);
  const pos=cloth.attributes.position;
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),v=pos.getY(i),side=Math.abs(u);
    const fold=Math.pow(side,10),wave=Math.sin(13*v+2*u)+.48*Math.sin(26*v-3*u);
    const z=-.412+v*(.948-.046*side**6)+.017*Math.sin(8*u)*v**4;
    const x=u*(.838-.07*side**6+.036*v)+.008*wave*fold;
    const y=roofHeight(x,z)+.03+.005*Math.cos(19*u+8*v)
        -fold*(.183-.022*wave+.016*Math.sin(5*v));
    pos.setXYZ(i,x,y,z);
  }
  cloth.computeVertexNormals();
  const wool=texture(512,512,(ctx,w,h)=>{
    ctx.fillStyle='#c71f32';ctx.fillRect(0,0,w,h);
    for(let axis=0;axis<2;axis++){
      ctx.translate(w,0);ctx.rotate(pi/2);
      for(let n=0;n<512;n+=64){
        ctx.fillStyle='#4a071740';ctx.fillRect(n+21,0,21,h);
        ctx.fillStyle='#ffaf7829';ctx.fillRect(n+14,0,3,h);
      }
      ctx.fillStyle='#fcce95';ctx.fillRect(13,0,3,h);ctx.fillRect(496,0,3,h);
    }
  });
  mesh(g,cloth,new T.MeshStandardMaterial({map:wool,side:T.DoubleSide,roughness:1}),0,0,0);
}
// Local Y runs along the trunk, with the tip resting near the windshield.
function roofTree(g,side,dots){
  const tree=group(g,side*.33,1.925,-1.208);
  tree.scale.set(.718,.704,.745);
  tree.rotation.x=pi/2+.136;
  tree.updateMatrix();
  const pine=['#064536','#156749','#087051','#218159'];
  const baubles=['#f72730','#ffc93a','#147ddb','#f13e2f','#ffe991'];
  tube(tree,'#704326',0,1.27,0,.076,2.54,.16);
  const radius=y=>.498-.168*y;
  for(let i=0;i<8;i++){
    const y=.19+i*.285,r=radius(y),h=.69-i*.034;
    tube(tree,pine[i%3],0,y+h/2,0,r*.91,h,0,12);
    for(let j=0;j<12;j++){
      const a=j*pi/6+i*2.4+side*.12;
      const branch=group(tree,0,y+.23,0);
      branch.rotation.y=a;
      const sprig=tube(branch,pine[(j+i)%4],0,-.108,r*.72,r*.28,r*1.02,0,5);
      const twig=tube(branch,pine[(j+i+1)%4],r*.1,-.08,r*.86,r*.13,r*.72,0,5);
      twig.rotation.x=1.86;
      twig.rotation.z=-.6;
      sprig.rotation.x=2.13;
      if((j+i)%3===0)ball(branch,baubles[(j+i*3)%5],0,-.19,r*1.08,.044);
    }
  }
  for(let i=0;i<99;i++){
    const y=.2+i*.023,angle=i*.482+side,r=radius(y)*1.104+.014;
    const light=new T.Vector3(r*Math.sin(angle),y,r*Math.cos(angle));
    dots.push(light.applyMatrix4(tree.matrix).toArray());
  }
  for(const y of [.8,1.69]){
    const strap=new T.TorusGeometry(radius(y)*1.04,.014,5,24);
    mesh(tree,strap,'#601423',0,y,0).rotation.x=pi/2;
  }
}
function gift(g,x,z,w,h,c,ribbon,yaw,dots){
  const p=group(g,x,roofHeight(x,z)+.026,z);
  box(p,c,0,h*.5,0,w,h,w*.84);box(p,c,0,h*.93,0,w*1.045,h*.19,w*.89);
  box(p,ribbon,0,h*.51,0,w*.17,h*1.05,w*.91);box(p,ribbon,0,h*.51,0,w*1.06,h*1.05,w*.16);
  for(const side of [-1,1])ball(p,ribbon,side*w*.105,h*1.1,0,w*.14,w*.064,w*.074).rotation.z=side*.45;
  const slope=(roofHeight(x,z+.04)-roofHeight(x,z-.04))/.08;
  const normal=new T.Vector3(.19*x,1,-slope).normalize();
  p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal);
  p.rotateY(yaw);p.updateMatrix();
  for(let i=0;i<6;i++){
    const a=i*pi/3;
    const bulb=new T.Vector3(.57*w*Math.cos(a),h*(.45+.22*Math.sin(2*a)),.51*w*Math.sin(a));
    dots.push(bulb.applyMatrix4(p.matrix).toArray());
  }
}
// House Rules uses real-world metres and faces -Z. Batch the static
// geometry by finish so the 76 parts need only one draw per material.
async function loadModel(car){
  const {scene}=await new GLTFLoader().loadAsync('/express-assets/model-y.glb');
  scene.rotation.y=pi;
  scene.updateMatrixWorld(true);
  const sets=new Map();
  scene.traverse(obj=>{
    if(!obj.isMesh)return;
    const mat=obj.material;
    if(!sets.has(mat))sets.set(mat,[]);
    const geo=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone();
    if(!mat.map)geo.deleteAttribute('uv');
    sets.get(mat).push(geo.applyMatrix4(obj.matrixWorld));
  });
  for(const [mat,parts] of sets){
    const geo=parts.length===1?parts[0]:mergeGeometries(parts);
    mesh(car,geo,mat,0,0,0);
  }
}
export async function makeCar(parent){
  const car=group(parent),g=group(car);
  await loadModel(car);
  shadow(g,0,.018,0,4.3,7.4);shadow(g,0,.022,0,3.4,6.7);
  for(const side of [-1,1]){
    glow(g,'#b5eaff',side*.742,.64,2.201,.72,.49);
    glow(g,'#ff1033',side*.66,1.035,-2.202,.88,.44);
    glow(g,'#e5f6ff',side*.79,.032,3.95,2.95,6,.5).rotation.x=-pi/2;
    glow(g,'#f6253d',side*.71,.029,-2.65,1.5,2.4,.26).rotation.x=-pi/2;
  }
  glow(g,'#b8e4ff',0,.804,2.36,2.55,.32,.53);
  blanket(g);
  const dots=[];
  for(const side of [-1,1])roofTree(g,side,dots);
  const treeLights=dots.length;
  // Stagger the packages across the open patches beside the boughs.
  const ivory='#ffefbc',red='#df1934',gold='#ffba2d',green='#137e5c';
  for(const giftData of [
    [-.501,.079,.217,.179,green,ivory,-.16],
    [-.476,.349,.266,.224,red,gold,.18],
    [-.028,.254,.304,.259,gold,red,-.135],
    [.486,.304,.226,.197,green,ivory,-.2],
    [.528,.054,.224,.259,red,ivory,.11],
    [.544,-.194,.178,.134,gold,red,-.15],
    [-.533,-.218,.218,.197,red,ivory,.21],
    [.038,-1.164,.29,.221,red,ivory,.065],
    [-.507,-1.207,.205,.18,gold,red,-.17],
    [.501,-1.197,.222,.218,green,gold,.22]
  ])gift(g,...giftData,dots);
  bake(g);
  const sparkles=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xfffcea}),dots.length);
  const bulbs=['#fffce1','#fffaff','#77cdff','#fffce1','#ff6058','#fffaff','#6affbb'];
  dots.forEach((_,i)=>sparkles.setColorAt(i,new T.Color(i<treeLights?bulbs[i%bulbs.length]:'#fffce1')));
  car.add(sparkles);
  const matrix=new T.Matrix4(),vec=new T.Vector3();
  const flares=Array.from({length:42},(_,i)=>glow(car,bulbs[i%bulbs.length],...dots[i*6],.28));
  car.userData.shine=(t,yaw)=>{
    dots.forEach((pt,i)=>{
      const size=.023+.015*(.5+.5*Math.sin(i*11.5+t*(2+i%4)))**3;
      sparkles.setMatrixAt(i,matrix.makeScale(size,size,size).setPosition(...pt));
    });
    sparkles.instanceMatrix.needsUpdate=true;
    flares.forEach((m,i)=>{m.rotation.y=yaw;m.scale.setScalar(.22+.28*(.5+.5*Math.sin(t*3+i*5))**3);m.position.copy(vec.fromArray(dots[i*6]))});
  };
  return car;
}
