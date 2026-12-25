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
