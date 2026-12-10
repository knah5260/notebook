// ---------- 共用（照韭菜紀錄）----------
const APP_VERSION = '1.4.1';
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const p = String(s).split('-'); return new Date(+p[0] || 1970, (+p[1] || 1) - 1, +p[2] || 1); };
const today = () => iso(new Date());
const diff = s => Math.round((parse(s) - parse(today())) / 864e5);
const WK = '日一二三四五六';
const NATIVE = false;
const APPUI = (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || /[?&]appui=1/.test(location.search)) && !!(window.LG && LG.ok);
window.ZQ_APPUI = APPUI;
window.zqSegShift = window.zqSegHold = window.zqSegPause = () => {};
if (APPUI) document.body.classList.add('ntab', 'pwa');
// 主畫面模式：iPhone 回報的高度會少掉底部一截，畫面下方露出黑塊；直接撐滿整個螢幕
if (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) {
  const fixH = () => { const full = innerWidth < innerHeight ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height); document.documentElement.style.setProperty('--appH', Math.max(innerHeight, full) + 'px'); };
  fixH(); addEventListener('resize', fixH); addEventListener('orientationchange', () => setTimeout(fixH, 300));
  document.body.classList.add('nb-sa');
}
document.body.style.setProperty('--gtint', '#7DB6F9');
let toastT;
function toast(msg, ms) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hide'); t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => { t.classList.add('hide'); t.classList.remove('show'); setTimeout(() => t.classList.remove('hide'), 220); }, ms || 2600);
}
function searchGlass(anchor) { if (!anchor || !(window.LG && LG.ok)) return null; if (!anchor._lgp || !anchor._lgp.alive()) anchor._lgp = LG.popup(anchor); return anchor._lgp; }

// ---------- 分頁＋液態玻璃（照韭菜紀錄）----------
let current = 'today';
const tabOf = v => v;
function moveLens(v) {
  const btns = $$('#tabbar button');
  const i = btns.findIndex(b => b.dataset.v === tabOf(v));
  const lens = $('#lens');
  if (!tabDrag) lens.style.transform = 'translateX(' + (i * 100) + '%)';
  btns.forEach((b, k) => b.classList.toggle('on', k === i));
}
let lensT, tabDrag = false;
function tabFx(a, b) {
  if (a < 0 || b < 0 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const lens = $('#lens'), bar = $('#tabbar'), btn = $$('#tabbar button')[b];
  if (!lens.animate) return;
  const d = b - a, far = Math.min(1, Math.abs(d) / 3), over = Math.sign(d) * 9;
  const T = (x, sx, sy) => 'translateX(' + x + '%) scale(' + sx + ',' + sy + ')';
  clearTimeout(lensT);
  lens.classList.add('moving', 'fx'); lens.style.transition = 'none';
  (lens._fx && lens._fx.cancel());
  lens._fx = lens.animate([
    {transform: T(a * 100, 1, 1), offset: 0},
    {transform: T(a * 100 + d * 8, 1.3, 1.24), offset: .16, easing: 'cubic-bezier(.3,0,.2,1)'},
    {transform: T(b * 100 + over, 1.26 + far * .06, 1.2), offset: .62, easing: 'cubic-bezier(.25,.8,.35,1)'},
    {transform: T(b * 100 - over * .3, 1.06, 1.04), offset: .82},
    {transform: T(b * 100, 1, 1), offset: 1}
  ], {duration: 520 + far * 140, easing: 'linear'});
  lens._fx.onfinish = lens._fx.oncancel = () => { lens.style.transition = ''; lens._fx = null; };
  lensT = setTimeout(() => { lens.classList.remove('fx'); if (!tabDrag) lens.classList.remove('moving'); }, 400 + far * 120);
  bar.animate([{transform: 'scale(1)'}, {transform: 'scale(1.035,1.05)', offset: .3, easing: 'cubic-bezier(.3,0,.2,1)'}, {transform: 'scale(1)'}], {duration: 560, easing: 'cubic-bezier(.3,.7,.4,1)'});
  const ic = btn.querySelector('svg');
  if (ic) ic.animate([{transform: 'scale(1) translateY(0)'}, {transform: 'scale(.84) translateY(1px)', offset: .3}, {transform: 'scale(1.2) translateY(-2px)', offset: .62}, {transform: 'scale(.96)', offset: .82}, {transform: 'scale(1) translateY(0)'}],
    {duration: 520, delay: 140, easing: 'cubic-bezier(.3,.7,.4,1)'});
}
function show(v, animate) {
  current = v;
  $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + v));
  const from = $$('#tabbar button').findIndex(b => b.classList.contains('on'));
  moveLens(v);
  if (animate && !tabDrag) tabFx(from, $$('#tabbar button').findIndex(b => b.dataset.v === tabOf(v)));
  render();
  enter($('#v-' + v));
  relayout();
}
$$('#tabbar button').forEach(b => b.onclick = () => { if (current !== b.dataset.v) show(b.dataset.v, true); });
function enter(root) {
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const H = innerHeight;
  const els = $$('.card, .item', root).filter(e => { const r = e.getBoundingClientRect(); return r.height && r.bottom > 0 && r.top < H; }).slice(0, 14);
  els.forEach((e, i) => { e.classList.remove('st-in'); void e.offsetWidth; e.style.setProperty('--i', i); e.classList.add('st-in'); e.addEventListener('animationend', () => e.classList.remove('st-in'), {once: true}); });
}

// ---------- 底部彈窗 ----------
function openSheet(html) { $('#sheet-panel').innerHTML = html; $('#sheet').classList.add('show'); }
function closeSheet() { $('#sheet').classList.remove('show'); }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

