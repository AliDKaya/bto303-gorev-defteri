const $ = selector => document.querySelector(selector);
const page = location.pathname === '/konsol' ? 'console' : location.pathname === '/nasil-calisir' ? 'about' : 'tasks';
document.querySelectorAll('.page').forEach(el => el.hidden = el.id !== `${page}-page`);
document.querySelector(`[data-page="${page}"]`).classList.add('active');
let tasks = [], filter = 'all', loading = false;
const notify = message => { $('#toast').textContent = message; $('#toast').hidden = false; clearTimeout(notify.timer); notify.timer = setTimeout(() => $('#toast').hidden = true, 3000); };
async function jsonRequest(url, options = {}) {
  const response = await fetch(url, { cache: 'no-store', ...options, headers: { 'Content-Type': 'application/json', ...options.headers }, signal: AbortSignal.timeout(15000) });
  const data = await response.json();
  if (!response.ok) throw Error(data.error || 'İşlem tamamlanamadı.');
  return data;
}
function renderTasks() {
  const list = $('#task-list'); list.replaceChildren();
  const visible = tasks.filter(t => filter === 'all' || (filter === 'done' ? t.done : !t.done));
  if (!visible.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = tasks.length ? 'Bu filtrede görev yok.' : 'Defterin boş. İlk görevini ekleyebilirsin.'; list.append(li); }
  visible.forEach(task => {
    const li = document.createElement('li'); li.className = `task${task.done ? ' done' : ''}`;
    const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.checked = task.done; checkbox.setAttribute('aria-label', `${task.title}: ${task.done ? 'yapılmadı olarak işaretle' : 'tamamla'}`);
    checkbox.addEventListener('change', async () => { checkbox.disabled = true; try { await jsonRequest(`/api/web/tasks/${task.id}`, { method: 'PUT', body: JSON.stringify({ done: checkbox.checked }) }); await loadTasks(); } catch (e) { checkbox.checked = task.done; $('#task-status').textContent = e.message; checkbox.disabled = false; } });
    const title = document.createElement('div'); title.className = 'task-title'; title.textContent = task.title;
    const state = document.createElement('small'); state.textContent = task.done ? 'Tamamlandı' : 'Yapılacak'; title.append(state);
    const del = document.createElement('button'); del.className = 'delete'; del.textContent = '×'; del.setAttribute('aria-label', `${task.title} görevini sil`);
    del.addEventListener('click', async () => { del.disabled = true; try { await jsonRequest(`/api/web/tasks/${task.id}`, { method: 'DELETE' }); notify('Görev silindi.'); await loadTasks(); } catch (e) { $('#task-status').textContent = e.message; del.disabled = false; } });
    li.append(checkbox, title, del); list.append(li);
  });
  const done = tasks.filter(t => t.done).length;
  $('#task-count').textContent = tasks.length;
  $('#progress-label').textContent = tasks.length ? `${tasks.length} görevden ${done} tanesi tamamlandı` : 'Yeni bir başlangıç için hazırsın.';
  $('#progress').max = tasks.length || 1; $('#progress').value = done;
}
async function loadTasks() {
  if (loading) return; loading = true; $('#refresh').disabled = true;
  try { tasks = await jsonRequest('/api/web/tasks'); $('#task-status').textContent = ''; renderTasks(); }
  catch (e) { $('#task-status').textContent = e.message; if (!tasks.length) { $('#task-list').replaceChildren(); $('#progress-label').textContent = 'Bağlantı bekleniyor'; } }
  finally { loading = false; $('#refresh').disabled = false; }
}
$('#task-form').addEventListener('submit', async event => {
  event.preventDefault(); const input = $('#task-title'), title = input.value.trim();
  if (!title) { $('#task-status').textContent = 'Başlık boş olamaz.'; input.focus(); return; }
  const button = event.submitter; button.disabled = true;
  try { await jsonRequest('/api/web/tasks', { method: 'POST', body: JSON.stringify({ title }) }); input.value = ''; notify('Görev defterine eklendi.'); await loadTasks(); input.focus(); }
  catch (e) { $('#task-status').textContent = e.message; } finally { button.disabled = false; }
});
$('#refresh').addEventListener('click', loadTasks);
document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => { filter = button.dataset.filter; document.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('selected', b === button)); renderTasks(); }));
function weatherDescription(code) { return code === 0 ? 'Açık bir gün' : code <= 3 ? 'Parçalı bulutlu' : code <= 48 ? 'Sisli' : code <= 67 ? 'Yağmurlu' : code <= 77 ? 'Kar yağışlı' : code <= 82 ? 'Sağanak yağışlı' : code <= 86 ? 'Kar sağanağı' : 'Gök gürültülü'; }
async function loadWeather() {
  $('#weather-refresh').disabled = true; $('#city').disabled = true; const box = $('#weather-content'); box.textContent = 'Hava durumu yükleniyor…';
  try {
    const data = await jsonRequest(`/api/hava?city=${encodeURIComponent($('#city').value)}`);
    const temp = document.createElement('div'); temp.className = 'temperature'; temp.textContent = `${Math.round(data.temperature)}°`;
    const reading = document.createElement('div'); reading.className = 'weather-reading';
    const symbol = document.createElement('span'); symbol.className = 'weather-symbol'; symbol.setAttribute('aria-hidden', 'true'); symbol.textContent = data.code === 0 ? '☀' : data.code <= 3 ? '☁' : data.code <= 48 ? '≋' : data.code <= 67 ? '☂' : data.code <= 77 ? '❄' : data.code <= 82 ? '☂' : data.code <= 86 ? '❄' : 'ϟ';
    reading.append(temp, symbol);
    const details = document.createElement('div'); details.className = 'weather-details';
    const time = new Date(data.updatedAt).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    details.textContent = `${weatherDescription(data.code)} · ${data.unit}`; const br = document.createElement('br'); details.append(br, `Rüzgâr ${data.wind} ${data.windUnit} · ${time}`); box.replaceChildren(reading, details);
  } catch (e) { box.textContent = e.message; } finally { $('#weather-refresh').disabled = false; $('#city').disabled = false; }
}
$('#city').addEventListener('change', loadWeather); $('#weather-refresh').addEventListener('click', loadWeather);
$('#base-url').value = location.origin;
document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => {
  const example = button.dataset.example; $('#method').value = example === 'add' ? 'POST' : 'GET';
  $('#endpoint').value = example === 'ping' ? '/api/ping' : '/api/tasks';
  $('#json-body').value = example === 'add' ? JSON.stringify({ title: 'Ali buradaydı' }, null, 2) : '';
  if (example === 'no-key') $('#token').value = '';
  $('#response-info').textContent = 'Örnek hazır. İsteği gönder düğmesine bas.';
}));
$('#console-form').addEventListener('submit', async event => {
  event.preventDefault(); const method = $('#method').value, code = $('#response-code');
  try {
    const base = new URL($('#base-url').value);
    if (!['https:', 'http:'].includes(base.protocol) || base.username || base.password || base.search || base.hash || !['', '/'].includes(base.pathname)) throw Error('Yalnızca sunucu kök adresini gir: https://proje.vercel.app');
    if (base.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('Uzak sunucu için HTTPS adresi kullan.');
    const endpoint = $('#endpoint').value.trim(); if (!endpoint.startsWith('/api/') || endpoint.startsWith('//') || endpoint.includes('\\')) throw Error('Adres yolu /api/ ile başlamalıdır.');
    const url = new URL(endpoint, base); if (url.origin !== base.origin || !url.pathname.startsWith('/api/')) throw Error('Geçersiz API yolu.');
    const options = { method, headers: {}, signal: AbortSignal.timeout(15000), redirect: 'error', credentials: 'omit' };
    if ($('#token').value.trim()) options.headers.Authorization = `Bearer ${$('#token').value.trim()}`;
    if (['POST', 'PUT'].includes(method)) { try { options.body = JSON.stringify(JSON.parse($('#json-body').value)); } catch { throw Error('JSON gövdesi geçersiz. Tırnak ve virgülleri kontrol et.'); } options.headers['Content-Type'] = 'application/json'; }
    $('#send-request').disabled = true; $('#send-request').textContent = 'Gönderiliyor…'; code.textContent = 'Bekleniyor'; code.className = 'badge'; $('#response-info').textContent = `${method} ${url.origin}${url.pathname}`;
    const start = performance.now(); const response = await fetch(url, options); const raw = await response.text();
    code.textContent = `${response.status} ${response.statusText}`; code.className = `badge ${response.ok ? 'success' : 'error'}`;
    $('#response-info').textContent = `${method} · ${Math.round(performance.now() - start)} ms · ${response.ok ? 'İstek başarılı' : 'Sunucu hata yanıtı verdi'}`;
    try { $('#response-body').textContent = JSON.stringify(JSON.parse(raw), null, 2); } catch { $('#response-body').textContent = raw || '(Boş yanıt)'; }
  } catch (e) { code.textContent = 'İstek hatası'; code.className = 'badge error'; $('#response-info').textContent = e.name === 'TimeoutError' ? 'Sunucu zamanında yanıt vermedi.' : e instanceof TypeError ? 'Sunucuya ulaşılamadı. Adresi, internet bağlantını ve API’nin CORS ayarını kontrol et.' : e.message; $('#response-body').textContent = ''; }
  finally { $('#send-request').disabled = false; $('#send-request').textContent = 'İsteği gönder →'; }
});
if (page === 'tasks') { loadTasks(); loadWeather(); setInterval(() => { if (!document.hidden) loadTasks(); }, 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) loadTasks(); }); }
