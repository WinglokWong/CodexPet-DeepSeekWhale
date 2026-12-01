import test from 'node:test';
import assert from 'node:assert/strict';
import api from './packaged-hooks.cjs';
import { EVENT_STATES } from './state.mjs';
const events=Object.keys(EVENT_STATES), command="'current app' 'hook.mjs'", source='/user/.codex/hooks.json';
const fixture=()=>({data:[{errors:[],hooks:events.map(event=>({eventName:event[0].toLowerCase()+event.slice(1),handlerType:'command',command,sourcePath:source,enabled:true,trustStatus:'trusted',matcher:null}))}]});
const check=r=>api.allHooksTrusted(r,command,events,source);
test('Windows trusts only the same absolute file across normal and verbatim path forms', () => {
  function matches(expected, actual) {
    const result = fixture();
    for (const hook of result.data[0].hooks) hook.sourcePath = actual;
    return api.allHooksTrusted(result, command, events, expected, 'win32');
  }
  const file = 'C:\\Users\\Pet\\.codex\\hooks.json';
  assert.equal(matches(file, '\\\\?\\c:\\Users\\Pet\\.codex\\hooks.json'), true);
  assert.equal(matches(file, 'C:/Users/Pet/.codex/hooks.json'), true);
  assert.equal(matches('\\\\server\\data\\.codex\\hooks.json', '\\\\?\\UNC\\server\\data\\.codex\\hooks.json'), true);
  for (const other of [file.replace('Pet', 'pet'), file.replace('C:', 'D:'), file.replace('Pet', 'Pet.'), file.replace('Pet', 'Pet\\..\\Pet'), 'hooks.json', '.codex\\hooks.json']) {
    assert.equal(matches(file, other), false);
  }
});
test('only all current enabled trusted hooks confirm trust',()=>{
 assert.equal(check(fixture()),true);
 for(const status of ['untrusted','modified','managed',undefined]){const r=fixture();r.data[0].hooks[0].trustStatus=status;assert.equal(check(r),false);}
 for(const field of [{enabled:false},{command:'old app path'},{sourcePath:'/different/config'},{matcher:'Bash'}]){const r=fixture();Object.assign(r.data[0].hooks[0],field);assert.equal(check(r),false);}
 const missing=fixture();missing.data[0].hooks.pop();assert.equal(check(missing),false);
 assert.equal(check(null),false);assert.equal(check({data:[]}),false);
 const broken=fixture();broken.data[0].errors=['unavailable'];assert.equal(check(broken),false);
});
