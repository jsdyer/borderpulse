import test from 'node:test';import assert from 'node:assert/strict';
import {bounds} from '../web/model.mjs';
test('no-delay intervals produce bounded quantiles and missing stays missing',()=>{assert.deepEqual(bounds([{lower:0,upper:5},{lower:10,upper:10},{lower:null,upper:null}]),{lower:5,upper:7.5,n:2});assert.deepEqual(bounds([]),{lower:null,upper:null,n:0});});

import {reportAge} from '../web/model.mjs';
test('report age does not disguise stale or future source timestamps',()=>{
 assert.match(reportAge('2026-11-25T06:00:00Z',Date.parse('2026-11-25T09:00:00Z')),/STALE/);
 assert.match(reportAge('2026-11-25T10:00:00Z',Date.parse('2026-11-25T09:00:00Z')),/future/);
});

import {daysFor,dayStats,interval} from '../web/model.mjs';
test('only dated observations appear, using crossing-local dates and retaining unusable rows',()=>{
 const row={crossing:'bridge',series:'Collected reports',local_time:'2026-11-30 23:50',reported_at:'2026-12-01T05:50:00Z',lower:0,upper:5};
 const days=daysFor([row,{...row,series:'Current report'},{...row,series:'Monthly service standard'},
  {...row,local_time:'2026-11-30 18:00',lower:null,upper:null},{...row,crossing:'other'}],'bridge');
 assert.deepEqual([...days.keys()],['2026-11-30']);
 const stats=dayStats(days.get('2026-11-30'));
 assert.equal(stats.total,2);assert.equal(stats.usable,1);
 assert.equal(interval(stats.median),'0–5 min');assert.equal(interval(stats.high),'0–5 min');
 assert.equal(interval(dayStats([]).high),'Unavailable');
});
