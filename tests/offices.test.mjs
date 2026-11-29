import test from 'node:test';
import assert from 'node:assert/strict';
import { matches } from '../web/offices.mjs';

test('finds an office by service, number or name', () => {
  const office = { number: '1003', name: 'Fort Erie (Peace Bridge)', city: 'Fort Erie', province: 'ON', services: ['NEXUS'] };
  assert.equal(matches(office, 'peace bridge'), true);
  assert.equal(matches(office, '1003'), true);
  assert.equal(matches(office, 'nexus'), true);
  assert.equal(matches(office, 'airport'), false);
});
