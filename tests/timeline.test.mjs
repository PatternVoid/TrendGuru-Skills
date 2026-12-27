import test from 'node:test';
import assert from 'node:assert/strict';
import {timeline, verify} from '../skills/remake-trend-video/scripts/timeline.mjs';

const breakdown = {
  status: 'ready', videoId: 'fictional', autoCopy: {fit:false}, format: {durationSec: 61},
  scenes: [
    {start:0, end:1.25, action:'A fox asks for the key.', onScreenText:'Where is it?'},
    {start:1.25, end:2.5, action:'Title card', onScreenText:'THE KEY'},
    {start:2.5, end:61, action:'The fox searches and finds it in her hand.', onScreenText:'Here!'}
  ],
  speech:'Where is it? Here!'
};

test('local plan retains title, speech and all boundaries outside Studio limits', () => {
  const p = timeline(breakdown);
  assert.deepEqual(p.cuts.map(c => [c.frame,c.endFrame,c.line]), [[0,38,'Where is it?'],[38,75,''],[75,1830,'Here!']]);
  assert.equal(p.cuts[1].onScreenText,'THE KEY');
  assert.equal(p.alignment,'text-match');
});
test('partial captions or missing speech require a review', () => {
  for (const speech of [null, 'Where is it? Not here!']) {
    const p = timeline({...breakdown, speech});
    assert.equal(p.alignment,'review');
    assert.ok(p.cuts.every(c => c.line === null));
  }
  assert.ok(timeline({...breakdown, speech:''}).cuts.every(c=>c.line===''));
});
test('invalid inputs do not silently change the edit', () => {
  for (const start of [1,2,NaN]) {
    const b = structuredClone(breakdown);
    b.scenes[1].start = start;
    assert.throws(()=>timeline(b));
  }
  assert.throws(()=>timeline({...breakdown,format:{durationSec:60}}));
  assert.throws(()=>timeline({...breakdown,status:'queued'}));
  assert.throws(()=>timeline(breakdown,0));
});
test('verification catches a wrong cut, a dropped frame, timestamp drift and audio loss', () => {
  const p=timeline(breakdown), log=[{index:0,frame:0},{index:1,frame:38},{index:2,frame:75}];
  const info = {streams:[{codec_type:'video',avg_frame_rate:'30/1',nb_read_frames:1830},{codec_type:'audio',duration:61}],
    frames:Array.from({length:1830},(_,i)=>({media_type:'video',best_effort_timestamp_time:i/30}))};
  assert.equal(verify(p,log,info).shots,3);
  assert.throws(()=>verify(p,[log[0],{index:1,frame:37},log[2]],info));
  assert.throws(()=>verify(p,log,{...info,streams:info.streams.slice(0,1)}));
  assert.throws(()=>verify(p,log,{...info,frames:info.frames.slice(1)}));
  info.frames[100].best_effort_timestamp_time+=1/30;
  assert.throws(()=>verify(p,log,info));
});
