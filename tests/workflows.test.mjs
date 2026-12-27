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
  assert.equal(JSON.parse(read('.mcp.json')).mcpServers[entry.name].url,'https://trend.guru/api/mcp');
});
test('every MCP tool has a workflow and example tool names are current', () => {
  const all=Object.values(skills).join('\n');
  for (const name of Object.keys(baseline)) assert.ok(all.includes('`'+name+'`'),name);
  for(const [,name] of all.matchAll(/`((?:create|list|get|publish|approve|update|delete|retry|make|wait|review|estimate|copy|open|analyze|validate)_[a-z_]+)`/g)) {
    assert.ok(Object.hasOwn(baseline,name),name);
  }
});
test('detect changes in required fields, bounds and tools, ignore descriptions',()=>{
  const sample={name:'alpha',inputSchema:{type:'object',properties:{limit:{type:'integer',maximum:5}}}};
  const expected=contract({result:{tools:[sample]}});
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
    'client-approval':[/immediately/,/one-time/,/authorization/],
    'post-management':[/all failed destinations/,/remote deletion/,/reconcile/],
    'post-everywhere':[/publishes immediately/,/rejected takes/,/timeout/i],
    'studio-review':[/all pending/,/502/,/explicit approval/],
    'remake-trend-video':[/clean neutral face/,/across cuts/,/original footage/],
    'credit-budget':[/null estimate/,/hard limit/,/upper bound/],
  })) for (const check of checks) assert.match(skills[skill],check);
});
