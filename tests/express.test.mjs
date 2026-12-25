import {test} from 'node:test';
import assert from 'node:assert/strict';
import {route,retry,flavors,rounds,perFlavor,aim,reward,goal} from '../express-assets/route.js';

test('the three drives supply eight cups of each flavor with reachable lane changes',()=>{
  assert.equal(rounds,3);
  assert.equal(goal,20);
  const counts=flavors.map(()=>0);
  for(let round=0;round<rounds;round++){
    let lane=0;
    for(const cup of route(round)){
      assert.ok(Math.abs(cup.lane-lane)<=1);
      assert.notEqual(cup.lane,cup.hazard);
      lane=cup.lane;
      counts[cup.flavor]++;
    }
  }
  assert.equal(perFlavor,8);
  assert.deepEqual(counts,[8,8,8,8]);
});
test('misses return beyond the last pickup without changing flavor',()=>{
  const list=route(0);
  for(const item of list){
    const last=list.at(-1),again=retry(item,last);
    assert.equal(again.flavor,item.flavor);
    assert.ok(again.at>last.at);
    assert.ok(Math.abs(again.lane-last.lane)<=1);
  }
});
test('aim depends on both direction and power on a phone and desktop',()=>{
  for(const [h,v] of [[844,6.84],[800,3.94],[390,3.94]]){
    for(const side of [-1,1]){
      const dx=.69*side*h/v;
      assert.equal(aim(dx,.31*h,300,h,v).index,side<0?0:1);
      assert.equal(aim(dx,.04*h,500,h,v).index,-1);
    }
    assert.equal(aim(0,.3*h,200,h,v).index,-1);
    assert.equal(aim(.38*h,.2*h,300,h,v).index,-1);
    assert.equal(aim(.04*h,.09*h,100,h,v).index,1);
    assert.equal(aim(.04*h,.09*h,500,h,v).index,-1);
  }
});
test('waiting costs points but every catch still earns credit',()=>{
  assert.equal(reward(.5),100);
  assert.ok(reward(1)>reward(3)&&reward(3)>reward(5));
  assert.equal(reward(14),25);
});
