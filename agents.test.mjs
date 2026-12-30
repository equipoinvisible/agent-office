import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {clean, describe, follow, office, readClaude} from './agents.mjs';
import {serve} from './server.mjs';

test('signs never show emails, addresses, keys or home folders', () => {
  const text = clean('Ask ana@example.com at 10.0.0.4 with abcdefghij1234567890abcdefghij12 in C:\\Users\\ana\\work', 200);
  for (const secret of ['ana', '10.0.0.4', 'abcdefghij']) assert.ok(!text.includes(secret), text);
});
test('plans move forward', () => {
  let plan = follow([], {items:[{content:'One', status:'in_progress'}, {content:'Two', status:'pending'}]});
  plan = follow(plan, {advance:true});
  assert.deepEqual(plan.map(i => i.status), ['completed', 'in_progress']);
});
test('only the file name is shown, and the turn ends', () => {
  assert.equal(describe('Edit', 'C:\\secret\\place\\cart.ts'), 'Writing cart.ts');
  const data = {plan:[], doing:'', busy:false};
  readClaude({type:'assistant', message:{content:[{type:'tool_use', name:'Bash', input:{command:'secret'}}]}}, data);
  assert.deepEqual([data.doing, data.busy], ['Using the terminal', true]);
  readClaude({type:'assistant', message:{content:[], stop_reason:'end_turn'}}, data);
  assert.equal(data.busy, false);
});
test('an empty folder gives an empty office, and the server only answers this computer', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'office-'));
  const server = await serve({folder, port:0}), url = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.deepEqual((await office(folder)).people, []);
    assert.equal((await fetch(url + '/office.json')).status, 200);
    assert.equal((await fetch(url + '/office.json', {headers:{'sec-fetch-site':'cross-site'}})).status, 403);
    for (const path of ['/agents.mjs', '/..%2f..%2fpackage.json', '/src/..%2f..%2fserver.mjs']) assert.equal((await fetch(url + path)).status, 404, path);
  } finally { await new Promise(resolve => server.close(resolve)); await rm(folder, {recursive:true, force:true, maxRetries:5, retryDelay:100}); }
});

import {spanish, action} from './src/lang.js';
test('language override and activity labels', () => {
  assert.ok(spanish('', 'es-MX'));
  assert.ok(!spanish('?lang=en', 'es'));
  assert.ok(spanish('?lang=es', 'fr'));
  assert.equal(action('Reading file.js'), 'Leyendo file.js');
});
