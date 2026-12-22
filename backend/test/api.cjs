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
  t.mock.method(gemini, 'chat', async history => {
    assert.deepEqual(history, messages);
    return 'Start small';
  });
  const turn = await request('/api/chat', 200, token, messages);
  assert.equal(turn.reply, 'Start small');
  assert.equal((await request('/api/chat', 200, token))[0]._id, turn._id);
  assert.deepEqual(await request('/api/chat', 200, other.token), []);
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
});
