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
  const timedOnly=timeline({...breakdown,speech:null,speechTurns,seriesTiming});
  assert.throws(()=>verify(timedOnly,log,{...info,streams:info.streams.slice(0,1)}),/audio/);
  assert.throws(()=>verify(p,log,{...info,frames:info.frames.slice(1)}));
  info.frames[100].best_effort_timestamp_time+=1/30;
  assert.throws(()=>verify(p,log,info));
});

const speechTurns = [
  {speaker:'S1', text:'Where is it?', start:0.2, end:1.5},
  {speaker:'S2', text:'Here!', start:1.6, end:2.2}
];
const seriesTiming = {
  none:true, voiceover:true, dialogue:true, sourceLanguage:'English', speakers:2, timingSource:'audio'
};
test('keep turns across cuts and require distinct confirmed speakers for automatic dialogue',()=>{
  for (const timingSource of ['audio','scene']) {
    const result=timeline({...breakdown,speechTurns,seriesTiming:{...seriesTiming,timingSource}});
    assert.deepEqual(result.speechTurns,speechTurns);
    assert.equal(result.cuts[0].end,1.25);
    assert.equal(result.seriesTiming.timingSource,timingSource);
    assert.equal(result.confirmedDialogue,true);
  }
});
test('captions, repeated labels and incomplete timing never establish a dialogue',()=>{
  for (const fields of [
    {}, {seriesTiming}, {speechTurns}, {seriesTiming:{...seriesTiming,dialogue:false},speechTurns},
    {seriesTiming:{...seriesTiming,speakers:3},speechTurns},
    {seriesTiming:{...seriesTiming,timingSource:'captions'},speechTurns},
    {seriesTiming:{...seriesTiming,timingSource:'none'},speechTurns},
    {seriesTiming,speechTurns:speechTurns.map(row=>({...row,speaker:'S1'}))},
    {seriesTiming,speechTurns:[...speechTurns,{speaker:'unknown',text:'Hello',start:3,end:4}]},
  ]) assert.equal(timeline({...breakdown,...fields}).confirmedDialogue,false);
});
test('invalid turn data never silently change the source timing or speaker',()=>{
  for (const change of [{start:-1},{end:62},{start:1,end:1},{speaker:'fox'},{text:''}]) {
    assert.throws(()=>timeline({...breakdown,seriesTiming,speechTurns:[{...speechTurns[0],...change}]}));
  }
  assert.throws(()=>timeline({...breakdown,seriesTiming,speechTurns:[...speechTurns].reverse()}));
});

test('conflicting dialogue claims preserve the original turns for manual review',()=>{
  const lines = Array.from({length:5},(_,i)=>({speaker:'S'+(i+1),text:'Line '+i,start:i,end:i+1}));
  for (const fields of [
    {speechTurns:[speechTurns[0],{...speechTurns[1],start:1.49}]},
    {speechTurns:[speechTurns[0],{...speechTurns[1],speaker:'S3'}]},
    {speechTurns:[{...speechTurns[0],speaker:'S2'},{...speechTurns[1],speaker:'S1'}]},
    {speech:'Where is it? Here! Thanks.'},
    {speech:'Where is it?'},
    {speech:'Here! Where is it?'},
    {speech:null},
    {speechTurns:lines, speech:lines.map(line=>line.text).join(' '),seriesTiming:{...seriesTiming,speakers:5}},
  ]) {
    const input = {...breakdown,speechTurns,seriesTiming,...fields};
    const expected = structuredClone(input);
    const plan = timeline(input);
    assert.equal(plan.confirmedDialogue,false);
    assert.deepEqual(plan.speechTurns,expected.speechTurns);
    assert.equal(plan.speech,expected.speech);
    assert.deepEqual(input,expected);
  }
});

test('four speakers can return in any order, share shot boundaries and use transcript whitespace',()=>{
  const turns = ['S1','S2','S2','S3','S1','S4','S2'].map((speaker,i)=>({
    speaker, text:'Line '+i, start:i, end:i+1
  }));
  const result = timeline({...breakdown,speechTurns:turns,seriesTiming:{...seriesTiming,speakers:4},
    speech:turns.map(turn=>turn.text).join('  \n')});
  assert.equal(result.confirmedDialogue,true);
  assert.deepEqual(result.speechTurns,turns);
});
