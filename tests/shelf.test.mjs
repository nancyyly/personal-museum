import {test} from "node:test";
import assert from "node:assert/strict";
import {freeSlot,nudge,slideOnShelf,nearestClearPosition,surfaceOf} from "../src/features/museum/shelfPlacement.ts";

const at=(x,z=0)=>({x,z});
const unit={x:1,y:1,z:1};
const object=x=>({position:at(x),extent:unit});

test("a long drag pushes once, never tunnels through a neighbor",()=>{
  for(const direction of [-1,1]){
    const other=object(0);
    const initial=[other.position];
    const first=nudge(at(-2*direction),at(4*direction),unit,[other],initial);
    assert.equal(first.contact,true);
    assert.equal(first.neighbor.x,direction*.22);
    assert.ok(Math.abs(first.position.x-first.neighbor.x)>=1.03499);
    const again=nudge(first.position,at(4*direction),unit,[object(first.neighbor.x)],initial);
    assert.deepEqual(again.neighbor,first.neighbor);
  }
});

test("a second piece and the side wall both stop the push",()=>{
  for(const list of [[object(0),object(1.08)],[object(3.54)]]){
    const result=nudge(at(-2),at(20),unit,list,list.map(o=>o.position));
    assert.ok(result.neighbor.x<=3.565001);
    if(list[1]) assert.ok(result.neighbor.x<=.045001);
    assert.ok(result.position.x<=result.neighbor.x-1.03499);
  }
});

test("all corners stay on the board even for full size models",()=>{
  for(const size of [.1,1,1.625]){
    const extent={x:size,y:size,z:size};
    for(const x of [-50,50]) for(const z of [-50,50]){
      const {position:p}=slideOnShelf(at(0,.05),at(x,z),extent,[]);
      assert.ok(Math.abs(p.x)+size/2<=4.1);
      assert.ok(p.z-size/2>=-.8075 && p.z+size/2<=.92);
    }
  }
});

test("crossing rows respects occupancy and rests on a board",()=>{
  assert.equal(freeSlot(0,[0,1,2,3]),12);
  assert.equal(freeSlot(1,[4,6,7]),5);
  assert.equal(freeSlot(2,[9,11]),8);
  assert.deepEqual([0,4,8].map(slot=>surfaceOf(slot).toFixed(2)),["0.98","-0.82","-2.62"]);
  const p=nearestClearPosition(at(0),unit,[object(0)]);
  assert.ok(Math.abs(p.x)>=1.03499);
});

import {capacity, rowOf, wheelIntent} from "../src/features/museum/shelfPlacement.ts";
import {initial,place,remove,poseFor} from "../src/features/museum/store.ts";

test("pinch controls size, sideways scroll turns, vertical scroll does nothing",()=>{
  assert.ok(wheelIntent(0,-10,true).factor>1);
  assert.ok(wheelIntent(0,10,true).factor<1);
  assert.equal(wheelIntent(0,20,false),null);
  assert.equal(wheelIntent(1,12,false),null);
  assert.ok(wheelIntent(-10,2,false).degrees<0);
  assert.ok(wheelIntent(10,-1,false).degrees>0);
});
test("a row accepts eight small objects and keeps its original identifiers",()=>{
  const taken=[], row=[];
  const extent={x:.65,y:.8,z:.9};
  for(let i=0;i<8;i++){
    const slot=freeSlot(1,taken);
    assert.equal(rowOf(slot),1);
    taken.push(slot);
    const position=nearestClearPosition(at(0),extent,row);
    assert.ok(position);
    for(const neighbor of row) assert.ok(Math.abs(position.x-neighbor.position.x)>=.68499);
    row.push({position,extent});
  }
  assert.equal(new Set(taken).size,8);
});
test("library can display over twelve items and preserve poses across removal",()=>{
  let museum=initial;
  for(let i=0;i<21;i++) museum=place(museum,String(i),{yaw:45,tilt:0,size:27});
  assert.equal(museum.placements.length,21);
  const next=place(remove(museum,"14"),"14");
  assert.equal(poseFor(next,"14").size,27);
});
test("a long flat object can grow past 130% while upright ones stop below the board above",()=>{
  assert.ok(capacity({x:1.25,y:.1,z:.2})>5);
  assert.ok(capacity({x:.1,y:1.25,z:.2})*1.25<1.64);
});

import {rotateDrag} from "../src/features/museum/shelfPlacement.ts";
test("horizontal mouse drags rotate, Shift or a vertical start preserves placement controls",()=>{
  assert.ok(rotateDrag("mouse",false,-18,2));
  assert.ok(rotateDrag("mouse",false,22,-5));
  assert.ok(!rotateDrag("mouse",true,18,0));
  assert.ok(!rotateDrag("mouse",false,2,18));
  assert.ok(!rotateDrag("touch",false,22,0));
});
