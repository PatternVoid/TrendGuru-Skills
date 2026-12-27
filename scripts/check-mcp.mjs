import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// Keep only public input structure. No session data, strings from descriptions,
// defaults, examples, outputs or user information belong in the fixture.
const keys = ['type','enum','minimum','maximum','minLength','maxLength','minItems','maxItems','items','anyOf','oneOf','allOf','additionalProperties','pattern','format','const','minProperties','maxProperties'];
function shape(field) {
  if (Array.isArray(field)) return field.map(shape);
  if (field === null || typeof field !== 'object') return field;
  const out = Object.fromEntries(keys.filter(k => Object.hasOwn(field,k)).map(k => [k,shape(field[k])]));
  if (field.properties) out.properties = Object.fromEntries(Object.entries(field.properties).map(([k,v])=>[k,shape(v)]));
  if (field.required) out.required = [...field.required].sort();
  return out;
}
export function contract(input) {
  const data = input?.result ?? input;
  if (!data || data.nextCursor) throw Error('Provide one complete tools/list result');
  const tools = Array.isArray(data.tools) ? data.tools : Object.entries(data).map(([name,t])=>({ name, inputSchema:t?.inputSchema ?? t?.input }));
  if (!tools.length || new Set(tools.map(t => t.name)).size !== tools.length) throw Error('No tools or duplicate name');
  return Object.fromEntries(tools.map(({name,inputSchema:s})=>{
    if (!name || s?.type !== 'object') throw Error('Missing tool name or input schema');
    const fields = Object.fromEntries(Object.entries(s.properties ?? {}).map(([k,v])=>[k,shape(v)]));
    return [name,{required:[...(s.required ?? [])].sort(),fields}];
  }).sort(([a],[b])=>a.localeCompare(b)));
}
export const baseline = JSON.parse(readFileSync(new URL('../tests/contract.json', import.meta.url),'utf8'));
export function drift(current, expected=baseline) {
  return [...new Set([...Object.keys(current), ...Object.keys(expected)])]
    .filter(k=>!isDeepStrictEqual(current[k],expected[k])).sort();
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    if (!process.argv[2]) throw Error('Supply the path to a complete tools/list JSON response');
    const current = contract(JSON.parse(readFileSync(process.argv[2],'utf8')));
    const changes = drift(current);
    if (changes.length) throw Error('Review changed tools: '+changes.join(', '));
    console.log(Object.keys(current).length+' tool inputs match the snapshot');
  } catch(e) {
    console.error(e instanceof SyntaxError ? 'Malformed JSON' : e.message);
    process.exitCode=1;
  }
}