// ---------- 資料 ----------
const TYPES = {'作業': '#479ffa', '考試': '#ff7a6b', '課程': '#4ebe96', '活動': '#ffa16c', '公告': '#8ea6e6', '股票': '#e0a93a', '其他': '#868f97'};
const CATS = {'三餐': '#ffa16c', '交通': '#479ffa', '飲料': '#4ebe96', '房租': '#8ea6e6', '日用': '#e0a93a', '其他': '#868f97'};
const col = t => TYPES[t] || TYPES['其他'];
const ccol = c => CATS[c] || CATS['其他'];
const safeUrl = u => /^https:\/\//i.test(String(u || '')) ? String(u) : '';
const safeImg = u => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(String(u || '')) ? String(u) : '';
const uid = () => 'a-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const money = n => '$' + Math.round(n || 0).toLocaleString('en-US');
const KEYS = ['events', 'todos', 'notes', 'tools', 'spend', 'brief'];
let S = {}, tlEdit = false, sel = today(), month = parse(today()), smonth = parse(today()), tf = '全部', nf = '全部', tk = 'open', ME = null, loading = false, pageCur = null;
month.setDate(1); smonth.setDate(1);
const norm = d => { const o = {}; KEYS.forEach(k => { o[k] = ((d && d[k]) || []).filter(x => !(k === 'events' && x.type === '寶可夢')); }); return o; };
S = norm(null);

