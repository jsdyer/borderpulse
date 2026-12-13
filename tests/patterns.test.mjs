import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hourly, matches, canadianMonths, usMonths, annualTotal, chartMonths, peaks, csv} from '../web/pattern-model.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../web/patterns/'+name+'.json',import.meta.url)));
const meta=read('ports');
const config={year:'all',day:'weekend',period:'summer',metric:'p90'};

test('all port IDs have dated extracts, with 24 civil-hour slots per day',()=>{
  const counts=Object.fromEntries(['hours','ca','us'].map(k=>[k,Object.keys(meta[k]).length]));
  assert.deepEqual(counts,{hours:26,ca:210,us:90});
  let slots=0;
  for(const id of Object.keys(meta.hours)) {
    const lanes=read('hours-'+id);
    assert.deepEqual(lanes.map(a=>a.length),[43824,43824]);
    slots+=lanes[0].filter(v=>v!==null).length;
  }
  assert.equal(slots,1094655);
  for(const id of Object.keys(meta.ca))assert.ok(Object.keys(read('ca-'+id)).length);
  for(const id of Object.keys(meta.us))assert.ok(Object.keys(read('us-'+id)).length);
});
test('weekends and calendar winter use the crossing calendar, regardless of browser zone',()=>{
  assert.ok(matches(new Date('2019-12-28Z'),'2019','winter','weekend'));
  assert.ok(matches(new Date('2019-01-01Z'),'2019','1','tue'));
  assert.ok(!matches(new Date('2019-12-28Z'),'2018','winter','weekend'));
  assert.ok(!matches(new Date('2019-12-28Z'),'2019','winter','weekday'));
  const a=read('hours-blue-water-bridge')[0];
  const summer=hourly(a,meta.first,config)[14];
  const winter=hourly(a,meta.first,{...config,period:'winter'})[14];
  assert.deepEqual([summer.n,summer.low,summer.high],[122,30,30]);
  assert.deepEqual([winter.n,winter.low,winter.high],[122,0,5]);
});
test('unavailable reports, closed hours and conflicting readings never become zeros',()=>{
  const slots=[-1,-2,-3,-4,-5,null,0,15,16].flatMap(v=>Array(24).fill(v));
  const get=metric=>hourly(slots,meta.first,{year:'all',day:'all',period:'all',metric})[2];
  assert.equal(get('over').n,4);
  assert.equal(get('over').high,25);
  assert.deepEqual([get('median').low,get('median').high],[7.5,10]);
  assert.equal(get('p90').low,16);
  assert.equal(hourly(Array(24).fill(null),meta.first,config)[2].high,null);
});
test('daily land totals require every day, including leap days',()=>{
  const daily={'2024-02':Array(29).fill(10),'2024-03':Array(31).fill(0)};
  assert.equal(canadianMonths(daily,2024)[1].count,290);
  daily['2024-02'][14]=-1;
  const rows=canadianMonths(daily,2024);
  assert.equal(rows[1].count,null);
  assert.equal(rows[2].count,0);
  assert.equal(annualTotal(rows),null);
  assert.equal(chartMonths(rows,true)[2].high,null);
});
test('independent directions preserve port geography and different measures',()=>{
  const ca=canadianMonths(read('ca-8135'),2024);
  const us=usMonths(read('us-3004'),'Personal Vehicle Passengers',2024);
  assert.equal(annualTotal(ca),3955646);
  assert.equal(annualTotal(us),6444030);
  assert.deepEqual(peaks(chartMonths(ca,true)),[6]);
  assert.deepEqual(peaks(chartMonths(us,true)),[7]);
  assert.equal(ca[7].count,425636);
  assert.equal(us[7].count,715939);
  assert.equal(csv([['Label','Quoted'],['A','"']]),'"Label","Quoted"\r\n"A",""""\r\n');
});
