import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { baseline, contract, drift } from '../scripts/check-mcp.mjs';
const read = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
const skills = Object.fromEntries(readdirSync(new URL('../skills/',import.meta.url),{withFileTypes:true})
  .filter(d=>d.isDirectory()).map(d=>[d.name,read('skills/'+d.name+'/SKILL.md')]));

test('all discovered skills have portable names, descriptions and documented routes', () => {
  const docs = read('README.md');
  for (const [name,s] of Object.entries(skills)) {
    assert.match(name,/^[a-z0-9]+(-[a-z0-9]+)*$/);
    const ui=read('skills/'+name+'/agents/openai.yaml');
    assert.ok(ui.includes('Use $'+name+' '),name);
    assert.match(ui,/short_description: "[^"]{25,64}"/);
    assert.equal(s.split('\n')[1], 'name: '+name);
    assert.match(s,/^---\nname: .+\ndescription: .{30,1024}\nlicense: MIT\n---/);
    assert.ok(docs.includes('](skills/'+name+'/)' ),name);
  }
  const plugin=JSON.parse(read('.claude-plugin/plugin.json'));
  const entry=JSON.parse(read('.claude-plugin/marketplace.json')).plugins[0];
  assert.equal(plugin.version,entry.version);
  assert.equal(plugin.name,entry.name);
  assert.equal(plugin.description,entry.description);
  assert.equal(plugin.description,JSON.parse(read('.claude-plugin/marketplace.json')).metadata.description);
  assert.equal(JSON.parse(read('.mcp.json')).mcpServers[entry.name].url,'https://trend.guru/api/mcp');
});
test('every MCP tool has a workflow and example tool names are current', () => {
  const all=Object.values(skills).join('\n');
  for (const name of Object.keys(baseline)) assert.ok(all.includes('`'+name+'`'),name);
  for(const [,name] of all.matchAll(/`((?:create|list|get|publish|approve|update|delete|retry|make|wait|review|estimate|copy|open|analyze|validate|preview|sync|describe|run|plan|refresh|add|remove|unpublish|prepare|disconnect|revoke|reject|generate|transcribe|render|pause|search|edit|draft|translate|set|launch|quote)_[a-z_]+)`/g)) {
    assert.ok(Object.hasOwn(baseline,name),name);
  }
});
test('detect changes in required fields, bounds and tools, ignore descriptions',()=>{
  const sample={name:'alpha',inputSchema:{type:'object',properties:{limit:{type:'integer',maximum:5}}}};
  const expected=contract({result:{tools:[sample]}});
  assert.deepEqual(contract({alpha:{inputSchema:sample.inputSchema}}),expected);
  assert.deepEqual(contract({alpha:{input:sample.inputSchema}}),expected);
  sample.inputSchema.properties.limit.description='different';
  assert.deepEqual(drift(contract({tools:[sample]}),expected),[]);
  sample.inputSchema.properties.limit.maximum=10;
  assert.deepEqual(drift(contract({tools:[sample]}),expected),['alpha']);
  sample.inputSchema.properties.limit.maximum=5;
  sample.inputSchema.required=['limit'];
  assert.deepEqual(drift(contract({tools:[sample]}),expected),['alpha']);
  assert.deepEqual(drift({},expected),['alpha']);
  assert.throws(()=>contract({tools:[sample],nextCursor:'more'}));
  assert.throws(()=>contract({tools:[sample,sample]}));
});
function validateEstimate(input) {
  const schema=baseline.create_generation;
  assert.equal(input.dryRun,true);
  assert.ok(input.generator && input.payFrom && input.reviewMode && input.values);
  for (const key of schema.required) assert.ok(Object.hasOwn(input,key));
  for (const [key,value] of Object.entries(input)) {
    const rule=schema.fields[key];
    assert.ok(rule,key);
    assert.equal(typeof value,rule.type);
    if (rule.enum) assert.ok(rule.enum.includes(value),key);
    if(rule.maxLength) assert.ok(value.length<=rule.maxLength);
  }
  const v=input.values;
  if (input.generator==='image-post') assert.ok(Number.isInteger(v.hashtags) && v.hashtags>=0 && v.hashtags<=8);
  if (input.generator==='carousel') assert.ok(Number.isInteger(v.slides) && v.slides>=3 && v.slides<=10);
  if (input.generator==='chat-video') assert.match(v.dialogue,/^> .+\n< .+/);
  if (input.generator==='motion-card') assert.ok(v.headline && v.beats);
}
test('every fenced JSON example is an offline estimate with known inputs',()=>{
  const examples=Object.values(skills).flatMap(s=>[...s.matchAll(/```json\n([\s\S]+?)\n```/g)].map(m=>JSON.parse(m[1])));
  assert.ok(examples.length>=5);
  for (const example of examples) validateEstimate(example);
  for (const bad of [{dryRun:false},{badFlag:true},{reviewMode:'publish'}])
    assert.throws(()=>validateEstimate({...examples[0],...bad}));
});
test('document important side effects in each high-risk route',()=>{
  for(const [skill,checks] of Object.entries({
    'media-production':[/quote_model/,/quote_render/,/paymentRequestKey/,/duplicate_request/,/explicit request/],
    'format-experiment':[/recipe:/,/query.source/,/query.sort/,/query.accountId/,/get_post_timeline/,/observedAt/,/equal-age/,/inconclusive/],
    'studio-autopilot':[/preview_autopilot/,/enabled: false/,/writes Studio records/,/batchKey/,/scheduled publication/,/Pinterest/],
    'trend-niches':[/list_trend_presets/,/add_trend_preset/,/remove_trend_preset/,/catalog/,/one niche/],
    'studio-sources':[/sourceIds/,/feedId/,/untrusted/,/dependencies/],
    'studio-series':[/voiceId/,/mouth/,/taskRevision/,/no_series_trend/],
    'pinterest-pin':[/each Pin/,/boardId/,/updatedAt/,/pinterestConfirmedAccountIds/,/all failed destinations/],
    'client-approval':[/immediately/,/one-time/,/authorization/],
    'post-management':[/all failed destinations/,/remote deletion/,/reconcile/],
    'post-everywhere':[/publishes immediately/,/rejected takes/,/timeout/i],
    'studio-review':[/all pending/,/502/,/explicit approval/,/taskRevisions/,/scheduledFor/],
    'remake-trend-video':[/clean neutral face/,/across cuts/,/original footage/],
    'credit-budget':[/null estimate/,/hard limit/,/upper bound/],
  })) for (const check of checks) assert.match(skills[skill],check);
});

