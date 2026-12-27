import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audit, captions } from '../skills/remake-trend-video/scripts/voice-audit.mjs';
const plan = { alignment:'text-match', speech:'A 🐈', seconds:5, cuts:[
  {index:0, start:0, end:1, line:'A'}, {index:1,start:1,end:2,line:''},
  {index:2, start:2, end:5, line:'🐈'}] };
const take = { characters:['A',' ','🐈'],character_start_times_seconds:[0,2.4,3],character_end_times_seconds:[2.4,3,4] };
test('isolated shot can be rushed even when the complete take fits', () => {
  const report=audit(plan, {alignment:take});
  assert.equal(report.overallTempo,0.8);
  assert.deepEqual(report.reviewShots,[0]);
  assert.equal(report.lines[0].isolatedTempo,2.4);
  assert.equal(report.lines[1].index,2);
});
test('rejects omissions, reassigned lines and unreliable timestamps', () => {
  for (const changes of [{characters:['X',' ','🐈']},{character_start_times_seconds:[0,1,3]},
      {character_end_times_seconds:[1,2]},{character_end_times_seconds:[1,2,NaN]}]) {
    assert.throws(()=>audit(plan,{...take,...changes}));
  }
  assert.throws(()=>audit({...plan,alignment:'review'},take));
  assert.throws(()=>audit({...plan,cuts:plan.cuts.slice(0,1)},take));
});

test('flags flashing captions and rejects overlapping or incomplete exports',()=>{
  const a={text:'A', start:0,end:0.33}, b={text:'🐈', start:0.33,end:5};
  assert.deepEqual(captions(plan,[a,b]).fast,[0]);
  assert.throws(()=>captions(plan,[a]));
  assert.throws(()=>captions(plan,[a,{...b,start:0.3}]));
  assert.throws(()=>captions(plan,[a,{...b,end:6}]));
});
