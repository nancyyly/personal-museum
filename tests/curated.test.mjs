import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {curatedCollection as seed, expandCurated} from "../src/features/museum/demo.ts";
import {remove} from "../src/features/museum/store.ts";

test("the seven exhibits have embedded GLBs and keep the original pair",()=>{
  assert.deepEqual(seed.placements.map(p=>[p.objectId,p.slot]),[
    ["letter-b",5],["money-plant",6],["dinosaur",1],["plush",2],["train",9],["cupcake",10],["crane",3],
  ]);
  for(const item of seed.items){
    const file=readFileSync("public"+item.model);
    assert.equal(file.toString("ascii",0,4),"glTF");
    assert.equal(file.readUInt32LE(8),file.length);
    const gltf=JSON.parse(file.toString("utf8",20,20+file.readUInt32LE(12)));
    assert.ok(gltf.meshes.length && gltf.images.every(i=>i.bufferView!==undefined));
  }
});

test("old displays expand once without overwriting edits or occupying the same slot",()=>{
  const old={title:"Saved",items:seed.items.slice(0,2),placements:[{objectId:"letter-b",slot:1}],bookOrder:["money-plant","letter-b"]};
  const updated=expandCurated(old);
  assert.equal(updated.items.length,7);
  assert.deepEqual(updated.placements[0],old.placements[0]);
  assert.equal(new Set(updated.placements.map(p=>p.slot)).size,6);
  assert.deepEqual(updated.bookOrder,old.bookOrder);
  const after=remove(updated,"train",true);
  assert.equal(expandCurated(after),after);
});