test('nested schemas detect confirmations and task revision constraints',()=>{
  const data={tools:[{name:'review',inputSchema:{type:'object',properties:{
    data:{type:'object',required:['confirm'],properties:{confirm:{const:true}}},
    taskRevisions:{type:'object',additionalProperties:{type:'integer',minimum:1}}
  }}}]};
  const before=contract(data);
  data.tools[0].inputSchema.properties.taskRevisions.additionalProperties.minimum=0;
  assert.deepEqual(drift(contract(data),before),['review']);
  data.tools[0].inputSchema.properties.taskRevisions.additionalProperties.minimum=1;
  data.tools[0].inputSchema.properties.data.properties.confirm.const=false;
  assert.deepEqual(drift(contract(data),before),['review']);
});

test('only catalog subscriptions and local post deletion are exposed',()=>{
  const docs=Object.values(skills).join('\n')+read('README.md');
  for (const forbidden of ['create_trend_niche','update_trend_niche','delete_trend_niche','unpublish_post','delete_platform_copies','prepare_platform_deletion']) {
    assert.ok(!Object.hasOwn(baseline,forbidden),forbidden);
    assert.ok(!docs.includes(forbidden),forbidden);
  }
});

test('explain workspace and retry guards for management writes',()=>{
  for (const slug of ['studio-formats','format-experiment','studio-sources','studio-autopilot','trend-niches']) {
    for (const field of ['workspaceId','requestId','confirm: true'])
      assert.ok(skills[slug].includes('`'+field+'`'),slug+' '+field);
  }
});

test('management confirmations are required, scoped and retry-safe',()=>{
  const actions=Object.entries(baseline).filter(([,rule])=>rule.fields.workspaceId);
  assert.ok(actions.length>0);
  for (const [tool,rule] of actions) {
    for(const field of ['workspaceId','requestId','confirm']) assert.ok(rule.required.includes(field),tool+' '+field);
    assert.equal(rule.fields.confirm.const,true,tool);
    assert.equal(rule.fields.requestId.format,'uuid',tool);
  }
  assert.ok(baseline.approve_post.fields.data.required.includes('version'));
  for(const field of ['taskId','taskRevision','taskRevisions']) assert.ok(baseline.review_stage.fields[field],field);
  assert.ok(baseline.list_content.fields.query.properties.source.enum.includes('trendguru'));
  assert.ok(baseline.list_content.fields.query.properties.sort.enum.includes('recent'));
  assert.deepEqual(baseline.preview_autopilot.required,['data']);
});

test('approval and delivery use the version the user saw',()=>{
  for (const tool of ['review_stage','approve_generation','publish_generation']) {
    assert.ok(baseline[tool].required.includes('revision'),tool);
    for(const [slug,text] of Object.entries(skills)) {
      if(text.includes('`'+tool+'`')) assert.match(text,/`revision`/,slug);
    }
  }
});

test('MCP groups existing social accounts without managing their connection lifecycle',()=>{
  assert.ok(baseline.create_profile && baseline.get_account && baseline.update_account && baseline.refresh_account);
  assert.deepEqual(Object.keys(baseline).filter(name=>/^(?:create|connect|disconnect|delete)_account$|_logs$/.test(name)),[]);
  assert.match(skills['trendguru-setup'],/social account happens in the dashboard/);
});
test('hosted series, discovery and remake instructions use confirmed dialogue evidence',()=>{
  for (const slug of ['studio-series','copy-a-trend','studio-autopilot','remake-trend-video','trend-radar-brief']) {
    for (const field of ['speechTurns','seriesTiming.dialogue','seriesTiming.speakers','unknown'])
      assert.ok(skills[slug].includes('`'+field+'`'),slug+' '+field);
  }
  for (const field of ['sourceLanguage','none','voiceover','timingSource'])
    assert.ok(skills['studio-series'].includes('`seriesTiming.'+field+'`'),field);
});
