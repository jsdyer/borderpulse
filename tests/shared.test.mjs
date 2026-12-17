import test from 'node:test';import assert from 'node:assert/strict';import {filterRows,csv,quantile,comparison} from '../web/shared.mjs';
test('filters preserve missing values and allow exact multi-value facets',()=>{const r=[{id:'a',tags:['BC','NS'],amount:0},{id:'b',tags:['BC'],amount:null}];assert.equal(filterRows(r,{facets:{tags:'NS'}}).length,1);assert.deepEqual(filterRows(r,{min:'0'}).map(r=>r.id),['a']);});
test('CSV escapes fields and neutralizes spreadsheet expressions',()=>{const out=csv([{name:'=SUM(1,2)',amount:-3}],[{key:'name',label:'Name'},{key:'amount',label:'Amount'}]);assert.match(out,/"'=SUM/);assert.match(out,/"-3"/);});
test('quantiles never treat missing readings as zero',()=>{assert.equal(quantile([null,10,20],.5),15);assert.equal(quantile([], .9),null);});
test('comparison keys separate changes from additions/removals',()=>{assert.deepEqual(comparison([{id:'a',n:1},{id:'b'}],[{id:'a',n:2},{id:'c'}]),{added:['c'],removed:['b'],changed:['a']});});

import {asOf} from '../web/shared.mjs';
test('a later addition or correction never leaks into a historical lookup',()=>{
  const reports=[
    {id:'a',first_seen:'01',wait:'7 min',earlier_versions:[
      {until:'03',report:{id:'a',wait:'2 min'}},
      {until:'05',report:{id:'a',wait:'4 min'}}]},
    {id:'b',first_seen:'04',wait:'8 min'}
  ];
  assert.deepEqual(asOf(reports,'00'),[]);
  assert.deepEqual(asOf(reports,'01'),[{series:'Collected reports',id:'a',first_seen:'01',wait:'2 min'}]);
  assert.equal(asOf(reports,'03')[0].wait,'4 min');
  assert.deepEqual(asOf(reports,'05').map(r=>r.wait),['7 min','8 min']);
  assert.equal('earlier_versions' in asOf(reports,'05')[0],false);
});
