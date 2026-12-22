import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {difference,findCrossings,suggestion} from '../web/route-model.mjs';

const at=Date.parse('2026-12-20T16:00:00Z');
function reading(lower,upper=lower,age=15){
 return {lower,upper,reported_at:new Date(at-age*60000).toISOString()};
}
const diff=(a,b,d)=>difference(a,b,d,at,120);

test('detour subtracts only the extra travel time, keeping exact ties and ranges',()=>{
 assert.deepEqual(diff(reading(20),reading(15),5),{lower:0,upper:0});
 assert.deepEqual(diff(reading(0,5),reading(15),2),{lower:-17,upper:-12});
 assert.deepEqual(diff(reading(20),reading(0,5),3),{lower:12,upper:17});
 assert.deepEqual(diff(reading(0,5),reading(0,5),0),{lower:-5,upper:5});
});
test('do not compare old, unpaired, unusable or widely separated reports',()=>{
 for(const b of [undefined,reading(null),reading(NaN),reading(2,1),reading(5,5,-11),
   reading(20,20,31),{lower:0,upper:5,reported_at:'unknown'}])assert.ok(diff(reading(15),b,0).reason);
 assert.ok(diff(reading(20,20,121),reading(20,20,121),0).reason);
 assert.equal(diff(reading(10,10,30),reading(20),0).lower,-10);
 for(const n of [-3,1.5,NaN,1441])assert.ok(diff(reading(15),reading(10),n).reason);
});
test('search either town, crossing and province code with flexible punctuation and accents',()=>{
 const input=[{crossing_name:'Peace Arch (Douglas)',location:'Surrey, BC/Blaine, WA'},
  {crossing_name:'Extra Port',source_name:'New Québec',province:'NB'}];
 assert.deepEqual(findCrossings(input,'Blaine BC'),[input[0]]);
 assert.deepEqual(findCrossings(input,'douglas'),[input[0]]);
 assert.deepEqual(findCrossings(input,'Québec-NB'),[input[1]]);
 assert.deepEqual(findCrossings(input,'new queBEC'),[input[1]]);
 assert.deepEqual(findCrossings(input,'unknown'),[]);
});
test('suggest only available pairs and retain links to the matching CBSA office numbers',()=>{
 const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
 const {comparison_groups,offices}=read('../web/settings.json');
 const ports=new Set(read('../data/offices.json').offices.map(x=>x.number));
 for(const n of Object.values(offices))assert.ok(ports.has(n),'Unknown CBSA office '+n);
 assert.equal(suggestion('peace-arch',new Set(['pacific-highway']),comparison_groups),'pacific-highway');
 assert.equal(suggestion('peace-arch',new Set(['extra']),comparison_groups),'');
 assert.equal(suggestion('extra',new Set(['new']),[['new','extra']]),'new');
});
