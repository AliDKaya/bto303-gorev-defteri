export function createStore(env = process.env, fetcher = fetch) {
  async function request(query = '', options = {}) {
    const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
    if (!env.SUPABASE_URL || !key) throw new Error('Veritabanı bağlantısı henüz kurulmadı.');
    const response = await fetcher(`${env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/hafta12_tasks${query}`, {
      ...options,
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...options.headers },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error('Veritabanına şu anda ulaşılamıyor.');
    return response.status === 204 ? [] : response.json();
  }
  return {
    list: () => request('?select=id,title,done,createdAt&order=id.asc'),
    get: async id => (await request(`?id=eq.${id}&select=id,title,done,createdAt`))[0],
    add: async title => (await request('', { method: 'POST', body: JSON.stringify({ title }) }))[0],
    update: async (id, data) => (await request(`?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(data) }))[0],
    remove: async id => (await request(`?id=eq.${id}`, { method: 'DELETE' }))[0]
  };
}