// ---------- 共用列 ----------
const cdText = d => d === 0 ? '今天' : d === 1 ? '明天' : d < 0 ? '已過 ' + (-d) + ' 天' : '剩 ' + d + ' 天';
const byDate = (a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99'));
const tag = (t, c) => `<span class="badge" style="background:color-mix(in srgb,${c} 18%,transparent);color:${c}">${esc(t)}</span>`;
const CHK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function evRow(e, showDate = true) {
  const d = diff(e.date), dt = parse(e.date);
  return `<div class="item nb-ev" data-ev="${esc(e.id)}">
  <div class="nb-dt">${showDate ? `<b>${dt.getDate()}</b><span>${dt.getMonth() + 1}月・週${WK[dt.getDay()]}</span>` : `<b style="font-size:18px;letter-spacing:-.02em">${esc(e.time || '整天')}</b>`}</div>
  <div class="col" style="gap:5px;min-width:0"><b class="nb-ti ${e.done ? 'done' : ''}">${esc(e.title || '（未命名）')}</b>
  <div class="nb-meta">${tag(e.type || '其他', col(e.type))}${e.course ? `<span>${esc(e.course)}</span>` : ''}${showDate && e.time ? `<span>${esc(e.time)}</span>` : ''}${!e.done ? `<span class="nb-cd ${d <= 2 ? 'hot' : ''}">${cdText(d)}</span>` : ''}</div></div>
  <button class="nb-chk ${e.done ? 'on' : ''}" data-done="${esc(e.id)}" aria-label="${e.done ? '標記為未完成' : '標記完成'}">${e.done ? CHK : ''}</button></div>`;
}
function todoRow(t) {
  const d = t.due ? diff(t.due) : null;
  return `<div class="item nb-todo" data-todo="${esc(t.id)}">
  <button class="nb-chk ${t.done ? 'on' : ''}" data-tdone="${esc(t.id)}" aria-label="${t.done ? '標記為未完成' : '標記完成'}">${t.done ? CHK : ''}</button>
  <div class="col" style="gap:4px;min-width:0"><b class="nb-ti ${t.done ? 'done' : ''}">${t.pri ? '<span class="nb-star">★</span>' : ''}${esc(t.title || '（未命名）')}</b>
  ${t.due || t.note ? `<div class="nb-meta">${t.due ? `<span>${+t.due.slice(5, 7)}/${+t.due.slice(8, 10)}</span>${!t.done ? `<span class="nb-cd ${d <= 1 ? 'hot' : ''}">${cdText(d)}</span>` : ''}` : ''}${t.note ? `<span class="nb-one">${esc(t.note)}</span>` : ''}</div>` : ''}</div></div>`;
}
const noteRow = n => `<div class="item col" style="gap:6px;cursor:pointer" data-note="${esc(n.id)}"><div class="nb-meta">${n.pinned ? tag('置頂', '#ffa16c') : ''}${n.course ? tag(n.course, '#868f97') : ''}</div><b style="font-size:16px">${esc(n.title || '（未命名）')}</b><span class="nb-body2">${esc(String(n.body || '').slice(0, 240))}</span></div>`;
const spRow = x => `<div class="item nb-sp" data-sp="${esc(x.id)}"><span class="nb-dotc" style="background:${ccol(x.cat)}"></span><div class="col" style="gap:2px;min-width:0"><b class="nb-ti" style="font-size:15px">${esc(x.item || x.cat || '支出')}</b><span class="lbl">${esc(x.cat || '其他')}${x.note ? '・' + esc(x.note) : ''}</span></div><b class="nb-amt">${money(x.amount)}</b></div>`;
const empty = (t, s) => `<div class="card col" style="align-items:center;text-align:center;gap:6px;padding:22px 18px"><b>${t}</b><span class="note">${s}</span></div>`;
const chips = (list, cur, attr) => list.map(c => `<button class="${c === cur ? 'on' : ''}" ${attr}="${esc(c)}">${esc(c)}</button>`).join('');
const todoSort = (a, b) => (a.done - b.done) || (b.pri - a.pri) || ((a.due || '9999').localeCompare(b.due || '9999')) || (b.updated - a.updated);
function setChips(el, list, cur, attr) {   // 清單沒變就只換選中的那顆（整排重畫會讓液態玻璃對不上）
  const show = list.length >= 2 && !(list.length === 2 && el.id === 'td-filt'), key = list.join('|');
  if (el.style.display !== (show ? '' : 'none')) { el.style.display = show ? '' : 'none'; relayout(); }
  if (!show) return;
  if (el.dataset.k !== key) { el.innerHTML = chips(list, cur, attr); el.dataset.k = key; relayout(); }
  else el.querySelectorAll('button').forEach(b => { const on = b.getAttribute(attr) === cur; if (b.classList.contains('on') !== on) b.classList.toggle('on', on); });
}
let rlT;
function relayout() { clearTimeout(rlT); rlT = setTimeout(() => dispatchEvent(new Event('resize')), 60); }

// ---------- 今天 ----------
const WX = {0: ['晴', '☀︎'], 1: ['大致晴', '☀︎'], 2: ['多雲', '⛅︎'], 3: ['陰', '☁︎'], 45: ['霧', '☁︎'], 48: ['霧', '☁︎'], 51: ['毛毛雨', '☂︎'], 53: ['毛毛雨', '☂︎'], 55: ['毛毛雨', '☂︎'],
  61: ['小雨', '☂︎'], 63: ['雨', '☂︎'], 65: ['大雨', '☂︎'], 80: ['陣雨', '☂︎'], 81: ['陣雨', '☂︎'], 82: ['強陣雨', '☂︎'], 95: ['雷雨', '⚡︎'], 96: ['雷雨', '⚡︎'], 99: ['雷雨', '⚡︎']};
let wxData = null, wxAt = 0;
async function loadWx(force) {
  if (!force && wxData && Date.now() - wxAt < 30 * 60e3) return renderWx();
  try {
    const u = 'https://api.open-meteo.com/v1/forecast?latitude=24.2336&longitude=120.5634&current=temperature_2m,apparent_temperature,weather_code,relative_humidity_2m&hourly=temperature_2m,precipitation_probability,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code,uv_index_max&timezone=Asia%2FTaipei&forecast_days=2';
    const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status);
    wxData = await r.json(); wxAt = Date.now();
  } catch (e) { if (!wxData) { $('#wx').innerHTML = '<span class="note">天氣暫時讀不到，等一下再試。</span>'; return; } }
  renderWx();
}
function renderWx() {
  const w = wxData; if (!w || !w.current) return;
  const c = w.current, d = w.daily, wc = WX[c.weather_code] || ['—', '☁︎'], h = new Date().getHours();
  const hrs = []; for (let i = h + 1; i <= h + 12 && i < w.hourly.time.length; i += 2) hrs.push(i);
  const rain = d.precipitation_probability_max[0];
  $('#wx').innerHTML = `<div class="row" style="align-items:center"><div class="col" style="gap:2px"><span class="lbl">台中市沙鹿區</span><div class="row" style="gap:10px;justify-content:flex-start;align-items:baseline"><b class="nb-big">${Math.round(c.temperature_2m)}°</b><span style="font-size:15px">${wc[1]} ${wc[0]}</span></div></div>
  <div class="col" style="gap:3px;align-items:flex-end;font-size:13px"><span>高 ${Math.round(d.temperature_2m_max[0])}° ・ 低 ${Math.round(d.temperature_2m_min[0])}°</span><span class="lbl">降雨 ${rain}% ・ 體感 ${Math.round(c.apparent_temperature)}°</span><span class="lbl">紫外線 ${Math.round(d.uv_index_max[0])}</span></div></div>
  <div class="nb-hrs">${hrs.map(i => `<div><span class="lbl">${+w.hourly.time[i].slice(11, 13)} 時</span><span>${(WX[w.hourly.weather_code[i]] || ['', '☁︎'])[1]}</span><b>${Math.round(w.hourly.temperature_2m[i])}°</b><span class="lbl">${w.hourly.precipitation_probability[i]}%</span></div>`).join('')}</div>
  ${rain >= 50 ? '<span class="nb-tip">今天降雨機率高，記得帶傘。</span>' : ''}`;
}
function briefToday() { return [...S.brief].filter(b => b.date && b.date <= today()).sort((a, b) => b.date.localeCompare(a.date))[0]; }
function briefSections(body) {   // 「## 標題」分段
  const out = []; let cur = null;
  String(body || '').split('\n').forEach(line => { const m = line.match(/^#{1,3}\s*(.+)$/); if (m) { cur = {h: m[1].trim(), lines: []}; out.push(cur); } else { if (!cur) { cur = {h: '', lines: []}; out.push(cur); } cur.lines.push(line); } });
  return out.map(s => ({h: s.h, t: s.lines.join('\n').trim()})).filter(s => s.h || s.t);
}
function renderBrief() {
  const b = briefToday();
  if (!b) { $('#br-short').innerHTML = '<span class="note">今天還沒有摘要。在對話裡跟 Claude 說「幫我整理今天的摘要」，它會寫進來。</span>'; $('#br-full').style.visibility = 'hidden'; return; }
  $('#br-full').style.visibility = '';
  const secs = briefSections(b.body).slice(0, 3);
  $('#br-short').innerHTML = (b.date !== today() ? `<span class="lbl">${+b.date.slice(5, 7)}/${+b.date.slice(8, 10)} 的摘要</span>` : '') +
    secs.map(s => `<div class="nb-brl">${s.h ? `<b>${esc(s.h)}</b>` : ''}<span>${esc(s.t.replace(/\n+/g, '　'))}</span></div>`).join('');
}
function openBrief() {
  const b = briefToday(); if (!b) return;
  $('#brf-date').textContent = `${+b.date.slice(5, 7)} 月 ${+b.date.slice(8, 10)} 日・星期${WK[parse(b.date).getDay()]}`;
  $('#brf-body').innerHTML = briefSections(b.body).map(s => `<div class="card col" style="gap:8px">${s.h ? `<b class="nb-ct">${esc(s.h)}</b>` : ''}<div class="nb-pre" style="font-size:15px">${esc(s.t)}</div></div>`).join('');
  openPage('brief');
}
function spendOn(k) { return S.spend.filter(x => x.date === k); }
function renderSpendCard() {
  const t = spendOn(today()), sum = t.reduce((a, x) => a + x.amount, 0), m = today().slice(0, 7), ms = S.spend.filter(x => (x.date || '').slice(0, 7) === m).reduce((a, x) => a + x.amount, 0);
  $('#sp-today').textContent = money(sum);
  $('#sp-sub').textContent = (t.length ? t.length + ' 筆' : '今天還沒記') + '・本月 ' + money(ms);
}
function rToday() {
  const d = new Date(); $('#td-sub').textContent = `${d.getMonth() + 1} 月 ${d.getDate()} 日・星期${WK[d.getDay()]}`;
  renderWx(); renderBrief(); renderSpendCard();
  const evs = S.events.filter(e => e.date === today()).sort(byDate);
  const td = S.todos.filter(t => !t.done && t.due && t.due <= today()).sort(todoSort);
  let h = '';
  if (evs.length) h += `<span class="sec">今天的行程（${evs.length}）</span><div class="list">${evs.map(e => evRow(e, false)).join('')}</div>`;
  h += `<span class="sec">今天的待辦（${td.length}）</span>`;
  h += td.length ? `<div class="list">${td.map(todoRow).join('')}</div>` : empty('今天沒有到期的待辦', '其他待辦在「待辦」分頁。');
  $('#td-list').innerHTML = h;
}

// ---------- 行事曆 ----------
function rWeek() {   // 本週時間軸：今天起 7 天
  const map = {}; S.events.forEach(e => { if (!e.done) (map[e.date] = map[e.date] || []).push(e); });
  S.todos.forEach(t => { if (!t.done && t.due && !/^ev-/.test(t.id)) (map[t.due] = map[t.due] || []).push({type: '其他'}); });
  let h = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(); d.setDate(d.getDate() + i); const k = iso(d), es = map[k] || [];
    h += `<button class="nb-wd ${i === 0 ? 'now' : ''} ${k === sel ? 'sel' : ''}" data-wday="${k}"><span class="w">${i === 0 ? '今天' : '週' + WK[d.getDay()]}</span><b>${d.getDate()}</b><span class="nb-dots">${es.slice(0, 3).map(e => `<i style="background:${col(e.type)}"></i>`).join('')}</span><span class="c">${es.length ? es.length + ' 件' : ''}</span></button>`;
  }
  $('#td-week').innerHTML = h;
}
function rCal() {
  rWeek();
  const y = month.getFullYear(), m = month.getMonth(); $('#m-title').textContent = `${y} 年 ${m + 1} 月`;
  const start = new Date(y, m, 1 - new Date(y, m, 1).getDay()), map = {};
  S.events.forEach(e => { (map[e.date] = map[e.date] || []).push(e); });
  let h = [...WK].map(w => `<span class="h">${w}</span>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), k = iso(d), es = map[k] || [];
    h += `<button class="cell ${d.getMonth() !== m ? 'out' : ''} ${k === today() ? 'today' : ''} ${k === sel ? 'sel' : ''}" data-day="${k}"><span class="n">${d.getDate()}</span><span class="nb-dots">${es.slice(0, 4).map(e => `<i style="background:${col(e.type)}"></i>`).join('')}</span></button>`;
  }
  $('#m-grid').innerHTML = h;
  const sd = parse(sel); $('#day-title').textContent = `${sd.getMonth() + 1} 月 ${sd.getDate()} 日・星期${WK[sd.getDay()]}`;
  const es = (map[sel] || []).sort(byDate);
  $('#day-list').innerHTML = es.length ? es.map(e => evRow(e, false)).join('') : empty('這天沒有排程', '按右上角 ＋ 新增到這一天。');
  const types = ['全部', ...Object.keys(TYPES).filter(t => S.events.some(e => e.type === t))];
  if (!types.includes(tf)) tf = '全部';
  setChips($('#td-filt'), types, tf, 'data-tf');
  const ok = e => e.date && (tf === '全部' || e.type === tf);
  const over = S.events.filter(e => ok(e) && !e.done && diff(e.date) < 0).sort(byDate);
  const up = S.events.filter(e => ok(e) && diff(e.date) >= 0 && diff(e.date) <= 21).sort(byDate);
  let u = '';
  if (over.length) u += '<span class="sec">逾期未完成</span><div class="list">' + over.map(e => evRow(e)).join('') + '</div>';
  u += '<span class="sec">接下來三週</span>' + (up.length ? '<div class="list">' + up.map(e => evRow(e)).join('') + '</div>' : empty('三週內沒有排程', '在跟 Claude 的對話裡說「記到記事本：……」，或按右上角 ＋。'));
  $('#up-list').innerHTML = u;
}

// ---------- 待辦、筆記、工具箱 ----------
function rTodo() {
  $$('#to-seg button').forEach(b => b.classList.toggle('on', b.dataset.k === tk));
  const ts = S.todos.filter(t => tk === 'all' || (tk === 'done' ? t.done : !t.done)).sort(todoSort);
  $('#to-list').innerHTML = ts.length ? ts.map(todoRow).join('') : empty(tk === 'done' ? '還沒有完成的待辦' : '沒有待辦事項', '在上面輸入框打字按 Enter，或跟 Claude 說「加到待辦：……」。');
}
function rNotes() {
  const q = $('#no-q').value.trim().toLowerCase();
  const cs = ['全部', ...new Set(S.notes.map(n => n.course).filter(Boolean))]; if (!cs.includes(nf)) nf = '全部';
  setChips($('#no-filt'), cs.length > 1 ? cs : [], nf, 'data-nf');
  const ns = S.notes.filter(n => (nf === '全部' || n.course === nf) && (!q || [n.title, n.body, n.course, (n.tags || []).join(' ')].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => (b.pinned - a.pinned) || (b.updated - a.updated));
  $('#no-list').innerHTML = ns.length ? ns.map(noteRow).join('') : empty(q ? '找不到符合的筆記' : '還沒有筆記', '按右上角 ＋ 新增，或請 Claude 寫進來。');
}
const ICOL = ['#479ffa', '#ff7a6b', '#4ebe96', '#ffa16c', '#e0a93a', '#f08aa0', '#8ea6e6', '#5ac8d8'];
const icol = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ICOL[h % ICOL.length]; };
const icoHtml = t => { const img = safeImg(t.icon), c = icol(t.name); return img ? `<span class="nb-ico nb-img"><img alt="" src="${img}"></span>` : `<span class="nb-ico" style="color:${c};background:color-mix(in srgb,${c} 16%,transparent)">${esc((t.name || '?').slice(0, 1))}</span>`; };
function rTools() {
  $('#tl-edit').textContent = tlEdit ? '完成' : '編輯';
  $('#tl-hint').textContent = tlEdit ? '點一下修改名稱、網址、圖示，或刪除。' : '點一下直接打開。按「編輯」可以修改、換圖示或新增捷徑。';
  const ts = [...S.tools].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  $('#tl-list').innerHTML = ts.length ? ts.map(t => { const u = safeUrl(t.url), inner = icoHtml(t) + `<span class="nm">${esc(t.name)}</span>`;
    return tlEdit || !u ? `<button class="nb-sc ${tlEdit ? 'ed' : ''}" data-tool="${esc(t.id)}">${inner}</button>` : `<a class="nb-sc" href="${esc(u)}" target="_blank" rel="noopener">${inner}</a>`; }).join('')
    : `<div style="grid-column:1/-1">${empty('還沒有捷徑', '按右上角 ＋ 加入常用的網站。')}</div>`;
}
function render() {
  if (current === 'today') rToday(); else if (current === 'cal') rCal(); else if (current === 'todo') rTodo(); else if (current === 'notes') rNotes(); else if (current === 'tools') rTools();
  if (pageCur === 'spend') rSpend();
}

// ---------- 全螢幕頁面（照韭菜紀錄的 .page）----------
function openPage(k) { pageCur = k; $$('.page').forEach(p => p.classList.toggle('on', p.id === 'pg-' + k)); $('#pg-' + k).scrollTop = 0; relayout(); }
function closePage() { pageCur = null; $$('.page').forEach(p => p.classList.remove('on')); render(); relayout(); }
document.addEventListener('click', e => { if (e.target.closest('[data-back]')) closePage(); });

// ---------- 記帳本 ----------
function rSpend() {
  const y = smonth.getFullYear(), m = smonth.getMonth(), key = y + '-' + pad(m + 1);
  $('#sx-month').textContent = `${y} 年 ${m + 1} 月`;
  const xs = S.spend.filter(x => (x.date || '').slice(0, 7) === key).sort((a, b) => b.date.localeCompare(a.date) || b.updated - a.updated);
  const tot = xs.reduce((a, x) => a + x.amount, 0), isNow = key === today().slice(0, 7);
  const days = isNow ? new Date().getDate() : new Date(y, m + 1, 0).getDate();
  $('#sx-total').textContent = money(tot); $('#sx-avg').textContent = money(days ? tot / days : 0);
  const by = {}; xs.forEach(x => { by[x.cat || '其他'] = (by[x.cat || '其他'] || 0) + x.amount; });
  const cats = Object.keys(by).sort((a, b) => by[b] - by[a]), mx = Math.max(1, ...cats.map(c => by[c]));
  $('#sx-bars').innerHTML = cats.map(c => `<div class="nb-bar"><span>${esc(c)}</span><div><i style="width:${(by[c] / mx * 100).toFixed(1)}%;background:${ccol(c)}"></i></div><b>${money(by[c])}</b></div>`).join('') || '<span class="note">這個月還沒有記帳。</span>';
  const g = {}; xs.forEach(x => (g[x.date] = g[x.date] || []).push(x));
  $('#sx-list').innerHTML = Object.keys(g).sort().reverse().map(k => { const d = parse(k), s = g[k].reduce((a, x) => a + x.amount, 0);
    return `<div class="row" style="padding:6px 4px 0"><span class="sec" style="padding:0">${d.getMonth() + 1}/${d.getDate()} 週${WK[d.getDay()]}${k === today() ? '・今天' : ''}</span><span class="lbl">${money(s)}</span></div><div class="list">${g[k].map(spRow).join('')}</div>`; }).join('');
}
function guessCat() { const h = new Date().getHours(); return h < 10 || (h >= 11 && h < 14) || (h >= 17 && h < 21) ? '三餐' : '飲料'; }
function editSpend(it) {
  const isNew = !it; it = it ? {...it} : {id: uid(), date: today(), cat: guessCat(), item: '', amount: '', note: '', source: '手動'};
  openSheet(`<div class="row"><h2 style="margin:0">${isNew ? '記一筆' : '編輯支出'}</h2><button class="link" id="e-can">取消</button></div>
  <form id="spf" class="col" style="gap:12px">
    <label class="nb-amtin"><span>$</span><input id="sp-amt" type="number" inputmode="decimal" step="any" placeholder="0" value="${esc(it.amount)}" required></label>
    <div class="chips" id="sp-cats">${Object.keys(CATS).map(c => `<button type="button" class="${c === it.cat ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('')}</div>
    <div class="form"><label><span>項目</span><input type="text" id="sp-item" placeholder="例如：午餐、捷運、珍奶" value="${esc(it.item)}"></label><label><span>日期</span><input type="date" id="sp-date" value="${esc(it.date)}"></label><label><span>備註</span><input type="text" id="sp-note" value="${esc(it.note)}"></label></div>
    <button class="primary">儲存</button>${isNew ? '' : '<button type="button" class="danger" id="e-del">刪除</button>'}
  </form>`);
  let cat = it.cat;
  $('#sp-cats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; cat = b.dataset.cat; $$('#sp-cats button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#e-can').onclick = closeSheet;
  const dl = $('#e-del'); if (dl) dl.onclick = () => { if (dl.dataset.s) { save('spend', it, true); closeSheet(); } else { dl.dataset.s = 1; dl.textContent = '再按一次確認刪除'; } };
  $('#spf').onsubmit = ev => {
    ev.preventDefault(); const a = +$('#sp-amt').value; if (!a) { toast('請輸入金額'); return; }
    Object.assign(it, {amount: a, cat, item: $('#sp-item').value.trim(), date: $('#sp-date').value || today(), note: $('#sp-note').value.trim()});
    save('spend', it); closeSheet();
  };
  setTimeout(() => { if (isNew) $('#sp-amt').focus(); }, 80);
}

// ---------- 圖示：上傳照片、選範圍 ----------
function cropIcon(file, done) {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const V = Math.min(260, innerWidth - 80), base = Math.max(V / img.width, V / img.height);
    let z = 1, x = 0, y = 0;
    const ov = document.createElement('div'); ov.className = 'sheet show nb-cropov';
    ov.innerHTML = `<div class="panel col" style="gap:14px;align-items:center"><div class="row" style="width:100%"><h2 style="margin:0">選擇顯示範圍</h2><button class="link" data-x="0">取消</button></div>
      <span class="note">拖曳移動，滑桿放大縮小。圓角方框內就是圖示的樣子。</span>
      <div class="nb-crop" style="width:${V}px;height:${V}px"><img alt="" src="${url}" draggable="false"></div>
      <input type="range" min="1" max="4" step="0.01" value="1" aria-label="縮放" style="width:${V}px">
      <button class="primary" data-x="1" style="width:100%">使用這個範圍</button></div>`;
    document.body.appendChild(ov);
    const el = ov.querySelector('img'), box = ov.querySelector('.nb-crop');
    const clamp = () => { const w = img.width * base * z, h = img.height * base * z; x = Math.min(0, Math.max(V - w, x)); y = Math.min(0, Math.max(V - h, y)); };
    const draw = () => { clamp(); el.style.width = img.width * base * z + 'px'; el.style.height = img.height * base * z + 'px'; el.style.transform = `translate(${x}px,${y}px)`; };
    x = (V - img.width * base) / 2; y = (V - img.height * base) / 2; draw();
    let drag = null;
    box.addEventListener('pointerdown', e => { drag = {x: e.clientX - x, y: e.clientY - y}; box.setPointerCapture(e.pointerId); e.preventDefault(); });
    box.addEventListener('pointermove', e => { if (!drag) return; x = e.clientX - drag.x; y = e.clientY - drag.y; draw(); });
    box.addEventListener('pointerup', () => { drag = null; });
    ov.querySelector('input').addEventListener('input', e => { const nz = +e.target.value, c = V / 2; x = c - (c - x) * nz / z; y = c - (c - y) * nz / z; z = nz; draw(); });
    ov.addEventListener('click', e => {
      const b = e.target.closest('[data-x]'); if (!b) return;
      let out = null;
      if (b.dataset.x === '1') {
        const O = 160, c = document.createElement('canvas'); c.width = c.height = O;
        const k = O / V, g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, O, O);
        g.drawImage(img, x * k, y * k, img.width * base * z * k, img.height * base * z * k);
        out = c.toDataURL('image/jpeg', 0.82);
      }
      URL.revokeObjectURL(url); ov.remove(); done(out);
    });
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast('這張圖片讀不出來'); done(null); };
  img.src = url;
}

// ---------- 新增／編輯 ----------
const F = {
  events: [['title', '標題', 'text'], ['date', '日期', 'date'], ['time', '時間', 'time'], ['type', '類型', 'select', Object.keys(TYPES)], ['course', '課程／分類', 'text'], ['link', '連結', 'url'], ['note', '備註', 'area'], ['done', '已完成', 'check']],
  todos: [['title', '待辦事項', 'text'], ['due', '期限', 'date'], ['pri', '重要', 'check'], ['note', '備註', 'area'], ['done', '已完成', 'check']],
  notes: [['title', '標題', 'text'], ['course', '分類', 'text'], ['tags', '標籤', 'text'], ['body', '內容', 'area'], ['pinned', '置頂', 'check']],
  tools: [['name', '名稱', 'text'], ['url', '網址', 'url'], ['desc', '說明', 'text']]
};
const NAME = {events: '行程', todos: '待辦', notes: '筆記', tools: '捷徑'};
function edit(k, it) {
  if (k === 'spend') return editSpend(it);
  const isNew = !it; it = it ? {...it} : {id: uid(), source: '手動'};
  if (isNew && k === 'events') { it.date = current === 'cal' ? sel : today(); it.type = '作業'; }
  const fld = ([key, l, t, o]) => {
    const v = key === 'tags' ? (it.tags || []).join(', ') : (it[key] ?? '');
    if (t === 'check') return `<label><span>${l}</span><span class="sw"><input type="checkbox" name="${key}" role="switch" ${it[key] ? 'checked' : ''}><span></span></span></label>`;
    if (t === 'select') return `<label class="selrow"><span>${l}</span><select name="${key}">${o.map(x => `<option ${String(x) === String(v) ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
    if (t === 'area') return `<label class="note-row"><span>${l}</span><textarea name="${key}" rows="4">${esc(v)}</textarea></label>`;
    return `<label><span>${l}</span><input name="${key}" type="${t === 'url' ? 'text' : t}" value="${esc(v)}" ${t === 'url' ? 'inputmode="url" placeholder="https://"' : ''} ${key === 'tags' ? 'placeholder="用逗號分隔"' : ''} ${key === 'title' || key === 'name' ? 'required' : ''}></label>`;
  };
  const iconRow = k === 'tools' ? `<div class="row nb-icorow"><span id="ic-prev">${icoHtml(it)}</span><div class="col" style="gap:6px;flex:1;min-width:0"><b>圖示</b><span class="lbl">上傳照片，選要顯示的範圍</span></div><label class="small" style="display:inline-flex;align-items:center;cursor:pointer">上傳<input type="file" id="ic-file" accept="image/*" style="display:none"></label>${safeImg(it.icon) ? '<button type="button" class="small" id="ic-clr">移除</button>' : ''}</div>` : '';
  openSheet(`<div class="row"><h2 style="margin:0">${isNew ? '新增' : '編輯'}${NAME[k]}</h2><button class="link" id="e-can">取消</button></div>
  <form id="ef" class="col" style="gap:12px">${iconRow}<div class="form">${F[k].map(fld).join('')}</div>
  <button class="primary">儲存</button>${isNew ? '' : '<button type="button" class="danger" id="e-del">刪除</button>'}</form>`);
  $('#e-can').onclick = closeSheet;
  const dl = $('#e-del'); if (dl) dl.onclick = () => { if (dl.dataset.s) { save(k, it, true); closeSheet(); } else { dl.dataset.s = 1; dl.textContent = '再按一次確認刪除'; } };
  const fi = $('#ic-file');
  if (fi) fi.onchange = () => { const f = fi.files[0]; fi.value = ''; if (!f) return; cropIcon(f, d => { if (d) { it.icon = d; $('#ic-prev').innerHTML = icoHtml(it); } }); };
  const ic = $('#ic-clr'); if (ic) ic.onclick = () => { it.icon = ''; $('#ic-prev').innerHTML = icoHtml(it); ic.remove(); };
  $('#ef').onsubmit = ev => {
    ev.preventDefault(); const fd = new FormData(ev.target);
    F[k].forEach(([key, , t]) => { if (t === 'check') it[key] = fd.get(key) === 'on'; else if (key === 'tags') it.tags = String(fd.get(key) || '').split(/[,，]/).map(s => s.trim()).filter(Boolean); else it[key] = String(fd.get(key) ?? '').trim(); });
    if (k === 'events' && it.date) sel = it.date;
    if (k === 'tools' && it.url && !/^https?:\/\//i.test(it.url)) it.url = 'https://' + it.url;
    save(k, it); closeSheet();
  };
}
// ---------- 重要、有期限的事自動加入待辦 ----------
const IMP = e => e.date && !e.done && e.date >= today() && (/^(作業|考試)$/.test(e.type) || /截止|繳交|報名|期限|deadline/i.test(e.title || ''));
async function autoTodos() {
  const have = new Set(S.todos.map(t => t.id));
  const add = S.events.filter(IMP).filter(e => !have.has('ev-' + e.id)).map(e => ({id: 'ev-' + e.id, title: e.title, due: e.date, done: false, pri: true,
    note: [e.course, e.time].filter(Boolean).join(' '), source: '自動'}));
  if (!add.length) return;
  S.todos.push(...add); render();
  try { await NB.putMany('todos', add); } catch (e) { toast('自動待辦同步失敗：' + e.message); }
}
async function save(k, it, remove) {
  if (k === 'todos' && remove && /^ev-/.test(it.id)) { remove = false; it = {...it, done: true}; }
  if (k === 'todos' && /^ev-/.test(it.id)) { const e = S.events.find(x => 'ev-' + x.id === it.id); if (e && !!e.done !== !!it.done) setTimeout(() => save('events', {...e, done: !!it.done}), 0); }
  if (k === 'events' && !remove) { const t = S.todos.find(x => x.id === 'ev-' + it.id); if (t && !!t.done !== !!it.done) setTimeout(() => save('todos', {...t, done: !!it.done}), 0); }
  const a = S[k], i = a.findIndex(x => x.id === it.id);
  if (remove) { if (i >= 0) a.splice(i, 1); } else { it.updated = Date.now(); i < 0 ? a.push(it) : (a[i] = it); }
  render();
  try { remove ? await NB.del(k, it.id) : await NB.put(k, it); toast(remove ? '已刪除' : '已儲存', 1400); }
  catch (e) { toast('同步失敗：' + e.message); refresh(); }
}
function showEvent(e) {
  const u = safeUrl(e.link), d = parse(e.date);
  openSheet(`<h2 style="margin:0" id="x-t"></h2><div class="nb-meta">${tag(e.type || '其他', col(e.type))}<span>${d.getMonth() + 1}/${d.getDate()} 週${WK[d.getDay()]} ${esc(e.time || '整天')}</span>${e.course ? `<span>${esc(e.course)}</span>` : ''}${e.source && e.source !== '手動' ? `<span>來自 ${esc(e.source)}</span>` : ''}</div>
  <div class="card nb-pre" id="x-b"></div>${u ? `<a class="ghost nb-a" href="${esc(u)}" target="_blank" rel="noopener">開啟連結</a>` : ''}<button class="primary" id="x-e">編輯</button>`);
  $('#x-t').textContent = e.title; $('#x-b').textContent = e.note || '沒有備註';
  $('#x-e').onclick = () => edit('events', e);
}
function showNote(n) {
  openSheet(`<h2 style="margin:0" id="n-t"></h2><div class="nb-meta">${n.course ? tag(n.course, '#868f97') : ''}${(n.tags || []).map(t => `<span>#${esc(t)}</span>`).join('')}</div>
  <div class="card nb-pre" id="n-b"></div><div class="row" style="gap:10px"><button class="ghost" style="flex:1" id="n-cp">複製</button><button class="primary" style="flex:1" id="n-e">編輯</button></div>`);
  $('#n-t').textContent = n.title || '（未命名）'; $('#n-b').textContent = n.body || '';
  $('#n-e').onclick = () => edit('notes', n);
  $('#n-cp').onclick = async () => { try { await navigator.clipboard.writeText(n.body || ''); toast('已複製', 1200); } catch (e) { toast('無法複製，請長按選取'); } };
}
function showMe() {
  openSheet(`<div class="row" style="justify-content:flex-start;gap:12px"><span class="glassbtn" style="width:48px;height:48px;overflow:hidden">${ME && ME.picture ? `<img alt="" referrerpolicy="no-referrer" src="${esc(ME.picture)}" style="width:100%;height:100%;object-fit:cover">` : ''}</span><div class="col" style="gap:2px"><b>${esc(ME && ME.name || '帳號')}</b><span class="lbl">${esc(ME && ME.email || '')}</span></div></div>
  <a class="ghost nb-a" href="${esc(NB.fileUrl())}" target="_blank" rel="noopener">開啟資料試算表</a>
  <button class="ghost" id="m-r">重新整理</button><button class="danger" id="m-o">登出</button><span class="note" style="text-align:center">版本 ${APP_VERSION}</span>`);
  $('#m-r').onclick = () => { closeSheet(); refresh(true); };
  $('#m-o').onclick = () => { NB.signOut(); location.reload(); };
}

// ---------- 全部搜尋 ----------
function openSearch() {
  openSheet(`<label class="search" for="sx-q"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" id="sx-q" placeholder="搜尋行程、待辦、筆記、記帳、捷徑" autocomplete="off"></label><div id="sx-res" class="col" style="gap:10px;min-height:40vh"></div>`);
  const q = $('#sx-q'), run = () => {
    const w = q.value.trim().toLowerCase(), has = (...a) => a.join(' ').toLowerCase().includes(w);
    if (!w) { $('#sx-res').innerHTML = '<span class="note" style="padding:4px">輸入關鍵字，例如課名、「繳交」、「午餐」。</span>'; return; }
    const g = [
      ['行程', S.events.filter(e => has(e.title, e.course, e.note, e.type)).sort(byDate).map(e => evRow(e))],
      ['待辦', S.todos.filter(t => has(t.title, t.note)).sort(todoSort).map(todoRow)],
      ['筆記', S.notes.filter(n => has(n.title, n.body, n.course, (n.tags || []).join(' '))).map(noteRow)],
      ['記帳', S.spend.filter(x => has(x.item, x.cat, x.note)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map(spRow)],
      ['捷徑', S.tools.filter(t => has(t.name, t.desc, t.url)).map(t => { const u = safeUrl(t.url); return u ? `<a class="item row nb-a" style="justify-content:space-between;color:var(--tx)" href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(t.name)}</b><span class="lbl">打開</span></a>` : ''; })]
    ].filter(x => x[1].length);
    $('#sx-res').innerHTML = g.length ? g.map(([n, a]) => `<span class="sec">${n}（${a.length}）</span><div class="list">${a.join('')}</div>`).join('') : '<span class="note" style="padding:4px">找不到符合的項目</span>';
  };
  q.addEventListener('input', run); run(); setTimeout(() => q.focus(), 60);
  $('#sx-res').addEventListener('click', e => {
    const t = e.target, f = (a, k, fn) => { const el = t.closest('[' + a + ']'); if (!el) return false; const x = S[k].find(y => y.id === el.getAttribute(a)); if (x) { closeSheet(); setTimeout(() => fn(x), 30); } return true; };
    if (t.closest('[data-done],[data-tdone]')) { const dn = t.closest('[data-done]'), td = t.closest('[data-tdone]');
      if (dn) { const x = S.events.find(y => y.id === dn.dataset.done); if (x) save('events', {...x, done: !x.done}); }
      if (td) { const x = S.todos.find(y => y.id === td.dataset.tdone); if (x) save('todos', {...x, done: !x.done}); }
      setTimeout(run, 50); return; }
    f('data-ev', 'events', showEvent) || f('data-todo', 'todos', x => edit('todos', x)) || f('data-note', 'notes', showNote) || f('data-sp', 'spend', editSpend);
  });
}

// ---------- 事件 ----------
document.addEventListener('click', ev => {
  const t = ev.target;
  if (t.closest('#sheet')) return;
  const dn = t.closest('[data-done]'); if (dn) { const e = S.events.find(x => x.id === dn.dataset.done); if (e) save('events', {...e, done: !e.done}); return; }
  const td = t.closest('[data-tdone]'); if (td) { const x = S.todos.find(y => y.id === td.dataset.tdone); if (x) save('todos', {...x, done: !x.done}); return; }
  const r = t.closest('[data-ev]'); if (r) { const e = S.events.find(x => x.id === r.dataset.ev); if (e) showEvent(e); return; }
  const tr = t.closest('[data-todo]'); if (tr) { const x = S.todos.find(y => y.id === tr.dataset.todo); if (x) edit('todos', x); return; }
  const n = t.closest('[data-note]'); if (n) { const x = S.notes.find(y => y.id === n.dataset.note); if (x) showNote(x); return; }
  const sp = t.closest('[data-sp]'); if (sp) { const x = S.spend.find(y => y.id === sp.dataset.sp); if (x) editSpend(x); return; }
  const wd = t.closest('[data-wday]'); if (wd) { sel = wd.dataset.wday; const d = parse(sel); month = new Date(d.getFullYear(), d.getMonth(), 1); rCal(); return; }
  const tl = t.closest('[data-tool]'); if (tl) { const x = S.tools.find(y => y.id === tl.dataset.tool); if (x) edit('tools', x); return; }
  const dy = t.closest('[data-day]'); if (dy) { sel = dy.dataset.day; const d = parse(sel); if (d.getMonth() !== month.getMonth()) month = new Date(d.getFullYear(), d.getMonth(), 1); rCal(); return; }
  const a = t.closest('[data-tf]'); if (a) { tf = a.dataset.tf; rCal(); return; }
  const b = t.closest('[data-nf]'); if (b) { nf = b.dataset.nf; rNotes(); return; }
  const sg = t.closest('#to-seg button'); if (sg) { tk = sg.dataset.k; rTodo(); return; }
  const ad = t.closest('[data-add]'); if (ad) { edit(ad.dataset.add); return; }
});
$('#m-prev').onclick = () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); rCal(); };
$('#m-next').onclick = () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); rCal(); };
$('#sx-prev').onclick = () => { smonth = new Date(smonth.getFullYear(), smonth.getMonth() - 1, 1); rSpend(); };
$('#sx-next').onclick = () => { smonth = new Date(smonth.getFullYear(), smonth.getMonth() + 1, 1); rSpend(); };
$('#btn-me').onclick = showMe;
$('#btn-search').onclick = openSearch;
$('#br-full').onclick = openBrief;
$('#br-card').addEventListener('click', e => { if (!e.target.closest('button')) openBrief(); });
$('#sp-open').onclick = () => { smonth = parse(today()); smonth.setDate(1); rSpend(); openPage('spend'); };
$('#sp-add').onclick = () => editSpend();
$('#spx-add').onclick = () => editSpend();
$('#tl-edit').onclick = () => { tlEdit = !tlEdit; rTools(); };
$('#btn-refresh').onclick = () => { loadWx(true); refresh(true); };
$('#no-q').addEventListener('input', rNotes);
$('#to-quick').addEventListener('submit', e => {
  e.preventDefault(); const v = $('#to-new').value.trim(); if (!v) return;
  $('#to-new').value = ''; if (tk === 'done') tk = 'open';
  save('todos', {id: uid(), title: v, due: '', done: false, pri: false, note: '', source: '手動'});
});
$('#btn-in').onclick = () => { try { NB.signIn({select: true}); } catch (e) { $('#login-msg').textContent = e.message; } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && ME) { refresh(); loadWx(); } });

// ---------- 啟動 ----------
async function refresh(say) {
  if (loading) return; loading = true;
  const b = $('#btn-refresh'); b.classList.add('spin');
  try { S = norm(await NB.loadAll()); render(); relayout(); if (say) toast('已更新', 1200); await autoTodos(); }
  catch (e) { toast('讀取失敗：' + e.message); }
  finally { loading = false; b.classList.remove('spin'); }
}
function showLogin(msg) { document.body.classList.add('nb-out'); $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-login')); $('#login-msg').textContent = msg || ''; }
(async () => {
  const back = NB.takeRedirect();
  if (back && back.error && !back.silent) return showLogin(back.error === 'access_denied' ? '已取消登入' : '登入失敗：' + back.error);
  if (!NB.signedIn()) return showLogin();
  S = norm(NB.cached()); show('today', false); loadWx();
  try {
    ME = await NB.me();
    if (!NB.allowed(ME.email)) { NB.signOut(); return showLogin('這個記事本只開放給本人使用（' + ME.email + ' 不在名單內）'); }
    $('#btn-me').innerHTML = ME.picture ? `<img alt="" referrerpolicy="no-referrer" src="${esc(ME.picture)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">` : esc((ME.name || '我').slice(0, 1));
    await refresh();
  } catch (e) { toast(e.message); }
})();
