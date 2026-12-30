// Who is working on a project and on what, read from the logs that Claude Code and Codex leave on this computer.
// It only takes the name, the task, the kind of action and the file name. Never the text of the conversations.
import {execFile} from 'node:child_process';
import {open, readdir, readFile, stat} from 'node:fs/promises';
import {homedir} from 'node:os';
import {basename, join, resolve} from 'node:path';
import {promisify} from 'node:util';

const DAY = 864e5, CHUNK = 96e6, LONG = 3e5, AWAKE = 6 * 6e4, run = promisify(execFile);
const norm = path => String(path || '').replaceAll('\\', '/').toLowerCase();

// The signs can end up in a stream or a clip: no emails, addresses, keys or home folders.
export function clean(text, limit = 90) {
  const safe = String(text ?? '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '···').replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '···')
    .replace(/(?:[a-z]:)?[\\/]+(?:users|home)[\\/]+\S+/gi, '···').replace(/\b(?=\w*\d)(?=\w*[a-z])[\w-]{28,}\b/gi, '···')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`#]/g, '').replace(/\s+/g, ' ').trim();
  return safe.length > limit ? safe.slice(0, limit - 1).trimEnd() + '…' : safe;
}

const DOING = [
  [/^(Edit|Write|NotebookEdit|apply_patch)$/, file => file ? 'Writing ' + file : 'Writing code'], [/^Read$/, file => file ? 'Reading ' + file : 'Reading code'],
  [/^(Grep|Glob|ToolSearch)$/, () => 'Searching the code'], [/^(Bash|PowerShell|exec|shell|exec_command|write_stdin)$/, () => 'Using the terminal'],
  [/^Web|web_/, () => 'Searching the web'], [/Browser|chrome/i, () => 'Looking at the browser'], [/^(Agent|Task|spawn_agent|followup_task|send_message)$/, () => 'Handing out tasks'], [/update_plan|TodoWrite/, () => 'Sorting the plan']
];
export const describe = (tool, file) => DOING.find(([test]) => test.test(tool))?.[1](file ? clean(basename(String(file).replaceAll('\\', '/')), 34) : '') || 'Working';

// Plans arrive whole and then as single changes.
export function follow(plan, input = {}) {
  if (Array.isArray(input.items)) return input.items.map(i => ({text:clean(i.content, 60), status:i.status}));
  const next = plan.map(i => ({...i}));
  if (input.advance) {
    const now = next.findIndex(i => i.status === 'in_progress');
    if (now >= 0) next[now].status = 'completed';
    const after = next.find(i => i.status === 'pending');
    if (after) after.status = 'in_progress';
  }
  for (const n of input.done || []) if (next[n - 1]) next[n - 1].status = 'completed';
  if (next[input.start - 1]) next[input.start - 1].status = 'in_progress';
  return next;
}

const seen = new Map();
// Reads only what was added since last time. Skips huge lines: they are screenshots, not steps.
async function lines(path, visit) {
  const {size, mtimeMs} = await stat(path);
  let memo = seen.get(path);
  if (!memo || size < memo.at) seen.set(path, memo = {at:Math.max(0, size - CHUNK), data:{plan:[], doing:'', busy:false}});
  memo.time = mtimeMs;
  if (size > memo.at) {
    const file = await open(path);
    try {
      const {buffer, bytesRead} = await file.read(Buffer.alloc(size - memo.at), 0, size - memo.at, memo.at);
      let start = 0;
      for (let end; (end = buffer.indexOf(10, start)) >= 0 && end < bytesRead; start = end + 1) {
        if (end - start > LONG) continue;
        try { visit(JSON.parse(buffer.toString('utf8', start, end)), memo.data); } catch { /* Half-written line. */ }
      }
      memo.at += start;
    } finally { await file.close(); }
  }
  return memo;
}
const list = async (dir, options) => { try { return await readdir(dir, options); } catch { return []; } };

export function readClaude(row, data) {
  const message = row.message;
  if (row.type === 'assistant' && Array.isArray(message?.content)) {
    for (const block of message.content) if (block.type === 'tool_use') {
      data.doing = describe(block.name, block.input?.file_path);
      if (block.name.endsWith('update_plan')) data.plan = follow(data.plan, block.input);
      if (block.name === 'TodoWrite') data.plan = follow([], {items:block.input?.todos});
      if (block.name.endsWith('wrap_up')) data.plan = data.plan.map(i => ({...i, status:'completed'}));
      data.busy = true;
    }
    if (message.stop_reason === 'end_turn') data.busy = false;
  } else if (row.type === 'user' && !row.isMeta) data.busy = true;
}
async function claude(root, now) {
  const home = join(homedir(), '.claude', 'projects', root.replace(/[^a-zA-Z0-9]/g, '-')), found = [], people = [];
  for (const entry of await list(home, {withFileTypes:true})) {
    if (entry.name.endsWith('.jsonl')) found.push({path:join(home, entry.name)});
    else if (entry.isDirectory()) for (const name of await list(join(home, entry.name, 'subagents'))) if (name.endsWith('.jsonl')) found.push({path:join(home, entry.name, 'subagents', name), helper:true});
  }
  for (const {path, helper} of found) {
    if (now - (await stat(path)).mtimeMs > (helper ? DAY / 48 : 7 * DAY)) continue;
    const {data, time} = await lines(path, readClaude);
    people.push({id:basename(path, '.jsonl'), kind:'claude', name:helper ? 'Helper' : 'Claude Code', time, ...data});
  }
  return people;
}

export function readCodex(row, data) {
  const p = row.payload || {};
  if (row.type === 'event_msg') {
    if (p.type === 'task_started') data.busy = true;
    if (p.type === 'task_complete' || p.type === 'turn_aborted') data.busy = false;
  }
  if (p.type === 'function_call' || p.type === 'custom_tool_call') {
    data.doing = describe(p.name);
    if (p.name === 'update_plan') data.plan = JSON.parse(p.arguments).plan.map(i => ({text:clean(i.step, 60), status:i.status}));
  }
}
const cards = new Map();
async function card(path) {
  if (cards.has(path)) return cards.get(path);
  const file = await open(path);
  try {
    // The first line identifies the session and can be long.
    const {buffer, bytesRead} = await file.read(Buffer.alloc(1e6), 0, 1e6, 0), text = buffer.toString('utf8', 0, bytesRead);
    const p = JSON.parse(text.slice(0, text.indexOf('\n'))).payload, value = {id:p.id, cwd:p.cwd, name:p.agent_nickname};
    cards.set(path, value);
    return value;
  } catch { return null; } finally { await file.close(); }
}
async function codex(root, now) {
  const home = join(homedir(), '.codex', 'sessions'), people = [];
  for (const name of await list(home, {recursive:true})) {
    if (!name.endsWith('.jsonl')) continue;
    const path = join(home, name), info = await stat(path).catch(() => null);
    if (!info || now - info.mtimeMs > 14 * DAY) continue;
    const who = await card(path);
    if (!who || !(norm(who.cwd) + '/').startsWith(norm(root) + '/')) continue;
    const {data, time} = await lines(path, readCodex);
    people.push({id:who.id, kind:'codex', name:clean(who.name, 16) || 'Codex', time, ...data});
  }
  return people;
}

async function history(root) {
  try {
    const git = (...args) => run('git', args, {cwd:root, windowsHide:true}).then(r => r.stdout);
    const [log, total] = await Promise.all([git('log', '-7', '--format=%ct%x1f%s%x1f%b%x1e'), git('rev-list', '--count', 'HEAD')]);
    return {total:+total, commits:log.split('\x1e').filter(s => s.trim()).map(s => {
      const [time, title, body] = s.trim().split('\x1f');
      return {time:time * 1000, text:clean(title, 80), who:/Co-Authored-By: Claude/i.test(body) ? 'Claude Code' : /codex/i.test(body) ? 'Codex' : ''};
    })};
  } catch { return {total:0, commits:[]}; }
}
// The whiteboard shows the first open boxes of TODO.md.
const todo = async root => [...(await readFile(join(root, 'TODO.md'), 'utf8').catch(() => '')).matchAll(/^\s*[-*] \[ \] (.+)$/gm)].slice(0, 4).map(m => clean(m[1], 110));

export async function office(folder, now = Date.now()) {
  const root = resolve(folder), [a, b, log, next] = await Promise.all([claude(root, now).catch(() => []), codex(root, now).catch(() => []), history(root), todo(root)]);
  const people = [...a, ...b].map(({id, kind, name, time, plan, doing, busy}) => {
    const working = busy && now - time < AWAKE, step = plan.find(i => i.status === 'in_progress');
    return {id:id.slice(-12), kind, name, working, time, plan, doing:working ? doing || 'Thinking' : '', task:step?.text || plan.at(-1)?.text || ''};
  }).sort((x, y) => y.working - x.working || y.time - x.time);
  return {now, next, people:people.slice(0, 10), ...log};
}
