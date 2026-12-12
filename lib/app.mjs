import { timingSafeEqual } from 'node:crypto';
import { createStore } from './store.mjs';

export const cities = {
  ankara: { name: 'Ankara', latitude: 39.93, longitude: 32.86 },
  istanbul: { name: 'İstanbul', latitude: 41.01, longitude: 28.98 },
  izmir: { name: 'İzmir', latitude: 38.42, longitude: 27.14 },
  antalya: { name: 'Antalya', latitude: 36.90, longitude: 30.70 },
  erzurum: { name: 'Erzurum', latitude: 39.90, longitude: 41.27 }
};
const methods = 'GET, POST, PUT, DELETE, OPTIONS';
function authorized(header, key) {
  if (!key || typeof header !== 'string' || !header.startsWith('Bearer ')) return false;
  const a = Buffer.from(header.slice(7)), b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}
async function readBody(req) {
  if (req.body !== undefined) {
    const value = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (Buffer.byteLength(JSON.stringify(value)) > 4096) throw Error('İstek gövdesi çok büyük.');
    return value;
  }
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > 4096) throw Error('İstek gövdesi çok büyük.');
  }
  return JSON.parse(raw);
}
function validate(body, partial) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw Error('JSON gövdesi bir nesne olmalıdır.');
  const data = {};
  if (!partial || Object.hasOwn(body, 'title')) {
    if (typeof body.title !== 'string' || !body.title.trim()) throw Error('Başlık boş olamaz');
    if (body.title.trim().length > 200) throw Error('Başlık en fazla 200 karakter olabilir.');
    data.title = body.title.trim();
  }
  if (partial && Object.hasOwn(body, 'done')) {
    if (typeof body.done !== 'boolean') throw Error('done alanı true veya false olmalıdır.');
    data.done = body.done;
  }
  if (partial && !Object.keys(data).length) throw Error('title veya done alanlarından en az biri gereklidir.');
  return data;
}
export function createHandler({ env = process.env, store = createStore(env), fetcher = fetch } = {}) {
  return async function handler(req, res) {
    const send = (status, data) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(status === 204 ? undefined : JSON.stringify(data));
    };
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', methods);
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'OPTIONS') return send(204);
    const url = new URL(req.url, 'http://localhost');
    const path = url.searchParams.has('route') ? `/api/${url.searchParams.get('route').replace(/^\/+|\/+$/g, '')}` : url.pathname.replace(/\/$/, '');
    if (path === '/api/ping' && req.method === 'GET') return send(200, { ok: true });
    if (path === '/api/hava' && req.method === 'GET') {
      const city = cities[url.searchParams.get('city') || 'ankara'];
      if (!city) return send(400, { error: 'Geçerli bir şehir seçin.' });
      try {
        const query = new URLSearchParams({ latitude: city.latitude, longitude: city.longitude, current: 'temperature_2m,wind_speed_10m,weather_code', timezone: 'Europe/Istanbul' });
        const response = await fetcher(`https://api.open-meteo.com/v1/forecast?${query}`, { signal: AbortSignal.timeout(8000) });
        if (!response.ok) throw Error('upstream');
        const data = await response.json();
        const { temperature_2m: temperature, wind_speed_10m: wind, weather_code: code, time } = data.current || {};
        if (![temperature, wind, code].every(Number.isFinite) || typeof time !== 'string') throw Error('invalid');
        return send(200, { city: city.name, temperature, wind, code, unit: '°C', windUnit: 'km/sa', updatedAt: `${time}+03:00`, source: 'Open-Meteo' });
      } catch { return send(502, { error: 'Hava durumu servisine şu anda ulaşılamıyor. Biraz sonra yeniden deneyin.' }); }
    }
    const publicPage = path.startsWith('/api/web/tasks');
    const match = path.match(publicPage ? /^\/api\/web\/tasks(?:\/([^/]+))?$/ : /^\/api\/tasks(?:\/([^/]+))?$/);
    if (!match) return send(404, { error: 'Adres bulunamadı' });
    if (publicPage) {
      // Üyeliksiz web sayfasının işlemleri yalnızca kendi tarayıcı kökeninden gelir.
      const origin = req.headers.origin;
      const protocol = req.headers['x-forwarded-proto'] || 'http';
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const site = req.headers['sec-fetch-site'];
      if (site !== 'same-origin' || (origin && origin !== `${protocol}://${host}`)) return send(403, { error: 'Bu işlem yalnızca görev sayfasından kullanılabilir.' });
    } else if (!authorized(req.headers.authorization, env.API_KEY)) {
      return send(401, { error: 'API anahtarı eksik veya yanlış' });
    }
    if (!['GET', 'POST', 'PUT', 'DELETE'].includes(req.method)) return send(405, { error: 'Bu yöntem desteklenmiyor' });
    const id = match[1] === undefined ? null : Number(match[1]);
    if (id !== null && (!/^\d+$/.test(match[1]) || !Number.isSafeInteger(id) || id < 1)) return send(404, { error: 'Görev bulunamadı' });
    if ((req.method === 'POST' && id !== null) || (['PUT', 'DELETE'].includes(req.method) && id === null)) return send(404, { error: 'Adres bulunamadı' });
    let data;
    if (['POST', 'PUT'].includes(req.method)) {
      try { data = validate(await readBody(req), req.method === 'PUT'); }
      catch (error) { return send(400, { error: error instanceof SyntaxError ? 'Geçerli bir JSON gövdesi gönderin.' : error.message }); }
    }
    try {
      if (req.method === 'GET') {
        const result = id === null ? await store.list() : await store.get(id);
        return result ? send(200, result) : send(404, { error: 'Görev bulunamadı' });
      }
      if (req.method === 'POST') return send(201, await store.add(data.title));
      const task = req.method === 'PUT' ? await store.update(id, data) : await store.remove(id);
      if (!task) return send(404, { error: 'Görev bulunamadı' });
      return send(200, req.method === 'DELETE' ? { deleted: id } : task);
    } catch { return send(503, { error: 'Görevler şu anda kaydedilemiyor veya yüklenemiyor. Lütfen yeniden deneyin.' }); }
  };
}
