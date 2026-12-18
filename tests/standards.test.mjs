import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hourly} from '../web/pattern-model.mjs';
import {period,key,percent,points,comparison,select,tableCSV} from '../web/standards-model.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../web/patterns/'+name+'.json',import.meta.url)));
const data=read('standards'), early=read('early');
test('Port keys and percentage units cover every published month exactly once',()=>{
  assert.equal(data.ports.length,26);
  assert.equal(new Set(data.ports.map(p=>key(p.name))).size,26);
  assert.equal(data.months.length,79);
  assert.equal(data.months[0],'2019-04');
  assert.equal(data.months.at(-1),'2025-10');
  for(const p of data.ports){
    assert.equal(p.values.length,79);
    assert.ok(p.values.every(v=>Number.isInteger(v)&&v>=0&&v<=10000));
  }
  assert.equal(period('2024-01').fiscal,'2023-24');
  assert.equal(period('2024-03').fiscal,'2023-24');
  assert.equal(period('2024-04').fiscal,'2024-25');
});
test('Changes are percentage points, prior-year gaps remain empty and exports include original labels',()=>{
  const {picked,index}=select(data,'<unsafe>','not a month');
  assert.equal(picked.name,'Douglas (Peace Arch)');
  assert.equal(data.months[index],'2025-08');
  assert.deepEqual(comparison(picked,index),{value:8683,prior:8575,change:108});
  assert.deepEqual(comparison(picked,5),{value:5903,prior:null,change:null});
  assert.equal(percent(10000),'100.00%');
  assert.equal(points(108),'+1.08');
  assert.equal(points(-108),'-1.08');
  assert.equal(points(null),'—');
  const source=read('wait-sources').files['standards.csv'].url;
  const result=tableCSV(data,[picked],[5,index],source);
  assert.ok(result.includes('"September","2019-20","59.03%","2019-09","",""'));
  assert.ok(result.includes('"August","2025-26","86.83%","2025-08","85.75%","1.08"'));
  assert.ok(result.includes(source));
  assert.equal(select(data,'stanstead','2019-04').picked.name.trim(),'Stanstead');
});
test('Earlier files preserve source ranges, absent hours, conflicts and all 29 port series',()=>{
  let n=0, sparse=0;
  assert.equal(Object.keys(early.ports).length,29);
  for(const [code,meta] of Object.entries(early.ports)){
    const [a,b]=read('early-'+code);
    assert.equal(a.length,24*(1+(Date.parse(meta.last)-Date.parse(meta.first))/86400000));
    assert.equal(a.length,b.length);
    assert.ok(a.every((v,i)=>(v===null)===(b[i]===null)));
    assert.equal(a.filter(v=>v!==null).length,meta.hours);
    assert.deepEqual([a,b].map(d=>d.filter(v=>v===-5).length),meta.conflicts);
    n+=meta.hours;
    if(Object.keys(meta.sources).length===1)sparse++;
  }
  assert.equal(n,823484);
  assert.equal(sparse,3);
  const waits=hourly(read('early-peace-arch')[0],early.ports['peace-arch'].first,
    {year:'all',period:'summer',day:'weekend',metric:'p90'})[14];
  assert.deepEqual([waits.n,waits.high,waits.over],[117,45,70]);
});
