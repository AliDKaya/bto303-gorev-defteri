import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { createHandler } from '../lib/app.mjs';

test('API sözleşmesi, doğrulama, CORS ve görev yaşam döngüsü', async () => {
  const rows = new Map(); let sequence = 1;
  const store = {
    list: async () => [...rows.values()], get: async id => rows.get(id),
    add: async title => { const row = { id: sequence++, title, done: false, createdAt: new Date().toISOString() }; rows.set(row.id, row); return row; },
    update: async (id, data) => { if (!rows.has(id)) return; const row = { ...rows.get(id), ...data }; rows.set(id, row); return row; },
    remove: async id => { const row = rows.get(id); rows.delete(id); return row; }
  };
  const server = http.createServer(createHandler({ env: { API_KEY: 'tk_test_only_abcdefghijklmnopqrstuvwxyz' }, store }));
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (path, options = {}) => fetch(base + path, { ...options, headers: { Authorization: 'Bearer tk_test_only_abcdefghijklmnopqrstuvwxyz', ...options.headers } });
  try {
    let r = await fetch(base + '/api/ping'); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ok: true });
    for (const method of ['GET', 'POST', 'PUT', 'DELETE']) { r = await fetch(base + '/api/tasks/1', { method }); assert.equal(r.status, 401); assert.equal(typeof (await r.json()).error, 'string'); assert.equal(r.headers.get('access-control-allow-origin'), '*'); }
    r = await fetch(base + '/api/tasks?token=tk_test_only_abcdefghijklmnopqrstuvwxyz'); assert.equal(r.status, 401);
    r = await fetch(base + '/api/tasks', { method: 'OPTIONS' }); assert.equal(r.status, 204); assert.match(r.headers.get('access-control-allow-headers'), /Authorization/);
    for (const body of ['{"title":" "}', '{broken', '{"title":3}', 'null']) { r = await request('/api/tasks', { method: 'POST', body }); assert.equal(r.status, 400); }
    r = await request('/api/tasks', { method: 'POST', body: '{"title":"  Deneme  "}' }); assert.equal(r.status, 201); const row = await r.json(); assert.equal(row.title, 'Deneme'); assert.equal(row.done, false); assert.equal(typeof row.id, 'number'); assert.ok(!Number.isNaN(Date.parse(row.createdAt)));
    r = await request('/api/tasks'); assert.deepEqual(await r.json(), [row]);
    r = await request(`/api/tasks/${row.id}`); assert.deepEqual(await r.json(), row);
    r = await request(`/api/tasks/${row.id}`, { method: 'PUT', body: '{"done":true}' }); assert.equal((await r.json()).done, true);
    r = await request(`/api/tasks/${row.id}`, { method: 'PUT', body: '{"title":"Yeni"}' }); assert.equal((await r.json()).title, 'Yeni');
    r = await request(`/api/tasks/${row.id}`, { method: 'PUT', body: '{"done":"true"}' }); assert.equal(r.status, 400);
    r = await request(`/api/tasks/${row.id}`, { method: 'DELETE' }); assert.deepEqual(await r.json(), { deleted: row.id });
    for (const method of ['GET', 'PUT', 'DELETE']) { r = await request(`/api/tasks/${row.id}`, { method, ...(method === 'PUT' ? { body: '{"done":false}' } : {}) }); assert.equal(r.status, 404); }
    r = await request('/api/tasks/not-an-id'); assert.equal(r.status, 404);
    r = await fetch(base + '/api/web/tasks'); assert.equal(r.status, 403);
    r = await request('/api/index?route=tasks'); assert.deepEqual(await r.json(), []);
  } finally { await new Promise(resolve => server.close(resolve)); }
});

test('Hava durumu sunucu tarafında sadeleştirilir, servis hatası yönetilir', async () => {
  for (const fail of [false, true]) {
    const handler = createHandler({ store: {}, fetcher: async url => { assert.match(url, /^https:\/\/api.open-meteo.com/); if (fail) throw Error('offline'); return { ok: true, json: async () => ({ current: { temperature_2m: 7, wind_speed_10m: 12, weather_code: 0, time: '2026-12-12T14:00' } }) }; } });
    const server = http.createServer(handler); server.listen(0, '127.0.0.1'); await once(server, 'listening');
    try { const base = `http://127.0.0.1:${server.address().port}`; const r = await fetch(base + '/api/hava?city=ankara'); assert.equal(r.status, fail ? 502 : 200); const body = await r.json(); if (fail) assert.equal(typeof body.error, 'string'); else { assert.equal(body.city, 'Ankara'); assert.equal(body.temperature, 7); assert.match(body.updatedAt, /\+03:00$/); } assert.equal((await fetch(base + '/api/hava?city=invalid')).status, 400); }
    finally { await new Promise(resolve => server.close(resolve)); }
  }
});
