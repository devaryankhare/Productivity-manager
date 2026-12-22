const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const { once } = require('node:events');

process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/lifeos_test_' + randomUUID();
process.env.JWT_SECRET = randomUUID();
process.env.GEMINI_API_KEY = '';
const { app } = require('../dist/index');
const connect = require('../dist/lib/mongodb').default;
const gemini = require('../dist/lib/gemini');

test('LifeOS API with isolated local MongoDB', async t => {
  await connect();
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    server.close();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  async function request(path, status, token, body, method) {
    const response = await fetch(base + path, {
      method: method || (body ? 'POST' : 'GET'),
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, status, path + ' returned ' + response.status);
    return response.json();
  }

  await request('/health', 200);
  await request('/api/roadmaps', 401);
  const account = { name: 'Tester', email: 'tester@example.com', password: randomUUID() };
  await request('/api/auth/register', 201, null, account);
  await request('/api/auth/register', 409, null, account);
  await request('/api/auth/login', 401, null, { ...account, password: 'incorrect' });
  const { token } = await request('/api/auth/login', 200, null, account);
  assert.equal((await request('/api/auth/me', 200, token)).email, account.email);
  const goal = { monthGoal: 'Learn React', timeframe: '1 month' };
  await request('/api/goals/generate', 400, token, {});
  const plan = await request('/api/goals/generate', 201, token, goal);
  assert.equal(plan.title, goal.monthGoal);
  assert.equal((await request('/api/roadmaps', 200, token)).length, 1);
  const path = '/api/roadmaps/' + plan._id;
  assert.equal((await request(path, 200, token)).milestones.length, 3);
  const other = await request('/api/auth/register', 201, null, { ...account, email: 'other@example.com' });
  await request(path, 404, other.token);
  const messages = [{ role: 'user', text: 'Help me plan' }];
  await request('/api/chat', 401, null, messages);
  await request('/api/chat', 400, token, []);
  await request('/api/chat', 503, token, messages);
  process.env.GEMINI_API_KEY = 'test-only';
  let command;
  t.mock.method(gemini, 'chat', async function* (history, snapshot) {
    if (command) { yield { name: 'proposeTasks', args: command }; return; }
    const context = JSON.parse(snapshot);
    if (context.totalRoadmaps === 0) {
      yield 'No goals';
      return;
    }
    assert.equal(context.roadmaps[0].title, goal.monthGoal);
    assert.deepEqual(history, messages);
    yield 'Start ';
    yield 'small';
  });
  const turn = await request('/api/chat', 200, token, messages);
  assert.equal(turn.reply, 'Start small');
  assert.equal((await request('/api/chat', 200, token))[0]._id, turn._id);
  assert.deepEqual(await request('/api/chat', 200, other.token), []);
  async function streamFor(auth) {
    const response = await fetch(base + '/api/chat', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + auth, Accept: 'text/event-stream', 'Content-Type': 'application/json' },
      body: JSON.stringify(messages),
    });
    assert.match(response.headers.get('content-type'), /text\/event-stream/);
    return response.text();
  }
  const frames = await streamFor(token);
  assert.equal(frames.match(/event: delta/g).length, 2);
  assert.match(frames, /event: done/);
  assert.equal((await request('/api/chat', 200, token))[1].reply, 'Start small');
  assert.match(await streamFor(other.token), /No goals/);
  const convert = '/api/goals/chat/' + turn._id;
  const start = { startDate: '2028-02-28' };
  await request(convert, 404, other.token, start);
  t.mock.method(gemini, 'generateRoadmap', async ({ reply }) => {
    assert.equal(reply, turn.reply);
    return {
      title: 'Practice', summary: 'Daily routine', timeframe: '3 days',
      milestones: [{ id: 'a', title: 'Practice', tasks: [
        { id: '1', title: 'First', day: 1 }, { id: '2', title: 'Last', day: 3 },
      ] }],
    };
  });
  const saved = await request(convert, 201, token, start);
  assert.equal((await request(convert, 200, token, start))._id, saved._id);
  assert.equal((await request('/api/roadmaps', 200, token)).length, 2);
  const tasks = saved.milestones[0].tasks;
  assert.equal(tasks[0].dueDate, start.startDate);
  assert.equal(tasks[1].dueDate, '2028-03-01');
  const goalPath = '/api/roadmaps/' + saved._id;
  const taskPath = goalPath + '/tasks/' + tasks[0]._id;
  await request(taskPath, 404, other.token, { completed: true }, 'PATCH');
  await request(taskPath, 400, token, { dueDate: '2027-02-29' }, 'PATCH');
  await request(taskPath, 200, token, { completed: true, dueDate: '2028-02-29' }, 'PATCH');
  const updated = (await request(goalPath, 200, token)).milestones[0].tasks[0];
  assert.ok(updated.completedAt && updated.completed);
  assert.equal(updated.dueDate, '2028-02-29');
  const finished = await request(goalPath + '/tasks/' + tasks[1]._id, 200, token, { completed: true }, 'PATCH');
  assert.equal(finished.milestones[0].status, 'completed');
  const reopened = await request(taskPath, 200, token, { completed: false }, 'PATCH');
  assert.equal(reopened.milestones[0].status, 'in_progress');
  assert.equal(reopened.milestones[0].tasks[0].completedAt, null);

  async function propose(change) {
    command = { roadmapId: saved._id, ...change };
    const preview = await request('/api/chat', 200, token, messages);
    assert.equal(preview.status, 'pending');
    return '/api/chat/' + preview._id + '/decision';
  }
  const confirm = { decision: 'confirm' };
  const add = await propose({ operation: 'add', additions: [{ title: 'New task', dueDate: '2028-03-02' }] });
  assert.equal((await request(goalPath, 200, token)).milestones[0].tasks.length, 2);
  await request(add, 409, other.token, confirm);
  const created = (await request(add, 200, token, confirm)).plan.milestones[0].tasks;
  assert.equal(created.length, 3);
  await request(add, 409, token, confirm);
  const edit = await propose({ operation: 'edit', taskIds: [created[2]._id], title: 'Updated', completed: true, dueDate: '2028-03-04' });
  const stale = await propose({ operation: 'delete', scope: 'all' });
  const changed = (await request(edit, 200, token, confirm)).plan.milestones[0].tasks[2];
  assert.equal(changed.title, 'Updated');
  assert.equal(changed.dueDate, '2028-03-04');
  assert.ok(changed.completedAt);
  await request(stale, 409, token, confirm);
  const cancel = await propose({ operation: 'delete', scope: 'all' });
  await request(cancel, 200, token, { decision: 'cancel' });
  await request(cancel, 409, token, confirm);
  const remove = await propose({ operation: 'delete', scope: 'completed' });
  const remaining = (await request(remove, 200, token, confirm)).plan.milestones[0].tasks;
  assert.deepEqual(remaining.map(t => t._id), [tasks[0]._id]);
  const inbox = await propose({ roadmapId: 'inbox', operation: 'add', additions: [{ title: 'Buy milk' }] });
  assert.equal((await request(inbox, 200, token, confirm)).plan.milestones[0].tasks[0].title, 'Buy milk');
  command = { operation: 'delete', roadmapId: saved._id, scope: 'all' };
  assert.equal((await request('/api/chat', 200, other.token, messages)).action, undefined);
  assert.match(await streamFor(token), /event: replace/);
  process.env.GEMINI_API_KEY = '';
  gemini.generateRoadmap.mock.restore();
  const mixed = await request('/api/goals/generate', 201, token, { ...goal, monthGoal: 'React and TypeScript' });
  const bulk = [{ role: 'user', text: 'delete all task of react' }];
  const selection = await request('/api/chat', 200, token, bulk);
  const actions = [selection, ...selection.additional];
  assert.deepEqual(actions.map(a => a.action.planId).sort(), [plan._id, mixed._id].sort());
  const original = actions.find(a => a.action.planId === plan._id);
  await request('/api/chat/' + original._id + '/decision', 200, token, confirm);
  const cleared = await request(path, 200, token);
  assert.ok(cleared.milestones.every(m => !m.tasks.length));
  const second = await request('/api/chat', 200, token, bulk);
  assert.equal(second.action.planId, mixed._id);
  assert.equal(second.additional.length, 0);
  const single = '/api/roadmaps/' + mixed._id + '/tasks/' + mixed.milestones[0].tasks[0]._id;
  await request(single, 404, other.token, undefined, 'DELETE');
  const after = await request(single, 200, token, undefined, 'DELETE');
  assert.equal(after.milestones[0].tasks.length, 1);
  await request(single, 404, token, undefined, 'DELETE');
  await request('/api/chat/' + second._id + '/decision', 409, token, confirm);
  assert.equal((await request('/api/chat', 200, other.token, bulk)).action, undefined);
});

