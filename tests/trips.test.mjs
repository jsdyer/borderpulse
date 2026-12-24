import test from 'node:test';
import assert from 'node:assert/strict';
import {iso,serial,list,change,streak,baselines,percentage,read} from '../web/trips/model.mjs';
test('align October across years and retain January index',()=>{
 assert.equal(iso(serial('1972-01')),'1972-01');
 assert.deepEqual(list('2024-01','2026-10',12),['2026-10','2025-10','2024-10']);
 assert.deepEqual(baselines({first:'1972-01',baselines:[2019,2024,2023]},'2026-10','2024'),['2025-10','2024-10','2023-10','2019-10']);
});
test('zero or missing baselines never imply 0 percent',()=>{
 assert.equal(change(10,0),null);assert.equal(change(10,null),null);assert.equal(change(null,10),null);
 assert.equal(percentage(change(2448384,3170986)),'-22.8%');
 assert.equal(percentage(change(2448384,2336872)),'+4.8%');
 assert.equal(read({first:'1972-01'},[0],'1972-01'),0);
});
test('growth streak ends on gap or reversal',()=>{
 const values=[...Array(12).fill(10),11,9,14,15];
 assert.deepEqual(streak(values,15),{length:2,sign:1});
 values[14]=null;assert.deepEqual(streak(values,15),{length:1,sign:1});
});
