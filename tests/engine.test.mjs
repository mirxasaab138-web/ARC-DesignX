import assert from 'node:assert/strict';
import {defaults,generate,validate} from '../dist/engine.mjs';
let p=defaults(),r=generate(p);
assert.equal(r.plans.length,4);
for(const a of r.plans){assert.equal(a.rooms.length,8);assert.deepEqual(validate(p,a.rooms),[])}
assert.equal(generate({...p,width:8,length:8}).plans.length,0);
assert.equal(generate({...p,rooms:[]}).plans.length,0);
let bad=structuredClone(r.plans[0].rooms);bad[0].x=-1;assert.ok(validate(p,bad).length);
bad=structuredClone(r.plans[0].rooms);bad[0].w=NaN;assert.ok(validate(p,bad).length);
let small=generate({...p,rooms:[{...p.rooms[0],qty:1}]});assert.ok(small.plans.length);
for(const plan of small.plans)assert.deepEqual(validate({...p,rooms:[{...p.rooms[0],qty:1}]},plan.rooms),[]);
console.log('Passed: default generation, room count, all constraints, infeasible plot, empty brief, invalid edits and single-room generation.');
const {metrics,sharedPartitions,resizePartition,swapRooms}=await import('../dist/engine.mjs');
let best=r.plans[0], m=metrics(p,best.rooms);
assert.ok(m.fit>=90,'Preferred area fit improved for default layout');
assert.ok(m.footprint< p.width*p.length*.65,'Compact footprint leaves open space');
assert.ok(Math.abs(m.open+m.footprint-p.width*p.length)<.001);
assert.equal(generate({...p,rooms:[{...p.rooms[0],qty:1.5}]}).plans.length,0);
let duplicate=structuredClone(best.rooms);duplicate.push({...duplicate[0]});assert.ok(validate(p,duplicate).some(x=>x.includes('Duplicate')));
let pair;
for(const room of best.rooms)for(const near of sharedPartitions(best.rooms,room.id)){let edit=resizePartition(p,best.rooms,room.id,near.id,room.h+.1);if(!edit.issues.length){pair={room,near,edit};break}}
assert.ok(pair,'At least one shared partition can move');
assert.deepEqual(validate(p,pair.edit.rooms),[]);
assert.ok(resizePartition(p,best.rooms,pair.room.id,pair.near.id,0.1).issues.length);
const beds=best.rooms.filter(x=>x.type==='Bedroom');assert.deepEqual(swapRooms(p,best.rooms,beds[0].id,beds[1].id).issues,[]);
assert.ok(swapRooms(p,best.rooms,beds[0].id,'corridor').issues.length);
assert.ok(generate({...p,rooms:[{...p.rooms[0],qty:2},{...p.rooms[0],qty:1}]}).reason.includes('unique'));
console.log('Passed: compact footprint, fit metrics, room count, adjacent partition resizing, safe rejection and room swap.');
