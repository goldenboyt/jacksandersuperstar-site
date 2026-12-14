import {test} from 'node:test';
import assert from 'node:assert/strict';
import {transform, solve} from '../wordmark-physics.js';

const view={left:0,top:0,right:400,bottom:400};
function body(x,y,rects,angle=0){
  const parts=rects.map(([l,t,r,b])=>({points:[{u:l,v:t},{u:r,v:t},{u:r,v:b},{u:l,v:b}]}));
  const p={x,y,angle,parts,vx:0,vy:0,omega:0,im:1,ii:.001,impact:0};
  transform(p);
  return p;
}
function step(bodies){
  for(const p of bodies){
    p.vy+=.00155*4;
    p.x+=p.vx*4;p.y+=p.vy*4;p.angle+=p.omega*4;
    transform(p);
  }
  solve(bodies,view);
}
test('a small symbol can fall between two separated glyphs',()=>{
  const word=body(200,390,[[-70,-10,-20,10],[20,-10,70,10]]);
  const symbol=body(200,340,[[-5,-5,5,5]]);
  for(let n=0;n<200;n++)step([word,symbol]);
  assert.ok(Math.abs(symbol.bottom-view.bottom)<.3);
});
test('a corner hit rotates the piece and a level landing stays level',()=>{
  const box=[[-50,-10,50,10]];
  const tilted=body(200,375,box,.35),flat=body(200,390,box);
  tilted.vy=flat.vy=.6;
  step([tilted]);step([flat]);
  assert.ok(tilted.omega<-.001);
  assert.ok(Math.abs(flat.omega)<.0001);
  assert.ok(tilted.bottom<=view.bottom && flat.bottom<=view.bottom);
});
test('a stack lands without dangling above its support or crossing the floor',()=>{
  const pieces=[0,1,2].map(i=>body(180,350-i*26,[[-15,-10,15,10]]));
  for(let n=0;n<350;n++){
    step(pieces);
    assert.ok(pieces.every(p=>p.bottom<=view.bottom+.001));
  }
  assert.ok(Math.abs(pieces[0].bottom-view.bottom)<.25);
  for(let i=1;i<3;i++)assert.ok(Math.abs(pieces[i].bottom-pieces[i-1].top)<.5);
});