test('Supervisor observes failures, retries scheduling and respects availability and existing workload', async t => {
  const sdk = require('../dist/lib/client');
  const { supervise } = require('../dist/agents/supervisor');
  const actions = ['plan', 'schedule', 'schedule', 'finish'];
  const observations = [];
  let schedules = 0;
  t.mock.method(sdk, 'client', () => ({ models: {
    async generateContent({ config, contents }) {
      if (config.tools) {
        if (contents.length > 1) observations.push(contents.at(-1).parts[0].functionResponse.response);
        const call = { name: actions.shift(), args: { brief: 'Test' } };
        return { candidates: [{ content: { role: 'model', parts: [{ functionCall: call }] } }], functionCalls: [call] };
      }
      if (config.systemInstruction.includes('Planning Agent')) {
        return { text: JSON.stringify({
          title: 'Test', summary: 'Practice', dailyCommitment: '30 minutes', durationDays: 7, weekdays: [0],
          milestones: [{ title: 'Study', tasks: [{ title: 'Read', day: 1 }, { title: 'Review', day: 7 }] }],
        }) };
      }
      return { text: ++schedules === 1 ? '[1]' : '[1,7]' };
    },
  } }));
  const plan = await supervise({ monthGoal: 'Study', timeframe: '1 week', weekdays: [1, 3, 5] },
    { start: '2026-12-21', workload: { '2026-12-21': 3 } });
  assert.deepEqual(plan.milestones[0].tasks.map(t => t.day), [3, 5]);
  assert.ok(observations[0].draft && observations[1].error && observations[2].scheduled);
  assert.equal(actions.length, 0);
});

test('Supervisor bounds repeated tool calls and rejects unknown tools', async t => {
  const sdk = require('../dist/lib/client');
  const { supervise } = require('../dist/agents/supervisor');
  let name = 'unknown';
  let decisions = 0;
  t.mock.method(sdk, 'client', () => ({ models: {
    async generateContent({ config }) {
      if (!config.tools) return { text: '{}' };
      decisions++;
      return { candidates: [{ content: { role: 'model' } }], functionCalls: [{ name }] };
    },
  } }));
  const run = () => supervise({ monthGoal: 'Learn', timeframe: '1 month' }, { start: '2026-12-21', workload: {} });
  await assert.rejects(run, /Unexpected supervisor action/);
  name = 'plan';
  await assert.rejects(run, /action limit/);
  assert.equal(decisions, 7);
});
