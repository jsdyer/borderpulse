import test from 'node:test';
import assert from 'node:assert/strict';
import {detour} from '../web/replay.mjs';

test('the extra drive changes the comparison without changing the archived waits',()=>{
 const tryDrive=minutes=>detour(15,60,minutes,'Peace Arch','Pacific Highway');
 assert.equal(tryDrive(0).verdict,'45 min faster via Peace Arch');
 assert.equal(tryDrive(10).equation,'15 min wait + 10 min drive = 25 min vs 60 min at Pacific Highway.');
 assert.equal(tryDrive(45).verdict,'Same time either way');
 assert.equal(tryDrive(46).verdict,'1 min slower via Peace Arch');
 assert.equal(tryDrive(1440).verdict,'1395 min slower via Peace Arch');
});

test('invalid drive input replaces the old answer instead of assuming zero',()=>{
 for(const value of [NaN,Infinity,'',null,4.5,-1,1441]){
  const result=detour(0,0,value,'A','B');
  assert.equal(result.verdict,'Check the drive time');
  assert.match(result.equation,/whole minutes/);
 }
});
