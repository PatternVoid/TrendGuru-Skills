import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare } from '../skills/format-experiment/scripts/compare.mjs';

const input = {
  ageHours:48, toleranceHours:2,
  observations:[100, 150, 250, 0, 300, 400, 500].map((views,i) => ({
    postId:'post-'+i, accountId:'account', group:i<3?'control':'variant', views,
    publishedAt:'2026-10-10T09:00:00+02:00', observedAt:'2026-10-12T07:00:00Z',
  }))
};

test('compare actual median views at equal ages across time zones, including zero',()=>{
  const result=compare(input);
  assert.deepEqual(result.control, {n:3, medianViews:150});
  assert.deepEqual(result.variant, {n:4, medianViews:350});
  assert.equal(result.difference,200);
  assert.equal(result.liftPercent,100*200/150);
});

test('skip missing readings and time mismatches, avoid dividing by absent or zero baselines',()=>{
  const run=structuredClone(input);
  run.observations[0].observedAt=null;
  run.observations[1].observedAt='2026-10-12T10:00:00Z';
  run.observations[2].views=null;
  const result=compare(run);
  assert.deepEqual(result.excluded,{missingTime:1,outsideWindow:1,missingViews:1});
  assert.equal(result.control.medianViews,null);
  assert.equal(result.liftPercent,null);
  assert.equal(result.difference,null);
  run.observations[2].views=0;
  assert.equal(compare(run).liftPercent,null);
  assert.equal(compare(run).difference,350);
});

test('reject mixed accounts, double counting, ambiguous clocks and invalid windows',()=>{
  for (const bad of [{accountId:'other'},{postId:'post-1'},{observedAt:'2026-10-12T07:00:00'},
    {observedAt:'2026-10-08T07:00:00Z'},{views:-1},{views:'23'},{group:'other'}]) {
    const run=structuredClone(input);
    Object.assign(run.observations[0],bad);
    assert.throws(()=>compare(run));
  }
  assert.throws(()=>compare({...input, toleranceHours:48}));
});

test('timeline selection is deterministic and does not favor a larger reading',()=>{
  const first={...input.observations[0], points:[
    {at:'2026-10-12T08:00:00Z',views:1200},
    {at:'2026-10-12T06:00:00Z',views:20},
    {at:'2026-10-12T04:00:00Z',views:12},
  ]};
  const run={...input,observations:[first,input.observations[3]]};
  assert.throws(()=>compare(run));
  delete first.views;
  delete first.observedAt;
  assert.equal(compare(run).control.medianViews,20);
  first.points.reverse();
  assert.equal(compare(run).control.medianViews,20);
  first.points.push({at:'2026-10-12T07:00:00Z',views:null});
  assert.equal(compare(run).excluded.missingViews,1);
  first.points=[];
  assert.equal(compare(run).excluded.missingTime,1);
});
