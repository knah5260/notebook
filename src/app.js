// ---------- 共用（照韭菜紀錄）----------
const APP_VERSION = '2.2.2';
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
// iOS 26.0 的 bug：主畫面 App 裡 position:fixed 的全螢幕容器高度會算錯（少了底部一截，Safari 26.1 才修），
// 導航列就被切掉、底下露出黑邊。改成不用 fixed，直接用螢幕實際高度把畫面撐滿。
(function () {
  const sa = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  if (!sa || !/iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1)) return;
  const root = document.documentElement;
  root.classList.add('nb-sa');
  const fit = () => {
    const land = matchMedia('(orientation: landscape)').matches, sw = screen.width, sh = screen.height;
    const H = Math.max(innerHeight, land ? Math.min(sw, sh) : Math.max(sw, sh));
    root.style.setProperty('--appH', H + 'px');
  };
  fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300));
})();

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
const KEYS = ['events', 'todos', 'notes', 'tools', 'spend', 'brief', 'prefs'];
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
// 筆記頁：像 iOS 備忘錄只顯示標題，點一下從標題下方彈出一格裝完整內容，再點標題收回
const noteAcc = n => { const d = n.updated ? new Date(+n.updated) : null;
  return `<div class="nb-nacc" data-nid="${esc(n.id)}"><button class="item nb-nt" data-nacc="${esc(n.id)}" aria-expanded="false">
  <span class="col" style="gap:2px;min-width:0;flex:1;text-align:left"><b class="nb-ti" style="font-size:16px">${n.pinned ? '<span class="nb-pin">📌</span>' : ''}${esc(n.title || '（未命名）')}</b>
  <span class="lbl">${d ? (d.getMonth() + 1) + '/' + d.getDate() : ''}${n.course ? '・' + esc(n.course) : ''}</span></span>
  <svg class="nb-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>`; };
function noteToggle(id) {
  const box = $(`.nb-nacc[data-nid="${CSS.escape(id)}"]`); if (!box) return;
  const btn = box.querySelector('.nb-nt'), open = box.querySelector('.nb-nb');
  const ease = 'cubic-bezier(.32,1.28,.5,1)';
  if (open) {   // 收回：往標題縮回去
    if (open._closing) return; open._closing = true;
    btn.setAttribute('aria-expanded', 'false'); box.classList.remove('on');
    const h = open.offsetHeight;
    const a = open.animate([{height: h + 'px', opacity: 1, transform: 'none'}, {height: '0px', opacity: 0, transform: 'translateY(-10px) scale(.94,.9)', marginTop: '-10px'}], {duration: 260, easing: 'cubic-bezier(.4,0,.7,.2)'});
    a.onfinish = () => open.remove();
    return;
  }
  $$('.nb-nacc.on').forEach(b => noteToggle(b.dataset.nid));   // 一次只開一則
  const n = S.notes.find(x => x.id === id); if (!n) return;
  const el = document.createElement('div'); el.className = 'card nb-nb';
  el.innerHTML = `<div class="nb-meta">${n.course ? tag(n.course, '#868f97') : ''}${(n.tags || []).map(t => `<span>#${esc(t)}</span>`).join('')}</div>
    <div class="nb-pre nb-nbody"></div><div class="row" style="gap:8px;justify-content:flex-end"><button class="small" data-ncp>複製</button><button class="small" data-ned>編輯</button></div>`;
  el.querySelector('.nb-nbody').textContent = n.body || '（沒有內容）';
  if (!(n.course || (n.tags || []).length)) el.querySelector('.nb-meta').remove();
  el.querySelector('[data-ncp]').onclick = async () => { try { await navigator.clipboard.writeText(n.body || ''); toast('已複製', 1200); } catch (e) { toast('無法複製，請長按選取'); } };
  el.querySelector('[data-ned]').onclick = () => edit('notes', n);
  box.appendChild(el); box.classList.add('on'); btn.setAttribute('aria-expanded', 'true');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const h = el.offsetHeight;   // 跟搜尋框彈出最近搜尋一樣：從上方長出來、有一點回彈，裡面的東西依序淡入
  el.style.transformOrigin = '50% 0';
  el.animate([{height: '0px', opacity: 0, transform: 'translateY(-14px) scale(.9,.6)', marginTop: '-10px'}, {height: h + 'px', opacity: 1, transform: 'none', marginTop: '8px'}], {duration: 460, easing: ease});
  [...el.children].forEach((c, i) => c.animate([{opacity: 0, transform: 'translateY(-6px)'}, {opacity: 1, transform: 'none'}], {duration: 280, delay: 120 + i * 60, easing: 'ease-out', fill: 'backwards'}));
  setTimeout(() => { const r = el.getBoundingClientRect(); if (r.bottom > innerHeight - 110) box.closest('.view').scrollBy({top: r.bottom - innerHeight + 130, behavior: 'smooth'}); }, 300);
}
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
  } catch (e) { if (!wxData) { $('#wx-body').innerHTML = '<span class="note">天氣暫時讀不到，等一下再試。</span>'; return; } }
  renderWx();
}
function wxKind(code, night) {
  if ([95, 96, 99].includes(code)) return 'storm';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'rain';
  if ([45, 48].includes(code)) return 'fog';
  if (code === 3) return 'cloud';
  if (code === 2) return night ? 'night-cloud' : 'part';
  return night ? 'night' : 'sun';
}
let wxSceneKind = '';
function wxScene(kind) {   // 天氣動畫：太陽、雲、雨、雷、星星（只動 transform／opacity）
  if (kind === wxSceneKind) return; wxSceneKind = kind;
  const R = (a, b) => a + Math.random() * (b - a);
  let h = '';
  const clouds = n => { for (let i = 0; i < n; i++) h += `<i class="cl" style="top:${R(-8, 38)}%;width:${R(120, 200)}px;height:${R(46, 70)}px;animation-duration:${R(38, 70)}s;animation-delay:${-R(0, 60)}s;opacity:${R(.35, .6).toFixed(2)}"></i>`; };
  if (kind === 'sun' || kind === 'part') h += '<i class="sun"><b></b></i>';
  if (kind === 'night' || kind === 'night-cloud') { h += '<i class="moon"></i>'; for (let i = 0; i < 18; i++) h += `<i class="st" style="left:${R(2, 98)}%;top:${R(4, 70)}%;animation-delay:${-R(0, 4)}s;animation-duration:${R(2.5, 5)}s"></i>`; }
  if (kind === 'part' || kind === 'night-cloud') clouds(2);
  if (kind === 'cloud' || kind === 'fog') clouds(4);
  if (kind === 'rain' || kind === 'storm') { clouds(3); for (let i = 0; i < 46; i++) h += `<i class="rn" style="left:${R(-5, 105)}%;animation-delay:${-R(0, 1.2)}s;animation-duration:${R(.55, .95)}s;opacity:${R(.25, .6).toFixed(2)}"></i>`; }
  if (kind === 'storm') h += '<i class="fl"></i>';
  if (kind === 'fog') for (let i = 0; i < 3; i++) h += `<i class="fg" style="top:${20 + i * 22}%;animation-delay:${-i * 6}s"></i>`;
  const el = $('#wx-scene'); el.className = 'wx-scene k-' + kind; el.innerHTML = h;
}
function renderWx() {
  const w = wxData; if (!w || !w.current) return;
  const c = w.current, d = w.daily, wc = WX[c.weather_code] || ['—', '☁︎'], h = new Date().getHours(), night = h < 6 || h >= 18;
  wxScene(wxKind(c.weather_code, night));
  const hrs = []; for (let i = h + 1; i <= h + 12 && i < w.hourly.time.length; i += 2) hrs.push(i);
  const rain = d.precipitation_probability_max[0], diffT = d.temperature_2m_max[0] - d.temperature_2m_min[0];
  const tip = rain >= 50 ? '降雨機率 ' + rain + '%，出門記得帶傘。' : diffT >= 8 ? '今天溫差 ' + Math.round(diffT) + '°，早晚多帶件外套。' : d.uv_index_max[0] >= 7 ? '紫外線偏強，注意防曬。' : '';
  $('#wx-body').innerHTML = `<div class="row" style="align-items:flex-start"><div class="col" style="gap:0"><span class="wx-loc">台中市沙鹿區</span><b class="wx-t">${Math.round(c.temperature_2m)}°</b><span class="wx-c">${wc[0]}・體感 ${Math.round(c.apparent_temperature)}°</span></div>
  <div class="col wx-hl"><span>↑ ${Math.round(d.temperature_2m_max[0])}°　↓ ${Math.round(d.temperature_2m_min[0])}°</span><span>降雨 ${rain}%</span><span>紫外線 ${Math.round(d.uv_index_max[0])}</span></div></div>
  ${homeHtml(wxKind(c.weather_code, night), night)}
  <div class="nb-hrs">${hrs.map(i => `<div><span>${+w.hourly.time[i].slice(11, 13)} 時</span><span class="ic">${(WX[w.hourly.weather_code[i]] || ['', '☁︎'])[1]}</span><b>${Math.round(w.hourly.temperature_2m[i])}°</b><span>${w.hourly.precipitation_probability[i]}%</span></div>`).join('')}</div>
  ${tip ? `<span class="nb-tip">${tip}</span>` : ''}`;
}
function briefToday() { return [...S.brief].filter(b => b.date && b.date <= today()).sort((a, b) => b.date.localeCompare(a.date))[0]; }
function briefSections(body) {   // 「## 標題」分段
  const out = []; let cur = null;
  String(body || '').split('\n').forEach(line => { const m = line.match(/^#{1,3}\s*(.+)$/); if (m) { cur = {h: m[1].trim(), lines: []}; out.push(cur); } else { if (!cur) { cur = {h: '', lines: []}; out.push(cur); } cur.lines.push(line); } });
  return out.map(s => ({h: s.h, t: s.lines.join('\n').trim()})).filter(s => s.h || s.t);
}
function renderBrief() {
  const b = briefToday();
  if (!b) { $('#br-short').innerHTML = '<span class="note">今天還沒有摘要。每天早上 8 點（週六除外）Claude 會自動彙整，也可以按右上角的重整請 Claude 現在彙整。</span>'; $('#br-full').style.visibility = 'hidden'; return; }
  $('#br-full').style.visibility = '';
  const secs = briefSections(b.body).slice(0, 3);
  const up = +b.updated ? new Date(+b.updated) : null;
  $('#br-short').innerHTML = (b.date !== today() ? `<span class="lbl">${+b.date.slice(5, 7)}/${+b.date.slice(8, 10)} 的摘要</span>` : up ? `<span class="lbl">今天 ${pad(up.getHours())}:${pad(up.getMinutes())} 彙整</span>` : '') +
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
const HOME = [['wx', '天氣'], ['brief', 'Claude AI 摘要'], ['settle', '交割提醒（韭菜紀錄）'], ['spend', '今日花費'], ['events', '今天的行程'], ['todos', '今天的待辦']];
function homeSet() { let o = {}; try { o = JSON.parse(localStorage.getItem('nbHome') || '{}'); } catch (e) {} HOME.forEach(([k]) => { if (o[k] === undefined) o[k] = true; }); return o; }
function homeOrder() {   // 今天頁區塊的排列順序（側邊欄 → 今天頁顯示 可以調）
  let a = []; try { a = JSON.parse(localStorage.getItem('nbHomeOrder') || '[]'); } catch (e) {}
  a = a.filter(k => HOME.some(h => h[0] === k)); HOME.forEach(([k]) => { if (!a.includes(k)) a.push(k); });
  return a;
}
// ---------- 個人資料：自訂頭像和名字（存在試算表「設定」分頁，iPhone、iPad 都同步）----------
const pref = k => ((S.prefs || []).find(x => x.id === k) || {}).value || '';
function prof() { return {name: pref('name') || (ME && ME.name) || '', pic: pref('avatar') || (ME && ME.picture) || ''}; }
function renderMe() {
  const p = prof(), im = p.pic ? `<img alt="" referrerpolicy="no-referrer" src="${esc(p.pic)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">` : esc((p.name || '我').slice(0, 1));
  $('#dr-av').innerHTML = im; $('#dr-name').textContent = p.name || '我的記事本';
}
function editMe() {
  const p = prof();
  let pic = pref('avatar'), useG = !pic;
  const av = () => { const u = pic || (useG && ME && ME.picture) || ''; return u ? `<img alt="" referrerpolicy="no-referrer" src="${esc(u)}">` : esc(($('#me-name') ? $('#me-name').value : p.name || '我').slice(0, 1) || '我'); };
  openSheet(`<div class="row"><h2 style="margin:0">個人資料</h2><button class="link" id="me-x">取消</button></div>
    <div class="col" style="gap:12px;align-items:center"><span class="avatar nb-meav" id="me-av">${av()}</span>
    <div class="row" style="gap:8px;justify-content:center"><label class="small nb-fbtn">換照片<input type="file" accept="image/*" id="me-file" style="display:none"></label><button type="button" class="small" id="me-g">用 Google 頭像</button></div></div>
    <div class="form"><label><span>名字</span><input id="me-name" type="text" maxlength="20" value="${esc(p.name)}" placeholder="${esc((ME && ME.name) || '你的名字')}"></label></div>
    <span class="note">名字和頭像存在你的資料試算表，iPhone、iPad 都會同步。</span>
    <button class="primary" id="me-ok">儲存</button>`);
  const upd = () => { $('#me-av').innerHTML = av(); };
  $('#me-x').onclick = closeSheet;
  $('#me-g').onclick = () => { pic = ''; useG = true; upd(); };
  $('#me-name').oninput = upd;
  $('#me-file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) cropIcon(f, out => { if (out) { pic = out; useG = false; upd(); } }, true); };
  $('#me-ok').onclick = async () => {
    const nm = $('#me-name').value.trim();
    closeSheet();
    const old = {name: pref('name'), avatar: pref('avatar')};
    if (nm !== old.name) await save('prefs', {id: 'name', value: nm});
    if (pic !== old.avatar) await save('prefs', {id: 'avatar', value: pic});
    renderMe(); rToday(); toast('已更新個人資料', 1400);
  };
}
function rToday() {
  const d = new Date(), hr = d.getHours(), hs = homeSet(), nm = prof().name;
  $('#td-sub').textContent = `${d.getMonth() + 1}/${d.getDate()} 週${WK[d.getDay()]}${nm ? '・' + nm : ''}`;
  renderCtx();
  const stack = $('#td-stack');
  homeOrder().forEach(k => { const el = stack.querySelector(`[data-sec="${k}"]`); if (el) stack.appendChild(el); });
  $('#wx').style.display = hs.wx ? '' : 'none'; $('#br-card').style.display = hs.brief ? '' : 'none'; $('#sp-card').style.display = hs.spend ? '' : 'none';
  renderWx(); renderBrief(); renderSpendCard(); renderSettle(hs.settle);
  const evs = S.events.filter(e => e.date === today()).sort(byDate);
  const td = S.todos.filter(t => !t.done && t.due && t.due <= today()).sort(todoSort);
  const ev = $('#td-ev'), tt = $('#td-todo');
  ev.style.display = hs.events && evs.length ? '' : 'none';
  ev.innerHTML = hs.events && evs.length ? `<span class="sec">今天的行程（${evs.length}）</span><div class="list">${evs.map(e => evRow(e, false)).join('')}</div>` : '';
  tt.style.display = hs.todos ? '' : 'none';
  tt.innerHTML = hs.todos ? `<span class="sec">今天的待辦（${td.length}）</span>` + (td.length ? `<div class="list">${td.map(todoRow).join('')}</div>` : empty('今天沒有到期的待辦', '其他待辦在「待辦」分頁。')) : '';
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
    h += `<button class="cell ${d.getMonth() !== m ? 'out' : ''} ${k === today() ? 'today' : ''} ${k === sel ? 'sel' : ''}" data-day="${k}"><span class="n">${d.getDate()}</span><span class="nb-dots">${settleOn(k) ? `<i style="background:${col('股票')}"></i>` : ''}${es.slice(0, 4).map(e => `<i style="background:${col(e.type)}"></i>`).join('')}</span></button>`;
  }
  $('#m-grid').innerHTML = h;
  const sd = parse(sel); $('#day-title').textContent = `${sd.getMonth() + 1} 月 ${sd.getDate()} 日・星期${WK[sd.getDay()]}`;
  const es = (map[sel] || []).sort(byDate), st = settleOn(sel);
  $('#day-list').innerHTML = (st ? settleRow(st) : '') + (es.length ? es.map(e => evRow(e, false)).join('') : st ? '' : empty('這天沒有排程', '按右上角 ＋ 新增到這一天。'));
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
  $('#no-list').innerHTML = ns.length ? ns.map(noteAcc).join('') : empty(q ? '找不到符合的筆記' : '還沒有筆記', '按右上角 ＋ 新增，或請 Claude 寫進來。');
}
const ICOL = ['#479ffa', '#ff7a6b', '#4ebe96', '#ffa16c', '#e0a93a', '#f08aa0', '#8ea6e6', '#5ac8d8'];
const icol = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ICOL[h % ICOL.length]; };
const icoHtml = t => { const img = safeImg(t.icon), c = icol(t.name); return img ? `<span class="nb-ico nb-img"><img alt="" src="${img}"></span>` : `<span class="nb-ico" style="color:${c};background:color-mix(in srgb,${c} 16%,transparent)">${esc((t.name || '?').slice(0, 1))}</span>`; };
function rTools() {
  $('#tl-edit').textContent = tlEdit ? '完成' : '編輯';
  $('#tl-hint').textContent = tlEdit ? '點一下修改名稱、網址、圖示，或刪除。' : '點一下直接打開。按「編輯」可以修改、換圖示或新增捷徑。';
  const ts = [...S.tools].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  $('#tl-list').innerHTML = ts.length ? ts.map(t => { const u = safeUrl(t.url), inner = icoHtml(t) + `<span class="nm">${esc(t.name)}</span>`;
    return tlEdit || !(u || t.url === 'nb:pw') ? `<button class="nb-sc ${tlEdit ? 'ed' : ''}" data-tool="${esc(t.id)}">${inner}</button>` : `<button class="nb-sc" data-open="${esc(t.id)}">${inner}</button>`; }).join('')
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
function editSpend(it, pre) {
  const isNew = !it; it = it ? {...it} : {id: uid(), date: today(), cat: guessCat(), item: '', amount: '', note: '', source: '手動', ...(pre || {})};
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
function cropIcon(file, done, round) {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const V = Math.min(260, innerWidth - 80), base = Math.max(V / img.width, V / img.height);
    let z = 1, x = 0, y = 0;
    const ov = document.createElement('div'); ov.className = 'sheet show nb-cropov';
    ov.innerHTML = `<div class="panel col" style="gap:14px;align-items:center"><div class="row" style="width:100%"><h2 style="margin:0">選擇顯示範圍</h2><button class="link" data-x="0">取消</button></div>
      <span class="note">拖曳移動，滑桿放大縮小。${round ? '圓圈內就是頭像的樣子。' : '圓角方框內就是圖示的樣子。'}</span>
      <div class="nb-crop${round ? ' round' : ''}" style="width:${V}px;height:${V}px"><img alt="" src="${url}" draggable="false"></div>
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

// ---------- 交割提醒（讀韭菜紀錄自己記的交易，只讀不寫）----------
let ST = (() => { try { return JSON.parse(localStorage.getItem('nbSt') || 'null'); } catch (e) { return null; } })();
async function loadSettle() {
  try { const r = await NB.loadStock(); ST = r ? {trades: r.trades.filter(t => t.d >= iso(new Date(Date.now() - 20 * 864e5)))} : null; try { localStorage.setItem('nbSt', JSON.stringify(ST)); } catch (e) {} render(); }
  catch (e) { /* 讀不到就先用上次的 */ }
}
function addBiz(k, n) { const d = parse(k); while (n > 0) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w && w < 6) n--; } return iso(d); }
function settles() {   // 成交日＋2 個營業日交割（遇國定假日實際會再往後順延）
  if (!ST || !ST.trades) return [];
  const map = {};
  ST.trades.filter(t => /買進|賣出|融資|融券/.test(t.item)).forEach(t => {
    const k = addBiz(t.d, 2); if (k < today()) return;
    const g = map[k] || (map[k] = {date: k, items: [], pay: 0, recv: 0});
    const amt = Math.abs(t.net || t.gross || t.units * t.price);
    if (/賣出|融券賣出/.test(t.item)) g.recv += amt; else g.pay += amt;
    g.items.push(t);
  });
  return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
}
const settleOn = k => settles().find(g => g.date === k) || null;
function settleRow(g) {
  const net = g.recv - g.pay, d = parse(g.date), dd = diff(g.date);
  const names = [...new Set(g.items.map(t => (t.name || '').replace(/（.*）$/, '') + (/賣/.test(t.item) ? '賣' : '買')))].join('、');
  const accts = [...new Set(g.items.map(t => t.acct))].join('、');
  return `<div class="item nb-st"><div class="nb-dt"><b>${d.getDate()}</b><span>${dd === 0 ? '今天' : dd === 1 ? '明天' : (d.getMonth() + 1) + '月・週' + WK[d.getDay()]}</span></div>
  <div class="col" style="gap:4px;min-width:0"><b class="nb-ti">交割${net < 0 ? '應付' : '應收'} <span style="color:${net < 0 ? 'var(--dn)' : 'var(--up)'}">${money(Math.abs(net))}</span></b>
  <div class="nb-meta">${tag('股票', col('股票'))}<span class="nb-one">${esc(names)}</span></div><span class="lbl">${esc(accts)}${g.pay && g.recv ? `・付 ${money(g.pay)}／收 ${money(g.recv)}` : ''}</span></div></div>`;
}
function renderSettle(show) {
  const el = $('#st-card'), gs = settles().filter(g => diff(g.date) <= 5);
  if (!show || !gs.length) { el.style.display = 'none'; return; }
  el.style.display = '';
  const soon = gs.find(g => diff(g.date) <= 1 && g.pay > g.recv);
  const tip = $('#st-tip');
  tip.style.display = soon ? '' : 'none';
  tip.textContent = soon ? `${diff(soon.date) === 0 ? '今天' : '明天'}要扣款 ${money(soon.pay - soon.recv)}，請確認交割戶餘額是否足夠。` : '';
  $('#st-body').innerHTML = gs.map(settleRow).join('');
}

// ---------- 全站搜尋（最近搜尋的彈出清單照韭菜紀錄：從搜尋框裡長出來）----------
const RQK = 'nbRecentQ';
const CLOCK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" style="flex-shrink:0;opacity:.6"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
function recentGet() { try { return JSON.parse(localStorage.getItem(RQK) || '[]'); } catch (e) { return []; } }
function recentAdd(v) { v = String(v || '').trim(); if (!v) return; const a = recentGet().filter(x => x !== v); a.unshift(v); try { localStorage.setItem(RQK, JSON.stringify(a.slice(0, 8))); } catch (e) {} }
let pickEl = null;
function closePick() { if (!pickEl) return; const el = pickEl; pickEl = null; if (el._lg) el._lg.close(); else el.remove(); }
function showPick(input, html, onPick) {
  const anchor = input.closest('label.search'), g = searchGlass(anchor);
  let el = pickEl && pickEl._in === input ? pickEl : null;
  if (!el) {
    closePick();
    el = pickEl = document.createElement('div'); el.className = 'pick' + (g ? ' lgpick' : ''); el._in = input;
    el.innerHTML = '<div class="pick-l" role="listbox" data-glass-list></div>';
    el.style.position = 'absolute';
    document.body.appendChild(el);
    if (g) el._lg = g;
  }
  el._place = () => {
    const r = (g ? anchor : input).getBoundingClientRect();
    if (g) el.style.width = r.width + 'px';
    el.style.left = (scrollX + (g ? r.left : Math.max(8, Math.min(r.left, innerWidth - 328)))) + 'px'; el.style.top = (scrollY + r.bottom + (g ? 10 : 6)) + 'px';
    return r;
  };
  el._place();
  const list = el.querySelector('.pick-l');
  list.innerHTML = html;
  list.querySelectorAll('[data-glass-item]').forEach((x, k) => x.style.setProperty('--glass-i', k));
  list.querySelectorAll('button').forEach(btn => { btn.addEventListener('mousedown', e => e.preventDefault()); btn.onclick = () => onPick(btn); });
  if (g && !el.hasAttribute('data-open')) g.open(el);
}
function searchRecent() {
  const q = $('#gq');
  if (document.activeElement !== q || q.value.trim()) { if (pickEl && pickEl._in === q) closePick(); return; }
  const a = recentGet(); let i = 0, h = '';
  const sug = ['繳交', '考試', '午餐', '交割'].filter(x => !a.includes(x));
  if (a.length) { h += '<div class="pick-h"><span>最近搜尋</span><button type="button" class="pick-x" data-clr data-glass-item style="--glass-i:0">清除</button></div>';
    a.forEach(x => { h += `<button data-t="${esc(x)}" data-glass-item style="--glass-i:${++i}">${CLOCK}<span class="n">${esc(x)}</span></button>`; }); }
  if (sug.length) { h += '<div class="pick-h"><span>試試看</span></div>'; sug.slice(0, a.length ? 2 : 4).forEach(x => { h += `<button data-t="${esc(x)}" data-glass-item style="--glass-i:${++i}"><span class="n">${esc(x)}</span></button>`; }); }
  showPick(q, h, btn => {
    if (btn.hasAttribute('data-clr')) { try { localStorage.removeItem(RQK); } catch (e) {} searchRecent(); return; }
    q.value = btn.dataset.t; recentAdd(q.value); closePick(); runSearch(); q.blur();
  });
}
function runSearch() {
  const raw = $('#gq').value.trim(), w = raw.toLowerCase(), has = (...a) => a.join(' ').toLowerCase().includes(w);
  const on = !!w; $('#gq-res').style.display = on ? '' : 'none'; $('#td-stack').style.display = on ? 'none' : '';
  if (!w) { $('#gq-res').innerHTML = ''; return; }
  const g = [
    ['交割', /交割|股票/.test(raw) ? settles().map(settleRow) : []],
    ['行程', S.events.filter(e => has(e.title, e.course, e.note, e.type)).sort(byDate).map(e => evRow(e))],
    ['待辦', S.todos.filter(t => has(t.title, t.note)).sort(todoSort).map(todoRow)],
    ['筆記', S.notes.filter(n => has(n.title, n.body, n.course, (n.tags || []).join(' '))).map(noteRow)],
    ['記帳', S.spend.filter(x => has(x.item, x.cat, x.note)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map(spRow)],
    ['捷徑', S.tools.filter(t => has(t.name, t.desc, t.url)).map(t => { const u = safeUrl(t.url); return u ? `<a class="item row nb-a" style="justify-content:space-between;color:var(--tx)" href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(t.name)}</b><span class="lbl">打開</span></a>` : ''; }).filter(Boolean)]
  ].filter(x => x[1].length);
  $('#gq-res').innerHTML = g.length ? g.map(([n, a]) => `<span class="sec">${n}（${a.length}）</span><div class="list">${a.join('')}</div>`).join('') : empty('找不到「' + esc(raw) + '」', '換個關鍵字試試看。');
  relayout();
}
function openSearch() {   // 直接在今天頁上方展開搜尋框，不換頁
  if (current !== 'today') show('today', true);
  const r = $('#td-srch');
  if (r.style.display !== 'none') { closeSearch(); return; }
  r.style.display = ''; $('#gq').value = ''; runSearch();
  $('#gq').focus();   // 要在點擊當下 focus，iPhone 才會跳出鍵盤
  r.animate && r.animate([{opacity: 0, transform: 'translateY(-8px) scale(.97)'}, {opacity: 1, transform: 'none'}], {duration: 260, easing: 'cubic-bezier(.3,.9,.3,1)'});
}
function closeSearch() {
  if (typeof closePick === 'function') try { closePick(); } catch (e) {}
  $('#gq').value = ''; $('#gq').blur(); runSearch(); $('#td-srch').style.display = 'none';
}
$('#gq-x').onclick = closeSearch;
$('#gq').addEventListener('focus', () => setTimeout(searchRecent, 30));
$('#gq').addEventListener('input', () => { runSearch(); searchRecent(); });
$('#gq').addEventListener('keydown', e => { if (e.key === 'Enter') { recentAdd($('#gq').value); $('#gq').blur(); } });
$('#gq').addEventListener('blur', () => { recentAdd($('#gq').value); setTimeout(() => { if (pickEl && pickEl._in === $('#gq') && document.activeElement !== $('#gq')) closePick(); }, 150); });
document.addEventListener('scroll', e => { if (pickEl && !pickEl.contains(e.target) && pickEl._place) pickEl._place(); }, true);
$('#gq-res').addEventListener('click', e => {
  const t = e.target, f = (a, k, fn) => { const el = t.closest('[' + a + ']'); if (!el) return false; const x = S[k].find(y => y.id === el.getAttribute(a)); if (x) fn(x); return true; };
  if (t.closest('[data-done],[data-tdone]')) { const dn = t.closest('[data-done]'), td = t.closest('[data-tdone]');
    if (dn) { const x = S.events.find(y => y.id === dn.dataset.done); if (x) save('events', {...x, done: !x.done}); }
    if (td) { const x = S.todos.find(y => y.id === td.dataset.tdone); if (x) save('todos', {...x, done: !x.done}); }
    setTimeout(runSearch, 50); return; }
  f('data-ev', 'events', showEvent) || f('data-todo', 'todos', x => edit('todos', x)) || f('data-note', 'notes', showNote) || f('data-sp', 'spend', editSpend);
});

// ---------- 側邊欄（照韭菜紀錄）----------
function openDrawer() {
  renderMe();
  $('#dr-count').textContent = `${S.events.length + S.todos.length + S.notes.length + S.spend.length} 筆`;
  $('#dr-themev').textContent = (zqTheme.byId(window.ZQ_THEME) || {}).name || '';
  $('#dr-ver').textContent = 'v' + APP_VERSION;
  document.body.style.setProperty('--dw', $('#drawer .dp').offsetWidth + 'px'); document.body.classList.add('nb-dopen');
  $('#drawer').classList.add('show'); $('#drawer').setAttribute('aria-hidden', 'false'); setTimeout(() => $('#dr-x').classList.add('open'), 120);
}
function closeDrawer() { document.body.classList.remove('nb-dopen'); $('#drawer').classList.remove('show'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#dr-x').classList.remove('open'); }
$('#dr-x').onclick = closeDrawer;
$('#drawer .who').addEventListener('click', e => { if (e.target.closest('#dr-x')) return; closeDrawer(); setTimeout(editMe, 200); }); $('#dr-bg').onclick = closeDrawer;
const drGo = fn => () => { closeDrawer(); setTimeout(fn, 180); };
$('#dr-sheet').onclick = () => { const u = NB.fileUrl(); if (u) window.open(u, '_blank'); };
$('#dr-refresh').onclick = drGo(() => { loadWx(true); refresh(true); });
$('#dr-out').onclick = () => { NB.signOut(); location.reload(); };
$('#dr-clrq').onclick = () => { try { localStorage.removeItem(RQK); } catch (e) {} toast('已清除最近搜尋', 1400); };
$('#dr-export').onclick = drGo(async () => {
  const rows = [['日期', '類別', '項目', '金額', '備註']].concat([...S.spend].sort((a, b) => a.date.localeCompare(b.date)).map(x => [x.date, x.cat, x.item, x.amount, x.note]));
  const csv = rows.map(r => r.map(v => /[",\n]/.test(String(v ?? '')) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v ?? '')).join(',')).join('\n');
  try { const blob = new Blob(['﻿' + csv], {type: 'text/csv'}), f = new File([blob], '記帳.csv', {type: 'text/csv'});
    if (navigator.canShare && navigator.canShare({files: [f]})) { await navigator.share({files: [f], title: '記帳'}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '記帳.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) { if (e && e.name === 'AbortError') return; try { await navigator.clipboard.writeText(csv); toast('已複製記帳 CSV'); } catch (x) { toast('匯出失敗'); } }
});
$('#dr-stats').onclick = drGo(() => {
  const m = today().slice(0, 7);
  openSheet(`<h2 style="margin:0">資料統計</h2><div class="card col" style="gap:10px">${[['行程', S.events.length], ['待辦（未完成／全部）', S.todos.filter(t => !t.done).length + ' / ' + S.todos.length], ['筆記', S.notes.length], ['記帳', S.spend.length + ' 筆'], ['本月支出', money(S.spend.filter(x => (x.date || '').slice(0, 7) === m).reduce((a, x) => a + x.amount, 0))], ['捷徑', S.tools.length], ['韭菜紀錄近 20 天交易', ST && ST.trades ? ST.trades.length + ' 筆' : '讀不到']].map(([k, v]) => `<div class="row"><span class="lbl" style="font-size:14px">${k}</span><b>${v}</b></div>`).join('')}</div>`);
});
$('#dr-theme').onclick = drGo(() => { rTheme(); openPage('theme'); });
$('#dr-home').onclick = drGo(() => { rHome(); openPage('home'); });
$('#dr-pet').onclick = drGo(() => { rPet(); openPage('pet'); });
function rPet() {
  const cur = petId();
  $('#pet-list').innerHTML = Object.entries(PETS).map(([id, P]) => `<button class="nb-petc ${cur === id ? 'on' : ''}" data-pid="${id}"><span class="nb-petpv">${petSvg(id, 64)}</span><span class="col" style="gap:3px;min-width:0;flex:1;text-align:left"><b>${esc(P.name)}</b><span class="lbl">${esc(P.desc)}</span></span><span class="rd"></span></button>`).join('')
    + `<button class="nb-petc ${cur === 'none' ? 'on' : ''}" data-pid="none"><span class="nb-petpv" style="font-size:26px">🙈</span><span class="col" style="gap:3px;flex:1;text-align:left"><b>先不要</b><span class="lbl">今天頁不顯示小角色</span></span><span class="rd"></span></button>`;
}
$('#pet-list').addEventListener('click', async e => {
  const b = e.target.closest('[data-pid]'); if (!b) return;
  const id = b.dataset.pid; if (id === petId()) return;
  b.querySelector('.nb-petpv svg') && b.querySelector('.nb-petpv').animate([{transform: 'translateY(0)'}, {transform: 'translateY(-14px)'}, {transform: 'translateY(0)'}], {duration: 420, easing: 'cubic-bezier(.3,1.5,.5,1)'});
  await save('prefs', {id: 'pet', value: id}); rPet(); toast(id === 'none' ? '小角色先休息囉' : `換成「${PETS[id].name}」了`, 1400);
});
$('#dr-log').onclick = drGo(() => { $('#log-list').innerHTML = CHANGELOG.map(([v, d, a]) => `<div class="card col" style="gap:6px"><div class="row"><b>v${v}</b><span class="lbl">${d}</span></div>${a.map(x => `<span class="note" style="font-size:14px;color:var(--tx)">・${esc(x)}</span>`).join('')}</div>`).join(''); openPage('log'); });
function rTheme() {
  const mode = zqTheme.mode(), cur = window.ZQ_THEME;
  const it = (id, name, desc, on) => `<button class="ac ${on ? 'on' : ''}" data-th="${id}" style="height:auto;padding:10px"><span class="rd"></span><span class="col" style="gap:2px;align-items:flex-start;text-align:left"><b>${esc(name)}</b><span class="lbl">${esc(desc)}</span></span></button>`;
  $('#th-list').innerHTML = it('system', '跟隨系統', '深色模式／淺色模式跟著手機設定', mode === 'system') + zqTheme.list.map(t => it(t.id, t.name, t.desc, mode === 'fixed' && cur === t.id)).join('');
}
$('#th-list').addEventListener('click', e => { const b = e.target.closest('[data-th]'); if (!b) return; const id = b.dataset.th; id === 'system' ? zqTheme.set({mode: 'system'}) : zqTheme.set({mode: 'fixed', theme: id}); rTheme(); render(); relayout(); });
function rHome() {
  const o = homeSet(), ord = homeOrder(), nm = k => HOME.find(h => h[0] === k)[1];
  $('#hs-form').innerHTML = ord.map((k, i) => `<div class="nb-hs" data-k="${k}"><span class="nb-hsn">${nm(k)}</span>
    <button class="nb-mv" data-mv="-1" aria-label="往上移" ${i === 0 ? 'disabled' : ''}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg></button>
    <button class="nb-mv" data-mv="1" aria-label="往下移" ${i === ord.length - 1 ? 'disabled' : ''}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
    <span class="sw"><input type="checkbox" data-hs="${k}" role="switch" aria-label="${nm(k)}" ${o[k] ? 'checked' : ''}><span></span></span></div>`).join('');
}
$('#hs-form').addEventListener('change', e => { const k = e.target.dataset.hs; if (!k) return; const o = homeSet(); o[k] = e.target.checked; try { localStorage.setItem('nbHome', JSON.stringify(o)); } catch (x) {} render(); });
$('#hs-form').addEventListener('click', e => {
  const b = e.target.closest('[data-mv]'); if (!b) return;
  e.preventDefault();
  const k = b.closest('[data-k]').dataset.k, a = homeOrder(), i = a.indexOf(k), j = i + (+b.dataset.mv);
  if (j < 0 || j >= a.length) return;
  const rows = $$('#hs-form .nb-hs'), r0 = rows.map(r => r.getBoundingClientRect().top);
  [a[i], a[j]] = [a[j], a[i]];
  try { localStorage.setItem('nbHomeOrder', JSON.stringify(a)); } catch (x) {}
  rHome();
  $$('#hs-form .nb-hs').forEach(r => {   // 換位置的那兩列滑過去
    const was = rows.findIndex(x => x.dataset.k === r.dataset.k), dy = r0[was] - r.getBoundingClientRect().top;
    if (dy && r.animate) r.animate([{transform: `translateY(${dy}px)`}, {transform: 'none'}], {duration: 280, easing: 'cubic-bezier(.3,.9,.3,1)'});
  });
  render();
});
const CHANGELOG = [
  ['2.2.2', '2026-12-11 18:20', ['今天頁標題改成一行的提醒或問候（天氣卡已經提醒下雨就不重複），日期那行也不換行', '問候語每次都會換，不會連續出現同一句']],
  ['2.2.1', '2026-12-11 18:05', ['點開鍵盤時畫面不再自動放大，也不能雙指縮放', '快速記錄改用 iPhone 鍵盤的聽寫（App 模式下網頁語音辨識收不到聲音）']],
  ['2.2.0', '2026-12-11 18:30', ['工具箱的網站在 App 裡全螢幕打開，不再跳出瀏覽器畫面（左上角關閉，或從左邊緣往右滑返回）', '帳密整理工具搬進 App，點開直接用', 'Google 試算表的捷徑會直接跳到 Google 試算表 App', '今天頁右上角新增麥克風「快速記錄」：說或打一句話，自動分成記帳／行程／待辦／筆記／鬧鐘，並顯示分了幾句', '鬧鐘：透過 iPhone 捷徑在時鐘 App 建立真的鬧鐘', '小角色說話不再重複，會依時段和天氣說不同的話', '上午 10 點以後不再提醒當天的交割']],
  ['2.1.0', '2026-12-11 03:10', ['新增小角色「書包狐」：照書包上的狐狸娃娃做的']],
  ['2.0.0', '2026-12-11 03:00', ['新增小角色設定：糰糰、呼嚕熊、跳跳狐、麻吉，隨心情換（側邊欄 → 小角色）；每隻走路速度、出門頻率、說的話都不同']],
  ['1.9.0', '2026-12-11 02:40', ['今天頁的問候會依天氣、考試、待辦和時間變化', '今日花費卡加上「午餐／晚餐／飲品」快速記帳，點了再填金額', '新增小角色「糰糰」在今天頁自由走動，會依天氣換裝、提醒還沒記帳或還沒做完的事，點牠會說話、可以拖著走', '修正天氣卡逐時預報被雲層蓋住']],
  ['1.8.0', '2026-12-11 02:10', ['筆記改成像備忘錄：只列標題，點一下從下方彈出完整內容，再點標題收回']],
  ['1.7.0', '2026-12-11 01:50', ['「Claude 摘要」改名「Claude AI 摘要」，卡片上顯示彙整時間', '每天早上 8 點（週六除外）Claude 在雲端自動彙整學校信箱和玩課雲通知信，只看上次之後的新資料，電腦不用開', '右上角重整改成「請 Claude 現在彙整」']],
  ['1.6.0', '2026-12-10 22:50', ['左上角改成選單按鈕，側邊欄打開時畫面跟著往右推（照韭菜紀錄）', '修正主畫面模式導航列被下方黑邊切掉（根本原因：iOS 26 固定定位容器的高度 bug，改用螢幕實際高度撐滿）', '主題頁的選項顯示修正', '今天頁上方搜尋直接在原頁展開，不再跳頁', '今天頁從左邊緣往右滑叫出側邊欄；其他頁從左邊緣往右滑返回上一頁', '交割應付改綠字、應收改紅字；扣款提醒移到交割提醒標題下方', '今天頁顯示可以調整區塊順序', '側邊欄點頭像可以自訂頭像和名字']],
  ['1.5.0', '2026-12-10 22:30', ['預設主題改成暮色天空（側邊欄可換）', '今天頁的天氣有動畫：晴天、多雲、下雨、雷雨、霧、夜晚星空', '交割提醒：讀韭菜紀錄自己記的買賣，成交日＋2 個營業日顯示在今天頁和行事曆', '全站搜尋改成獨立頁，點搜尋框會從框裡長出「最近搜尋」', '新增側邊欄：資料試算表、重新整理、匯出記帳、資料統計、主題、今天頁顯示、更新紀錄', '修正主畫面模式導航列被下方黑邊擋住（需重新加入主畫面）']],
  ['1.4.0', '2026-12-10 21:40', ['今天頁：天氣、Claude 摘要、今日花費、今天的待辦', '新增記帳本', '捷徑可上傳照片當圖示', '行事曆加上本週時間軸與接下來三週']],
  ['1.3.0', '2026-12-10 21:15', ['本週時間軸、全部搜尋、工具箱改成捷徑格']],
  ['1.2.0', '2026-12-10 21:00', ['重要且有期限的行程自動加入待辦']],
  ['1.1.0', '2026-12-10 20:50', ['介面改用韭菜紀錄的樣式與液態玻璃，新增待辦']],
  ['1.0.0', '2026-12-10 20:40', ['第一版：行事曆、筆記、工具箱']]
];

// ---------- 事件 ----------
document.addEventListener('click', ev => {
  const t = ev.target;
  if (t.closest('#sheet')) return;
  const dn = t.closest('[data-done]'); if (dn) { const e = S.events.find(x => x.id === dn.dataset.done); if (e) save('events', {...e, done: !e.done}); return; }
  const td = t.closest('[data-tdone]'); if (td) { const x = S.todos.find(y => y.id === td.dataset.tdone); if (x) save('todos', {...x, done: !x.done}); return; }
  const r = t.closest('[data-ev]'); if (r) { const e = S.events.find(x => x.id === r.dataset.ev); if (e) showEvent(e); return; }
  const tr = t.closest('[data-todo]'); if (tr) { const x = S.todos.find(y => y.id === tr.dataset.todo); if (x) edit('todos', x); return; }
  const na = t.closest('[data-nacc]'); if (na) { noteToggle(na.dataset.nacc); return; }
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
$('#btn-me').onclick = () => openDrawer();
$('#btn-search').onclick = openSearch;
$('#br-full').onclick = openBrief;
$('#br-card').addEventListener('click', e => { if (!e.target.closest('button')) openBrief(); });
window.zqOnTheme = () => { wxSceneKind = ''; renderWx(); };
$('#sp-open').onclick = () => { smonth = parse(today()); smonth.setDate(1); rSpend(); openPage('spend'); };
$('#sp-add').onclick = () => editSpend();
const QUICK = {'午餐': {cat: '三餐', item: '午餐'}, '晚餐': {cat: '三餐', item: '晚餐'}, '飲品': {cat: '飲料', item: '飲品'}};
$('#sp-quick').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) editSpend(null, QUICK[b.dataset.q]); });
$('#spx-add').onclick = () => editSpend();
$('#tl-edit').onclick = () => { tlEdit = !tlEdit; rTools(); };
// 重整＝請 Claude 現在手動彙整（平常只在每天早上 8 點的排程彙整；App 打開時只是讀最新資料）
const NB_TRIG = 'trig_01YDZgnHZrgtUVL1c4C2a1N2';
$('#btn-refresh').onclick = () => {
  openSheet(`<h2 style="margin:0">請 Claude 現在彙整？</h2>
    <span class="note">會打開 Claude，按送出後 Claude 會讀學校信箱和玩課雲通知信（只看上次之後的新資料），更新行程並重寫今天的 Claude AI 摘要。完成後回到這裡就會看到。全部在雲端執行，電腦不用開。</span>
    <button class="primary" id="rq-go">打開 Claude 請它彙整</button><button class="ghost" id="rq-load">只重新讀取資料</button>`);
  $('#rq-go').onclick = () => {
    const q = `請立刻執行我的排程任務「記事本每日彙整」（${NB_TRIG}），做一次手動彙整，完成後跟我說結果。`;
    closeSheet(); window.open('https://claude.ai/new?q=' + encodeURIComponent(q), '_blank');
  };
  $('#rq-load').onclick = () => { closeSheet(); loadWx(true); refresh(true); };
};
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
  try { S = norm(await NB.loadAll()); renderMe(); render(); relayout(); if (say) toast('已更新', 1200); loadSettle(); await autoTodos(); }
  catch (e) { toast('讀取失敗：' + e.message); }
  finally { loading = false; b.classList.remove('spin'); }
}
function showLogin(msg) { document.body.classList.add('nb-out'); $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-login')); $('#login-msg').textContent = msg || ''; }
(async () => {
  const back = NB.takeRedirect();
  if (back && back.error && !back.silent) return showLogin(back.error === 'access_denied' ? '已取消登入' : '登入失敗：' + back.error);
  if (!NB.signedIn()) return showLogin();
  S = norm(NB.cached()); show('today', false); renderMe(); loadWx();
  try {
    ME = await NB.me();
    if (!NB.allowed(ME.email)) { NB.signOut(); return showLogin('這個記事本只開放給本人使用（' + ME.email + ' 不在名單內）'); }
    $('#dr-status').textContent = ME.email || '已連線到 Google 試算表';
    renderMe();
    await refresh();
  } catch (e) { toast(e.message); }
})();

// ---------- 左邊緣往右滑：今天頁叫出側邊欄，其他頁返回上一頁（像 App 一樣）----------
const tabHist = [];
const _show = show;
show = function (v, animate, fromBack) { if (!fromBack && current && current !== v) { tabHist.push(current); if (tabHist.length > 20) tabHist.shift(); } _show(v, animate); };
(function () {
  const EDGE = 26;
  let g = null;
  const W = () => innerWidth;
  function target() {
    if ($('#sheet').classList.contains('show') || $('.nb-cropov') || $('#drawer').classList.contains('show')) return null;
    if (pageCur) return {k: 'page', el: $('#pg-' + pageCur)};
    if (current === 'today') return {k: 'drawer', el: $('#drawer .dp')};
    return {k: 'tab', el: $('#v-' + current)};
  }
  document.addEventListener('touchstart', e => {
    const t = e.touches[0]; g = null;
    if (e.touches.length !== 1 || t.clientX > EDGE || e.target.closest('#tabbar')) return;
    const tg = target(); if (!tg || !tg.el) return;
    g = {...tg, x0: t.clientX, y0: t.clientY, t0: Date.now(), on: false, dx: 0};
  }, {passive: true});
  document.addEventListener('touchmove', e => {
    if (!g) return;
    const t = e.touches[0], dx = t.clientX - g.x0, dy = t.clientY - g.y0;
    if (!g.on) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { g = null; return; }
      if (dx < 8) return;
      g.on = true; g.el.style.transition = 'none';
      if (g.k === 'drawer') { $('#drawer').classList.add('show'); $('#drawer .bg').style.transition = 'none'; g.v = $('#v-today'); g.v.style.transition = 'none'; }
      if (g.k === 'page') { g.u = $('#v-' + current); g.u.style.transition = 'none'; }
    }
    e.preventDefault();
    g.dx = Math.max(0, dx);
    if (g.k === 'drawer') { const w = g.el.offsetWidth, p = Math.min(1, g.dx / w); g.el.style.transform = `translateX(${(p - 1) * 102}%)`; $('#drawer .bg').style.opacity = p; g.v.style.transform = `translateX(${Math.min(w, g.dx)}px)`; }
    else if (g.k === 'page') { const p = Math.min(1, g.dx / W()); g.el.style.transform = `translateX(${g.dx}px)`; g.u.style.transform = `translateX(${-.3 * W() * (1 - p)}px)`; }
    else g.el.style.transform = `translateX(${g.dx * .35}px)`;
  }, {passive: false});
  function end() {
    if (!g) return;
    const s0 = g; g = null;
    if (!s0.on) return;
    const v = s0.dx / Math.max(1, Date.now() - s0.t0), go = s0.dx > W() * .3 || v > .5;
    const ease = 'transform .34s cubic-bezier(.32,.72,0,1)';
    s0.el.style.transition = ease;
    if (s0.k === 'drawer') {
      $('#drawer .bg').style.transition = ''; $('#drawer .bg').style.opacity = '';
      s0.el.style.transform = ''; s0.v.style.transition = ''; s0.v.style.transform = '';
      if (go) { $('#drawer').classList.remove('show'); openDrawer(); } else $('#drawer').classList.remove('show');
      setTimeout(() => { s0.el.style.transition = ''; }, 320);
    } else if (s0.k === 'page') {
      s0.el.style.transform = go ? 'translateX(100%)' : ''; s0.u.style.transition = ease; s0.u.style.transform = go ? '' : `translateX(${-.3 * W()}px)`;
      setTimeout(() => { s0.el.style.transition = ''; s0.el.style.transform = ''; s0.u.style.transition = ''; s0.u.style.transform = ''; if (go) closePage(); }, 340);
    } else {
      s0.el.style.transform = '';
      setTimeout(() => { s0.el.style.transition = ''; }, 300);
      if (go) { let p = tabHist.pop(); while (p === current && tabHist.length) p = tabHist.pop(); show(p && p !== current ? p : 'today', true, true); }
    }
  }
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', end);
})();

// ---------- 情境：問候語下方那一行、小角色要說的話 ----------
function ctxMsgs() {
  const h = new Date().getHours(), t = today(), tm = iso(new Date(Date.now() + 864e5)), out = [];
  const exT = S.events.filter(e => !e.done && e.type === '考試' && e.date === t), exM = S.events.filter(e => !e.done && e.type === '考試' && e.date === tm);
  const dueT = S.todos.filter(x => !x.done && x.due && x.due <= t);
  const spT = S.spend.filter(x => x.date === t).length;
  const w = wxData && wxData.daily ? wxData : null, rain = w ? w.daily.precipitation_probability_max[0] : 0;
  const kind = w && w.current ? wxKind(w.current.weather_code, h < 6 || h >= 18) : '';
  let st = null; try { st = settleOn(t); } catch (e) {}
  if (h >= 23 || h < 5) out.push({t: '夜深了，該睡了 💤', k: 'night'});
  if (exT.length) out.push({t: `今天要考${exT[0].course || exT[0].title}，加油！💪`, k: 'exam'});
  else if (exM.length && h >= 15) out.push({t: `明天考${exM[0].course || exM[0].title}，今晚複習一下吧 📖`, k: 'exam'});
  if (st && st.pay > st.recv) out.push({t: `今天交割要扣 ${money(st.pay - st.recv)}，確認一下餘額 💰`, k: 'settle'});
  if (h >= 20 && !spT) out.push({t: '今天還沒記帳喔，吃了什麼？🍱', k: 'spend', act: () => editSpend()});
  if (h >= 20 && dueT.length) out.push({t: `今天還有 ${dueT.length} 件待辦沒做完 📝`, k: 'todo', act: () => show('todo', true)});
  if (h >= 5 && h < 20 && (kind === 'rain' || kind === 'storm' || rain >= 50)) out.push({t: '今天會下雨，出門記得帶傘 ☔', k: 'rain'});
  if (h < 12 && dueT.length && h >= 5) out.push({t: `今天有 ${dueT.length} 件待辦到期 📝`, k: 'todo', act: () => show('todo', true)});
  return out;
}
// 標題那一行：有重要的事就寫提醒，天氣卡已經講過的（下雨）不重複；沒事就問候或關心
function renderCtx() {
  const HELLO = {
  late: ['夜深了，早點休息', '該睡了，明天見 🌙', '今天辛苦了，晚安', '別熬夜太晚喔'],
  morning: ['早安，今天也加油 ☀️', '早安！吃早餐了嗎？', '新的一天，慢慢來', '早安，先喝杯水吧'],
  noon: ['午安，記得吃午餐 🍱', '中午了，休息一下', '午安，下午也加油'],
  afternoon: ['下午好，記得喝水 💧', '下午了，撐住！', '累了就起來走走', '下午好，伸個懶腰吧'],
  evening: ['晚安，今天辛苦了', '晚上好，晚餐吃了嗎？', '今天過得還好嗎？', '晚上了，放鬆一下吧 🛁']
};
  const h = new Date().getHours(), hs = homeSet();
  const m = ctxMsgs().filter(x => !(x.k === 'rain' && hs.wx))[0];
  let t = m ? m.t : '';
  if (!t) { const pool = HELLO[h < 5 || h >= 23 ? 'late' : h < 11 ? 'morning' : h < 14 ? 'noon' : h < 18 ? 'afternoon' : 'evening']; const left = pool.filter(x => x !== renderCtx.last); t = left[Math.floor(Math.random() * left.length)]; renderCtx.last = t; }
  const el = $('#td-hi'); if (el.textContent !== t) el.textContent = t;
  fitTitle();
}
function fitTitle() {   // 一行放得下：太長就把字縮小，不換行
  const el = $('#td-hi'); if (!el || !el.offsetParent) return;
  let f = 30; el.style.fontSize = f + 'px';
  while (el.scrollWidth > el.clientWidth + 1 && f > 15) { f -= 1; el.style.fontSize = f + 'px'; }
}
addEventListener('resize', () => fitTitle());

// ---------- 小角色「糰糰」（原創）：住在天氣卡的小窩，會出門在今天頁自由走動 ----------
// 小角色（全部原創）。共用：配件（傘、墨鏡、圍巾、睡帽）、眼睛位置 (25,40)/(39,40)
const ACC_TOP = `<g class="p-umb"><path d="M10 22c2-14 42-14 44 0z" fill="#7DB6F9" stroke="#3a4a66" stroke-width="1.6"/><path d="M32 10v28" stroke="#3a4a66" stroke-width="1.8" stroke-linecap="round"/><path d="M10 22c4-3 7-3 11 0 4-3 7-3 11 0 4-3 7-3 11 0 4-3 7-3 11 0" fill="none" stroke="#3a4a66" stroke-width="1.4"/></g><ellipse cx="32" cy="60" rx="15" ry="2.6" fill="rgba(0,0,0,.22)"/>`;
const EYES = (c = '#3b302a') => `<g class="p-eye"><ellipse cx="25" cy="40" rx="2.3" ry="2.8" fill="${c}"/><ellipse cx="39" cy="40" rx="2.3" ry="2.8" fill="${c}"/><circle cx="25.8" cy="39" r=".8" fill="#fff"/><circle cx="39.8" cy="39" r=".8" fill="#fff"/></g><path class="p-zzz" d="M22 41q3 2 6 0M36 41q3 2 6 0" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`;
const ACC_FACE = `<g class="p-sun"><rect x="19" y="36.5" width="11" height="6.5" rx="3" fill="#2b2f3a"/><rect x="34" y="36.5" width="11" height="6.5" rx="3" fill="#2b2f3a"/><path d="M30 39h4" stroke="#2b2f3a" stroke-width="1.6"/></g>
  <g class="p-scarf"><path d="M15 50c10 4 24 4 34 0l-1 4c-10 3-22 3-32 0z" fill="#ff8a7a" stroke="#a84d43" stroke-width="1.1"/><path d="M42 52l4 7-5 1-2-7z" fill="#ff8a7a" stroke="#a84d43" stroke-width="1.1"/></g>
  <g class="p-cap"><path d="M16 30c4-12 26-14 32-2-10-3-22-2-32 2z" fill="#6c7bd9" stroke="#3a4380" stroke-width="1.2"/><path d="M47 28c5 1 7 5 7 9" fill="none" stroke="#3a4380" stroke-width="1.2"/><circle cx="54" cy="38" r="2.6" fill="#fff"/></g>`;
const FEET = (f, s) => `<ellipse class="p-ft" cx="23" cy="57" rx="4.5" ry="2.4" fill="${f}" stroke="${s}" stroke-width="1.4"/><ellipse class="p-ft2" cx="41" cy="57" rx="4.5" ry="2.4" fill="${f}" stroke="${s}" stroke-width="1.4"/>`;
const PETS = {
  mochi: {name: '糰糰', desc: '軟軟的麻糬，頭上長葉子，個性溫和', speed: 70, out: .65,
    lines: ['今天也辛苦了 ✨', '嘿嘿～', '要不要喝口水？💧', '我在巡邏 👀', '摸摸頭 ♡', '記得伸展一下 🙆', '有事都可以記在這裡喔 📒', '你今天很棒！'],
    body: `<path d="M30 20c-1-5 2-9 7-10-1 5-3 8-7 10z" fill="#8fd18a" stroke="#4d7a4a" stroke-width="1.3"/><path d="M31 20c-3-3-7-3-9-1 3 2 6 2 9 1z" fill="#a9df9f" stroke="#4d7a4a" stroke-width="1.2"/>
      <path d="M12 44c0-14 9-24 20-24s20 10 20 24c0 9-8 13-20 13S12 53 12 44z" fill="#fff4e6" stroke="#5b4a3f" stroke-width="1.8"/>${EYES()}
      <ellipse cx="20" cy="46" rx="3.4" ry="2" fill="#ffb3b8" opacity=".75"/><ellipse cx="44" cy="46" rx="3.4" ry="2" fill="#ffb3b8" opacity=".75"/><path d="M30 45q2 2 4 0" fill="none" stroke="#3b302a" stroke-width="1.4" stroke-linecap="round"/>`, feet: FEET('#fff4e6', '#5b4a3f')},
  bear: {name: '呼嚕熊', desc: '圓滾滾的可可熊，抱著小枕頭，最愛打盹', speed: 38, out: .3, lazy: true,
    lines: ['呼……再睡五分鐘 😪', '肚子有點餓了', '今天慢慢來就好', '（抱緊枕頭）', '休息也是很重要的喔', '要不要一起躺一下？', '呼嚕嚕～'],
    body: `<circle cx="17" cy="27" r="6" fill="#9a6a48" stroke="#4f3524" stroke-width="1.6"/><circle cx="47" cy="27" r="6" fill="#9a6a48" stroke="#4f3524" stroke-width="1.6"/><circle cx="17" cy="27" r="2.8" fill="#e8b9a0"/><circle cx="47" cy="27" r="2.8" fill="#e8b9a0"/>
      <path d="M10 45c0-14 10-23 22-23s22 9 22 23c0 9-9 13-22 13S10 54 10 45z" fill="#9a6a48" stroke="#4f3524" stroke-width="1.8"/>
      <ellipse cx="32" cy="51" rx="11" ry="6" fill="#d9a882" opacity=".7"/><ellipse cx="32" cy="45.5" rx="7" ry="4.6" fill="#ecd2bf" stroke="#4f3524" stroke-width="1.1"/><ellipse cx="32" cy="44" rx="2" ry="1.4" fill="#3a2418"/>
      ${EYES('#2a1a10').replace(/ry="2.8"/g, 'ry="1.6"')}<rect x="38" y="49" width="16" height="10" rx="4" fill="#cfe3ff" stroke="#5a6f94" stroke-width="1.2"/><path d="M41 53h10" stroke="#5a6f94" stroke-width="1" stroke-dasharray="2 2"/>`, feet: FEET('#9a6a48', '#4f3524')},
  fox: {name: '跳跳狐', desc: '橘色小狐狸，走路蹦蹦跳跳，晴天尾巴會冒星星', speed: 105, out: .8, hop: true,
    lines: ['出發囉！🦊', '跑一圈回來了～', '今天要做什麼？', '衝衝衝！', '我跳得很高喔', '耶！', '我們一起加油 ✨'],
    body: `<path d="M48 52c10-2 14-12 9-20-2 8-6 11-12 12z" fill="#ff9a4d" stroke="#8a4320" stroke-width="1.5"/><path d="M57 32c-1 4-3 6-6 7 3 1 6-1 7-4z" fill="#fff6ea"/>
      <path d="M15 29l3-12 9 7zM49 29l-3-12-9 7z" fill="#ff9a4d" stroke="#8a4320" stroke-width="1.5" stroke-linejoin="round"/><path d="M18 22l1-3 3 3zM46 22l-1-3-3 3z" fill="#5a2a14"/>
      <path d="M12 44c0-13 9-22 20-22s20 9 20 22c0 9-8 13-20 13S12 53 12 44z" fill="#ff9a4d" stroke="#8a4320" stroke-width="1.8"/>
      <path d="M14 46c4 8 32 8 36 0-4 7-12 10-18 10s-14-3-18-10z" fill="#fff6ea"/><path d="M22 44c3 4 7 5 10 5s7-1 10-5c-2 6-6 8-10 8s-8-2-10-8z" fill="#fff6ea"/>${EYES('#2a160a')}<ellipse cx="32" cy="46" rx="1.8" ry="1.3" fill="#2a160a"/>`, feet: FEET('#5a2a14', '#3a1a0a')},
  bagfox: {name: '書包狐', desc: '書包上掛的那隻小狐狸，頭上還有吊環，長長的腿晃來晃去', speed: 75, out: .7, hop: false,
    lines: ['我一直掛在你書包上喔 🎒', '今天也一起去上課吧', '晃～晃～', '（腳在空中踢踢）', '有我陪你，不怕！', '要帶我出門喔', '書包有沒有帶齊？'],
    body: `<circle cx="32" cy="15" r="3.4" fill="none" stroke="#b8bcc6" stroke-width="1.6"/><path d="M32 18.4v4" stroke="#b8bcc6" stroke-width="1.6"/>
      <path d="M17 50c-7 3-8 10-4 13 3-3 5-7 6-11z" fill="#f07a1f" stroke="#9a4310" stroke-width="1.3"/>
      <path d="M17 31l-1-10 9 5zM47 31l1-10-9 5z" fill="#f07a1f" stroke="#9a4310" stroke-width="1.5" stroke-linejoin="round"/><path d="M18 29l-.5-5.5 4.5 2.8zM46 29l.5-5.5-4.5 2.8z" fill="#8a5a3a"/>
      <ellipse cx="32" cy="38" rx="17" ry="14" fill="#f07a1f" stroke="#9a4310" stroke-width="1.8"/>
      <path d="M17 42c3 8 9 11 15 11s12-3 15-11c-4 4-9 5-15 5s-11-1-15-5z" fill="#fff3dc"/><ellipse cx="32" cy="45" rx="10" ry="7.5" fill="#fff3dc"/>
      <g class="p-eye"><path d="M23 37.5q2.2 1.6 4.4 0M36.6 37.5q2.2 1.6 4.4 0" fill="none" stroke="#2a1a10" stroke-width="1.6" stroke-linecap="round"/></g><path class="p-zzz" d="M23 38.5q2.2-1.4 4.4 0M36.6 38.5q2.2-1.4 4.4 0" fill="none" stroke="#2a1a10" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M29 41.5c1.5-1.2 4.5-1.2 6 0-.6 2-1.8 3-3 3s-2.4-1-3-3z" fill="#1e1a1a"/><path d="M32 44.5v2.5" stroke="#3b2a20" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M21 51c-3 2-5 5-5 8M43 51c3 2 5 5 5 8" fill="none" stroke="#f07a1f" stroke-width="3.6" stroke-linecap="round"/>
      <ellipse cx="32" cy="55.5" rx="7.5" ry="5" fill="#fff3dc" stroke="#9a4310" stroke-width="1.1"/>`,
    feet: `<path class="p-ft" d="M28 59v4" stroke="#f07a1f" stroke-width="4" stroke-linecap="round"/><path class="p-ft2" d="M36 59v4" stroke="#f07a1f" stroke-width="4" stroke-linecap="round"/>`},
  pup: {name: '麻吉', desc: '奶茶色小狗，垂耳朵、尾巴捲捲，最黏人', speed: 80, out: .7,
    lines: ['汪！今天也要陪你 🐾', '摸我摸我～', '我會乖乖看家', '你回來啦！', '（搖尾巴）', '我們去散步好不好？', '有我在喔'],
    body: `<path d="M48 48c6-1 8-5 6-9-1 3-3 4-5 4" fill="none" stroke="#8a5a34" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M12 44c0-14 9-23 20-23s20 9 20 23c0 9-8 13-20 13S12 53 12 44z" fill="#ecc89a" stroke="#6d4a2c" stroke-width="1.8"/>
      <path d="M14 28c-6 2-7 12-3 18 4-2 6-9 7-15z" fill="#a8743f" stroke="#6d4a2c" stroke-width="1.4"/><path d="M50 28c6 2 7 12 3 18-4-2-6-9-7-15z" fill="#a8743f" stroke="#6d4a2c" stroke-width="1.4"/>
      <ellipse cx="32" cy="46" rx="8" ry="5.4" fill="#fbecd6"/>${EYES('#2b1d12')}<ellipse cx="32" cy="44.5" rx="2.2" ry="1.6" fill="#2b1d12"/><path d="M32 46v2M29 48q3 2 6 0" fill="none" stroke="#2b1d12" stroke-width="1.2" stroke-linecap="round"/><ellipse cx="20" cy="46" rx="3" ry="1.8" fill="#ffb3b8" opacity=".6"/><ellipse cx="44" cy="46" rx="3" ry="1.8" fill="#ffb3b8" opacity=".6"/>`, feet: FEET('#ecc89a', '#6d4a2c')}
};
const petSvg = (id, size = 56) => { const P = PETS[id] || PETS.mochi; return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">${ACC_TOP}<g class="p-body">${P.body}${ACC_FACE}${P.feet}</g><g class="p-spark"><path d="M58 30l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#ffe27a"/><path d="M6 24l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#ffe27a"/></g></svg>`; };
const petId = () => { const v = pref('pet'); return v === 'none' ? 'none' : PETS[v] ? v : 'mochi'; };
const PET_IDLE_DEF = PETS.mochi.lines;
function homeHtml(kind, night) {   // 天氣卡中間的小窩：蘑菇屋、草地，跟著天氣變化
  const flowers = [12, 30, 63, 78, 90].map((x, i) => `<i class="hm-fl" style="left:${x}%;--d:${i * .7}s;background:${['#ffb3c7', '#ffe08a', '#b9a6ff', '#ffb3c7', '#9fd8ff'][i]}"></i>`).join('');
  const puddles = kind === 'rain' || kind === 'storm' ? '<i class="hm-pd" style="left:22%"></i><i class="hm-pd" style="left:70%;width:44px"></i>' : '';
  const fly = !night && (kind === 'sun' || kind === 'cloud') ? '<i class="hm-bf">🦋</i>' : '';
  const ff = night ? '<i class="hm-ff" style="left:30%;top:4px"></i><i class="hm-ff" style="left:62%;top:12px;--d:1.3s"></i><i class="hm-ff" style="left:84%;top:2px;--d:2.1s"></i>' : '';
  return `<div class="nb-home ${night ? 'night' : ''}" id="pet-home" aria-hidden="true">${ff}${fly}
    <svg class="hm-house" viewBox="0 0 60 52" width="58" height="50"><path d="M12 26h36v24H12z" fill="#f6e7cf" stroke="#6b5544" stroke-width="1.6"/>
      <path d="M4 28C6 10 54 10 56 28z" fill="#ff8f7a" stroke="#8a4a3e" stroke-width="1.6"/><circle cx="18" cy="20" r="3" fill="#fff"/><circle cx="32" cy="15" r="3.6" fill="#fff"/><circle cx="44" cy="21" r="2.6" fill="#fff"/>
      <path d="M24 50V38a6 6 0 0 1 12 0v12z" fill="#8a6a50" stroke="#5b4436" stroke-width="1.4"/><rect class="hm-win" x="39" y="32" width="6" height="6" rx="1.5" fill="#cfe6ff" stroke="#6b5544" stroke-width="1.2"/></svg>
    <i class="hm-lamp"></i>${flowers}${puddles}<i class="hm-ground"></i><i class="hm-spot" id="pet-spot"></i></div>`;
}
const PET = {x: -99, y: -99, tx: 0, ty: 0, mode: 'home', dir: 1, raf: 0, last: 0, timer: 0, drag: null, said: 0, vis: false};
const petEl = $('#pet'), petI = $('#pet-i'), petB = $('#pet-b');
let petCur = '';
function petApply() { const id = petId(); if (id === petCur) return; petCur = id; if (id !== 'none') petI.innerHTML = petSvg(id); petEl.dataset.pet = id; }
petApply();
function petLook() {
  const c = wxData && wxData.current, h = new Date().getHours(), night = h < 6 || h >= 18;
  const k = c ? wxKind(c.weather_code, night) : '', t = c ? c.temperature_2m : 22;
  petEl.classList.toggle('umb', (k === 'rain' || k === 'storm') && PET.mode !== 'home');
  petEl.classList.toggle('shades', k === 'sun' && !night);
  petEl.classList.toggle('spark', k === 'sun' && !night && petCur === 'fox');
  petEl.classList.toggle('scarf', t < 17);
  petEl.classList.toggle('cap', h >= 22 || h < 6);
  petEl.classList.toggle('sleep', ((h >= 23 || h < 6) || (petCur === 'bear' && Math.random() < .5)) && PET.mode === 'home');
}
function petHome() { const s = $('#pet-spot'); if (!s) return null; const r = s.getBoundingClientRect(); return r.width || r.height ? {x: r.left - 28, y: r.top - 50, r} : null; }
function petCanShow() { petApply(); return petCur !== 'none' && current === 'today' && !pageCur && !document.body.classList.contains('nb-out') && !$('#sheet').classList.contains('show') && !$('#drawer').classList.contains('show') && !$('#td-stack').style.display && $('#wx').style.display !== 'none'; }
function petPlace() { petEl.style.transform = `translate(${PET.x}px,${PET.y}px)`; petI.style.transform = `scaleX(${PET.dir})`; }
function petMove(tx, ty, then) {
  PET.tx = tx; PET.ty = ty; PET.then = then; petEl.classList.add('walk');
  if (!PET.raf) { PET.last = performance.now(); PET.raf = requestAnimationFrame(petStep); }
}
function petStep(now) {
  const dt = Math.min(.05, (now - PET.last) / 1000); PET.last = now;
  if (PET.mode === 'home' && !PET.drag) { const hm = petHome(); if (hm) { PET.tx = hm.x; PET.ty = hm.y; } }
  const dx = PET.tx - PET.x, dy = PET.ty - PET.y, d = Math.hypot(dx, dy), sp = ((PETS[petCur] || PETS.mochi).speed) * dt;
  if (Math.abs(dx) > 2) PET.dir = dx < 0 ? -1 : 1;
  if (d <= sp || PET.drag) { if (!PET.drag) { PET.x = PET.tx; PET.y = PET.ty; } petEl.classList.remove('walk'); petPlace(); PET.raf = 0; const f = PET.then; PET.then = null; if (f) f(); return; }
  PET.x += dx / d * sp; PET.y += dy / d * sp; petPlace();
  PET.raf = requestAnimationFrame(petStep);
}
function petStick() {   // 在家時跟著小窩（頁面捲動也跟著）
  if (PET.mode !== 'home' || PET.raf || PET.drag) return;
  const hm = petHome(); if (!hm) return; PET.x = hm.x; PET.y = hm.y; petPlace();
}
function petPlan() {
  clearTimeout(PET.timer);
  const h = new Date().getHours(), night = h >= 23 || h < 6;
  PET.timer = setTimeout(() => {
    if (!PET.vis || PET.drag) return petPlan();
    const W = innerWidth, H = innerHeight;
    if (PET.mode === 'home') {
      if (night || Math.random() > (PETS[petCur] || PETS.mochi).out) return petPlan();   // 半夜在家睡覺
      PET.mode = 'out'; petLook(); petEl.classList.add('out');
      const n = 1 + Math.floor(Math.random() * 3);
      const go = k => { if (!k) { const hm = petHome(); if (!hm || hm.r.bottom < 0 || hm.r.top > H) return petPlan(); return petMove(hm.x, hm.y, () => { PET.mode = 'home'; petEl.classList.remove('out'); petLook(); petPlan(); }); }
        petMove(16 + Math.random() * (W - 90), 150 + Math.random() * Math.max(60, H - 340), () => setTimeout(() => { if (Math.random() < .35) petSay(); go(k - 1); }, 1200 + Math.random() * 2600)); };
      go(n);
    } else petPlan();
  }, 6000 + Math.random() * 9000);
}
function petSay(force) {
  const ms = ctxMsgs().filter(m => m.k !== 'rain' || PET.mode === 'out');
  let m = ms.length && (force || Math.random() < .6) ? ms[Math.floor(Math.random() * Math.min(2, ms.length))] : {t: (PETS[petCur] || PETS.mochi).lines[Math.floor(Math.random() * (PETS[petCur] || PETS.mochi).lines.length)]};
  if (force === 'first' && ms.length) m = ms[0];
  petB.textContent = m.t; petB._act = m.act || null; petB.classList.toggle('act', !!m.act);
  petB.classList.remove('show'); void petB.offsetWidth; petB.classList.add('show');
  clearTimeout(petB._t); petB._t = setTimeout(() => petB.classList.remove('show'), m.act ? 6000 : 3400);
}
setInterval(() => {   // 看要不要出現
  const v = petCanShow();
  if (v !== PET.vis) {
    PET.vis = v; petEl.classList.toggle('on', v);
    if (v) { petLook(); if (PET.x < -50) { const hm = petHome(); if (hm) { PET.x = hm.x; PET.y = hm.y; petPlace(); } }
      petPlan(); if (Date.now() - PET.said > 6e5) { PET.said = Date.now(); setTimeout(() => PET.vis && petSay('first'), 1400); } }
  }
  if (v) petStick();
}, 250);
$('#v-today').addEventListener('scroll', petStick, {passive: true});
// 點牠：跳一下說話；拖著走
petEl.addEventListener('pointerdown', e => {
  if (e.target.closest('#pet-b')) return;
  e.preventDefault(); PET.drag = {x0: e.clientX, y0: e.clientY, px: PET.x, py: PET.y, moved: false};
  try { petEl.setPointerCapture(e.pointerId); } catch (x) {}
});
petEl.addEventListener('pointermove', e => {
  const g = PET.drag; if (!g) return;
  const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
  if (!g.moved && Math.hypot(dx, dy) < 6) return;
  if (!g.moved) { g.moved = true; petEl.classList.add('held'); if (PET.raf) { cancelAnimationFrame(PET.raf); PET.raf = 0; } PET.then = null; }
  PET.x = g.px + dx; PET.y = g.py + dy; PET.dir = dx < 0 ? -1 : 1; petPlace();
});
function petUp() {
  const g = PET.drag; if (!g) return; PET.drag = null; petEl.classList.remove('held');
  if (!g.moved) { petI.classList.remove('jump'); void petI.offsetWidth; petI.classList.add('jump'); petSay(true); return; }
  const hm = petHome();   // 放回小窩附近就回家
  if (hm && Math.hypot(hm.x - PET.x, hm.y - PET.y) < 60) { PET.mode = 'home'; petEl.classList.remove('out'); petMove(hm.x, hm.y, () => { petLook(); petPlan(); }); return; }
  PET.mode = 'out'; petEl.classList.add('out'); petLook();
  const H = innerHeight; PET.y = Math.max(110, Math.min(H - 190, PET.y)); petPlace();
  petPlan();
}
petEl.addEventListener('pointerup', petUp); petEl.addEventListener('pointercancel', petUp);
petB.addEventListener('click', () => { const f = petB._act; petB.classList.remove('show'); if (f) f(); });

// ================= v2.2 =================
// ---------- 小角色說話不重複：同一句最近說過就跳過，並依時段、天氣多一些話 ----------
const PET_MORE = {
  morning: ['早安～今天也一起加油 ☀️', '吃早餐了嗎？', '早上的空氣好舒服', '先喝杯水醒醒腦 💧', '今天第一件事是什麼？'],
  noon: ['午餐吃什麼好呢 🍱', '吃飽了想睡一下…', '下午也要有精神喔', '中午休息一下吧'],
  afternoon: ['下午茶時間？🧋', '撐住！快放學了', '眼睛累了就看看遠方', '起來走一走吧 🚶'],
  evening: ['今天過得怎麼樣？', '晚餐吃了嗎？🍜', '洗個熱水澡放鬆一下 🛁', '今天的事情都記下來了嗎？', '辛苦一天了 ✨'],
  late: ['好睏…呼…', '明天再做也可以的', '手機看久了眼睛會累喔 😴', '晚安～'],
  rain: ['外面在下雨耶 ☔', '下雨天適合待在家', '雨聲好好聽', '踩水窪好好玩！'],
  sun: ['天氣好好 ☀️', '曬曬太陽好舒服', '記得防曬喔 🧴'],
  cold: ['好冷喔，多穿一件 🧣', '想喝熱熱的東西', '冷到縮成一團了'],
  any: ['嘿嘿～', '你今天很棒！', '摸摸頭 ♡', '我在這裡陪你', '要不要伸個懶腰？🙆', '深呼吸～', '有事都可以跟我說', '今天也很努力了呢', '（偷看你在做什麼）', '我剛剛去巡邏了一圈 👀', '一起慢慢來就好', '好無聊喔，陪我玩～', '（轉圈圈）', '你笑起來比較好看喔']
};
const PET_HK = 'nbPetSaid';
function petLine() {
  const h = new Date().getHours(), c = wxData && wxData.current, k = c ? wxKind(c.weather_code, h < 6 || h >= 18) : '';
  const P = PETS[petCur] || PETS.mochi;
  let pool = [...P.lines, ...P.lines, ...PET_MORE.any];   // 角色自己的話比重高一點
  pool = pool.concat(h < 5 || h >= 23 ? PET_MORE.late : h < 11 ? PET_MORE.morning : h < 14 ? PET_MORE.noon : h < 18 ? PET_MORE.afternoon : PET_MORE.evening);
  if (k === 'rain' || k === 'storm') pool = pool.concat(PET_MORE.rain); else if (k === 'sun' && h >= 6 && h < 18) pool = pool.concat(PET_MORE.sun);
  if (c && c.temperature_2m < 17) pool = pool.concat(PET_MORE.cold);
  let hist = []; try { hist = JSON.parse(localStorage.getItem(PET_HK) || '[]'); } catch (e) {}
  const uniq = [...new Set(pool)], fresh = uniq.filter(x => !hist.includes(x));
  const pick = (fresh.length ? fresh : uniq)[Math.floor(Math.random() * (fresh.length || uniq.length))];
  hist.push(pick); hist = hist.slice(-Math.min(20, uniq.length - 1));
  try { localStorage.setItem(PET_HK, JSON.stringify(hist)); } catch (e) {}
  return pick;
}
const _petSay = petSay;
petSay = function (force) {
  const ms = ctxMsgs().filter(m => m.k !== 'rain' || PET.mode === 'out');
  const last = PET.lastCtx || {}, now = Date.now();
  // 提醒類同一句 10 分鐘內不重複說；點牠的時候也不是每次都講提醒
  const fresh = ms.filter(m => !(last[m.t] && now - last[m.t] < 6e5));
  let m = null;
  if (force === 'first' && fresh.length) m = fresh[0];
  else if (fresh.length && Math.random() < .45) m = fresh[Math.floor(Math.random() * Math.min(2, fresh.length))];
  if (m) { last[m.t] = now; PET.lastCtx = last; } else m = {t: petLine()};
  petB.textContent = m.t; petB._act = m.act || null; petB.classList.toggle('act', !!m.act);
  petB.classList.remove('show'); void petB.offsetWidth; petB.classList.add('show');
  clearTimeout(petB._t); petB._t = setTimeout(() => petB.classList.remove('show'), m.act ? 6000 : 3400);
};

// ---------- 交割：當天上午 10 點以後就不再提醒當天的交割 ----------
const settleLate = d => diff(d) === 0 && new Date().getHours() >= 10;
const _settles = settles;
settles = function () { return _settles().filter(g => !settleLate(g.date)); };

// ---------- 工具箱：在 App 裡全螢幕打開 ----------
const isSheet = u => /^https:\/\/docs\.google\.com\/spreadsheets\//.test(u);
function openTool(t) {
  const u = String(t.url || '').trim();
  if (u === 'nb:pw') { pwInit(); openPage('pw'); return; }
  if (isSheet(u)) { openSheetApp(u); return; }
  if (/^https:\/\/(outlook\.office\.com|outlook\.live\.com)\//.test(u)) { openScheme('ms-outlook://', u); return; }   // Outlook 不能嵌在別的網頁裡，直接開 Outlook App
  const s = safeUrl(u); if (!s) return;
  $('#web-f').src = 'about:blank';
  $('#web-t').textContent = t.name || '';
  $('#web-x').dataset.url = s;
  openPage('web');
  requestAnimationFrame(() => { $('#web-f').src = s; });
}
function openScheme(sch, u) {
  let gone = false; const v = () => { if (document.hidden) gone = true; };
  document.addEventListener('visibilitychange', v); location.href = sch;
  setTimeout(() => { document.removeEventListener('visibilitychange', v); if (!gone && !document.hidden) window.open(u, '_blank'); }, 1600);
}
function openSheetApp(u) {   // 試算表直接跳到 Google 試算表 App；沒裝 App 就用瀏覽器開
  let gone = false; const v = () => { if (document.hidden) gone = true; };
  document.addEventListener('visibilitychange', v);
  location.href = 'googlesheets://' + u.replace(/^https:\/\//, '');
  setTimeout(() => { document.removeEventListener('visibilitychange', v); if (!gone && !document.hidden) window.open(u, '_blank'); }, 1600);
}
$('#tl-list').addEventListener('click', e => {
  const a = e.target.closest('[data-open]'); if (!a || tlEdit) return;
  e.preventDefault(); const t = S.tools.find(x => x.id === a.dataset.open); if (t) openTool(t);
});
$('#web-out').onclick = () => { const u = $('#web-x').dataset.url; if (u) window.open(u, '_blank'); };
const _closePage = closePage;
closePage = function () { if (pageCur === 'web') setTimeout(() => { if (pageCur !== 'web') $('#web-f').src = 'about:blank'; }, 400); _closePage(); };

// ---------- 內建工具：帳密整理（原本在 Claude 的帳密整理工具，搬進 App 直接用）----------
const PW_DICT = {Beldum: '鐵啞鈴', Ralts: '拉魯拉絲', Magikarp: '鯉魚王', Pikachu: '皮卡丘', Eevee: '伊布', Charmander: '小火龍', Meowth: '喵喵', Sprigatito: '新葉喵', Growlithe: '卡蒂狗', Abra: '凱西', Hitmonlee: '飛腿郎', Hitmonchan: '快拳郎', Rhyhorn: '獨角犀牛', Electabuzz: '電擊獸', Magmar: '鴨嘴火獸', Pidgey: '波波', Hoothoot: '咕咕', Shuckle: '壺壺', Sneasel: '狃拉', Hitmontop: '戰舞郎', Trapinch: '大顎蟻', Feebas: '醜醜魚', Spheal: '海豹球', Combee: '三蜜蜂', Roggenrola: '石丸子', Woobat: '滾滾蝙蝠', Cottonee: '木棉球', Deino: '單首龍', Inkay: '好啦魷', Bounsweet: '甜竹竹', Drampa: '老翁龍', Grookey: '敲音猴', Scorbunny: '炎兔兒', Sobble: '淚眼蜥', Sizzlipede: '燒火蚣', Hatenna: '迷布莉姆', Duraludon: '鋁鋼龍', Wailmer: '吼吼鯨', Toxel: '電音嬰', Toxtricity: '顫弦蠑螈', Rookidee: '稚山雀', Latios: '拉帝歐斯', Latias: '拉帝亞斯', Garchomp: '烈咬陸鯊', Dragapult: '多龍巴魯托'};
function pwZh(name, warn) {
  const m = name.match(/^Special BG\s*-\s*Dark Skies\s*-\s*(?:Shiny\s+)?(?:Dynamax\s+)?(.+?)(?:\s*-\s*(Female|Male))?$/i);
  if (!m) return name;
  const en = m[1].trim(), zh = PW_DICT[en];
  if (!zh) warn.push('對照表沒有「' + en + '」，保留英文');
  return '紫黑色背' + (zh || en) + (m[2] ? (/^f/i.test(m[2]) ? ' 母' : ' 公') : '');
}
function pwRun() {
  const lines = $('#pw-in').value.split(/\r?\n/), blocks = [], bad = [], warn = [], seen = new Set();
  let dups = 0;
  lines.forEach((raw, i) => {
    const line = raw.trim(); if (!line) return;
    let p = line.split('\t').map(s => s.trim()).filter(Boolean);
    if (p.length < 3) { const t = line.split(/\s+/); p = [t[0], t[1], t.slice(2).join(' ')].filter(Boolean); } else p = [p[0], p[1], p.slice(2).join(' ')];
    if (p.length < 3) { bad.push('第 ' + (i + 1) + ' 行少了欄位：' + line); return; }
    let [acc, pwd, name] = p;
    if ($('#pw-en').checked) name = pwZh(name, warn);
    if (seen.has(acc)) { dups++; if ($('#pw-dup').checked) return; }
    seen.add(acc);
    blocks.push(name + '\n帳' + acc + '\n密' + pwd);
  });
  $('#pw-out').value = blocks.join('\n\n');
  $('#pw-n').textContent = blocks.length + ' 筆';
  const notes = [...bad, ...new Set(warn)];
  if (dups) notes.push('有 ' + dups + ' 筆帳號重複' + ($('#pw-dup').checked ? '，已略過' : ''));
  $('#pw-msg').textContent = notes.join('\n');
}
function pwInit() { if (pwInit.done) return; pwInit.done = true;
  $('#pw-in').addEventListener('input', pwRun); $('#pw-en').addEventListener('change', pwRun); $('#pw-dup').addEventListener('change', pwRun);
  $('#pw-clear').onclick = () => { $('#pw-in').value = ''; pwRun(); $('#pw-in').focus(); };
  $('#pw-paste').onclick = async () => { try { $('#pw-in').value = await navigator.clipboard.readText(); pwRun(); } catch (e) { toast('請長按輸入框貼上'); } };
  $('#pw-copy').onclick = async () => { try { await navigator.clipboard.writeText($('#pw-out').value); toast('已複製 ' + $('#pw-n').textContent, 1300); } catch (e) { $('#pw-out').select(); toast('請長按複製'); } };
  pwRun();
}

// ---------- 語音／快速輸入：不靠 AI，用規則自動分類 ----------
const CN = {零: 0, 〇: 0, 一: 1, 二: 2, 兩: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9};
function cnNum(s) {   // 「一百二」=120、「兩百五十」=250、「三千二」=3200、「十五」=15
  s = String(s).replace(/,/g, '');
  if (/^\d+(\.\d+)?$/.test(s)) return +s;
  let tot = 0, sec = 0, cur = 0, lastU = 1;
  for (const ch of s) {
    if (ch in CN) { cur = CN[ch]; continue; }
    const u = {十: 10, 百: 100, 千: 1000, 萬: 10000, 万: 10000}[ch]; if (!u) return NaN;
    if (u === 10000) { tot += (sec + cur) * u; sec = 0; cur = 0; lastU = 1000; continue; }
    sec += (cur || (u === 10 ? 1 : 0)) * u; cur = 0; lastU = u;
  }
  if (cur) sec += lastU >= 100 && !/[十]$/.test(s) && /[百千萬万][一二兩两三四五六七八九]$/.test(s) ? cur * lastU / 10 : cur;
  return tot + sec;
}
const NUMRE = '[0-9]+(?:\\.[0-9]+)?|[零〇一二兩两三四五六七八九十百千萬万]+';
const SPK = [['三餐', /早餐|午餐|晚餐|宵夜|早午餐|便當|飯|麵|吃|餐|滷味|鹹酥雞|水餃|火鍋|麥當勞|小吃/], ['飲料', /飲料|飲品|咖啡|奶茶|珍奶|手搖|紅茶|綠茶|果汁|可樂|拿鐵|喝/], ['交通', /公車|捷運|高鐵|火車|台鐵|計程車|Uber|加油|停車|車票|機車|客運|悠遊卡/i], ['房租', /房租|租金/], ['日用', /日用|衛生紙|洗髮|牙膏|洗衣|文具|全聯|家樂福|超商|7-?11|全家/]];
const WKN = {日: 0, 天: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6};
function parseWhen(s) {
  const now = new Date(); let d = null, t = '', m;
  const base = n => { const x = new Date(now); x.setDate(x.getDate() + n); return x; };
  if (/大後天/.test(s)) d = base(3); else if (/後天/.test(s)) d = base(2); else if (/明天|明早|明晚/.test(s)) d = base(1); else if (/今天|今晚|今早|等一下|待會/.test(s)) d = base(0); else if (/昨天/.test(s)) d = base(-1);
  if ((m = s.match(/(下+)(?:週|周|禮拜|星期)([一二三四五六日天])/))) { const w = WKN[m[2]], x = base(0); const add = ((w - x.getDay() + 7) % 7 || 7) + 7 * (m[1].length - 1); x.setDate(x.getDate() + (x.getDay() === 0 && w !== 0 ? add - 7 : add) ); d = x; }
  else if ((m = s.match(/(?:這|本)?(?:週|周|禮拜|星期)([一二三四五六日天])/))) { const w = WKN[m[1]], x = base(0); x.setDate(x.getDate() + ((w - x.getDay() + 7) % 7)); d = x; }
  if ((m = s.match(new RegExp(`(${NUMRE})\\s*(?:月|/)\\s*(${NUMRE})\\s*(?:日|號|号)?`)))) { const mo = cnNum(m[1]), da = cnNum(m[2]); if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) { const x = new Date(now.getFullYear(), mo - 1, da); if (x < base(-60)) x.setFullYear(x.getFullYear() + 1); d = x; } }
  else if (!d && (m = s.match(new RegExp(`(${NUMRE})\\s*(?:號|号)`)))) { const da = cnNum(m[1]); if (da >= 1 && da <= 31) { const x = new Date(now.getFullYear(), now.getMonth(), da); if (x < base(-1)) x.setMonth(x.getMonth() + 1); d = x; } }
  if ((m = s.match(new RegExp(`(凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|今晚|明晚|半夜)?\\s*(${NUMRE})\\s*(?:點|点|:|：)\\s*(半|${NUMRE})?\\s*分?`)))) {
    let hh = cnNum(m[2]), mm = m[3] ? (m[3] === '半' ? 30 : cnNum(m[3])) : 0; const p = m[1] || '';
    if (/下午|傍晚|晚上|今晚|明晚/.test(p) && hh < 12) hh += 12; if (/中午/.test(p) && hh < 6) hh += 12; if (/半夜|凌晨/.test(p) && hh === 12) hh = 0;
    if (hh >= 0 && hh < 24 && mm >= 0 && mm < 60) t = pad(hh) + ':' + pad(mm);
  } else if (/中午/.test(s)) t = '12:00';
  return {date: d ? iso(d) : '', time: t, any: !!(d || t)};
}
function stripWhen(s) {
  return s.replace(new RegExp(`(大後天|後天|明天|今天|昨天|今晚|明晚|明早|今早|等一下|待會|下*(?:週|周|禮拜|星期)[一二三四五六日天]|(?:${NUMRE})\\s*(?:月|/)\\s*(?:${NUMRE})\\s*(?:日|號|号)?|(?:${NUMRE})\\s*(?:號|号)|(?:凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|半夜)?\\s*(?:${NUMRE})\\s*(?:點|点|:|：)\\s*(?:半|${NUMRE})?\\s*分?|凌晨|早上|上午|中午|下午|晚上)`, 'g'), ' ').replace(/^[\s，,。、要的在有去]+|[\s，,。、要的]+$/g, '').replace(/\s+/g, ' ').trim();
}
function parseOne(raw) {
  const s = raw.trim().replace(/[。！!？?]+$/, ''); if (!s) return null;
  let m;
  // 筆記
  if ((m = s.match(/^(?:筆記|記下來?|備忘|記一下)[：:，,\s]*(.+)$/))) return {k: 'notes', s, o: {title: m[1].slice(0, 24), body: m[1]}, why: '開頭說了「筆記／記下」'};
  // 鬧鐘
  if (/叫我|鬧鐘|叫醒|起床/.test(s)) { const w = parseWhen(s); if (w.time) return {k: 'alarm', s, o: {time: w.time, date: w.date || today(), label: stripWhen(s).replace(/叫我|鬧鐘|叫醒|設|定|一個|起床/g, '').trim() || '記事本鬧鐘'}, why: '有「叫我／鬧鐘」和時間'}; }
  // 記帳：有金額，而且有消費關鍵字或「元／塊」
  const sa = stripWhen(s), am = sa.match(new RegExp(`(${NUMRE})\\s*(元|塊|块|圓|圆|塊錢|元整)?`, 'g'));
  const cat = SPK.find(([, re]) => re.test(s));
  const amt = (() => { for (const a of am || []) { const mm = a.match(new RegExp(`(${NUMRE})\\s*(元|塊|块|圓|圆)?`)); const v = cnNum(mm[1]); if (!isNaN(v) && v > 0 && (mm[2] || cat)) { if (!mm[2] && new RegExp(`${mm[1]}\\s*(點|点|號|号|月|/|:)`).test(s)) continue; return v; } } return 0; })();
  if (amt && (cat || /元|塊|块/.test(s)) && !/考|作業|報告|繳交|截止/.test(s) && !(/^(提醒我?|記得|別忘)/.test(s) && !/元|塊|块/.test(s))) {
    const w = parseWhen(s), item = ((s.match(cat ? cat[1] : /$^/) || [''])[0] || s.replace(new RegExp(`(${NUMRE})\\s*(元|塊|块|圓|圆|塊錢)?`, 'g'), '').replace(/花了|買了?|付了?|今天|昨天/g, '').trim()).slice(0, 12);
    return {k: 'spend', s, o: {cat: cat ? cat[0] : '其他', item, amount: amt, date: w.date && w.date <= today() ? w.date : today()}, why: cat ? `有金額，關鍵字「${(s.match(cat[1]) || [''])[0]}」→ ${cat[0]}` : '有金額和「元／塊」'};
  }
  const w = parseWhen(s);
  // 考試、作業 → 行程（App 會自動放進待辦）
  if (/考|測驗/.test(s) && w.any) return {k: 'events', s, o: {title: stripWhen(s).replace(/^要/, '') || '考試', date: w.date || today(), time: w.time, type: '考試'}, why: '有「考」和日期'};
  if (/作業|報告|繳交|截止|交件|期限/.test(s) && w.any) return {k: 'events', s, o: {title: stripWhen(s).replace(/^要/, ''), date: w.date || today(), time: w.time, type: '作業'}, why: '有「作業／報告／截止」和日期'};
  // 有時間點 → 行程；只有日期或「要、記得、提醒」→ 待辦
  if (w.time && !/提醒我?|記得|待辦/.test(s)) return {k: 'events', s, o: {title: stripWhen(s) || s, date: w.date || today(), time: w.time, type: /上課|課/.test(s) ? '課程' : '活動'}, why: '有日期和時間'};
  if (/提醒我?|記得|待辦|要去|要買|要交|要做|要記得|別忘/.test(s) || w.date) return {k: 'todos', s, o: {title: stripWhen(s.replace(/^(提醒我|記得|待辦|別忘了?)[：:，,\s]*/, '')) || s, due: w.date, pri: /重要|一定|務必/.test(s)}, why: w.date ? '有日期但沒有時間' : '有「提醒／記得／要」'};
  return {k: '', s, o: {}, why: '找不到金額、日期或關鍵字'};
}
function splitSay(t) { return String(t).split(/[\n。；;]|，(?=然後|還有|另外|再來)|然後|還有|另外/).map(x => x.trim()).filter(x => x.length > 1); }
const KNAME = {spend: '記帳', events: '行程', todos: '待辦', notes: '筆記', alarm: '鬧鐘', '': '判斷不出來'};
function vSummary(rs) {
  const ok = rs.filter(r => r.k).length;
  return `聽到 ${rs.length} 句，自動分類 ${ok} 句` + (rs.length - ok ? `，${rs.length - ok} 句要你選` : '');
}
function vRow(r, i) {
  const o = r.o, d = r.k === 'spend' ? `${esc(o.item || o.cat)}・${money(o.amount)}・${o.cat}` : r.k === 'events' ? `${esc(o.title)}・${o.date.slice(5).replace('-', '/')} ${o.time || '整天'}・${o.type}` : r.k === 'todos' ? `${esc(o.title)}${o.due ? '・期限 ' + o.due.slice(5).replace('-', '/') : ''}` : r.k === 'notes' ? esc(o.title) : r.k === 'alarm' ? `${o.date === today() ? '今天' : o.date.slice(5).replace('-', '/')} ${o.time}・${esc(o.label)}` : '';
  return `<div class="nb-vr ${r.k ? '' : 'bad'}" data-vi="${i}"><span class="lbl">「${esc(r.s)}」</span>
    <div class="row" style="gap:8px;align-items:center"><b class="nb-vk">${KNAME[r.k]}</b><span style="flex:1;min-width:0">${d}</span></div>
    <span class="note" style="margin:0">${esc(r.why)}</span>
    <div class="chips nb-vch">${['spend', 'events', 'todos', 'notes', 'alarm', 'skip'].map(k => `<button type="button" data-vk="${k}" class="${(r.k || '') === k || (k === 'skip' && r.skip) ? 'on' : ''}">${k === 'skip' ? '不要存' : KNAME[k]}</button>`).join('')}</div></div>`;
}
function retype(r, k) {   // 自己改分類：用同一句話換成別的格式
  const s = r.s, w = parseWhen(s), body = stripWhen(s) || s;
  if (k === 'spend') { const a = (s.match(new RegExp(NUMRE)) || [''])[0], cat = SPK.find(([, re]) => re.test(s)); return {k, s, o: {cat: cat ? cat[0] : '其他', item: body.replace(new RegExp(NUMRE + '\\s*(元|塊)?', 'g'), '').trim().slice(0, 12), amount: cnNum(a) || 0, date: today()}, why: '你選的'}; }
  if (k === 'events') return {k, s, o: {title: body, date: w.date || today(), time: w.time, type: /考/.test(s) ? '考試' : /作業|報告/.test(s) ? '作業' : '其他'}, why: '你選的'};
  if (k === 'todos') return {k, s, o: {title: body, due: w.date, pri: false}, why: '你選的'};
  if (k === 'notes') return {k, s, o: {title: s.slice(0, 24), body: s}, why: '你選的'};
  if (k === 'alarm') return {k, s, o: {time: w.time || '07:00', date: w.date || today(), label: body}, why: w.time ? '你選的' : '沒聽到時間，先設 07:00'};
  return r;
}
let VR = [];
function openVoice() {
  VR = [];
  openSheet(`<div class="row"><h2 style="margin:0">快速記錄</h2><button class="link" id="v-x">關閉</button></div>
    <div class="nb-vin"><textarea id="v-t" rows="3" placeholder="直接說或打：午餐一百二、明天下午兩點考微積分、提醒我週五交報告、早上七點叫我"></textarea>
    <button class="nb-mic" id="v-mic" aria-label="開始語音輸入"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button></div>
    <span class="note" id="v-st" style="margin:0"></span>
    <div class="col" id="v-res" style="gap:10px"></div>
    <button class="primary" id="v-ok" disabled>全部存進去</button>`);
  const ta = $('#v-t'), st = $('#v-st');
  // iPhone 加到主畫面的 App 模式下，網頁語音辨識會啟動但收不到聲音，所以直接改用鍵盤上的聽寫
  const iosApp = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  const SR = iosApp ? null : (window.SpeechRecognition || window.webkitSpeechRecognition);
  st.innerHTML = SR ? '按麥克風開始說話，說完再按一次。也可以直接打字。' : '<b>按鍵盤右下角（或空白鍵旁）的 🎤 開始說話</b>，說完按一下鍵盤上的 🎤 或任何地方停止，下面會自動分類。';
  let rec = null, on = false, base = '';
  const parse = () => { VR = splitSay(ta.value).map(parseOne).filter(Boolean); draw(); };
  const draw = () => {
    $('#v-res').innerHTML = VR.length ? `<b class="nb-vsum">${vSummary(VR)}</b>` + VR.map(vRow).join('') : '';
    $('#v-ok').disabled = !VR.some(r => r.k && !r.skip);
  };
  ta.addEventListener('input', () => { clearTimeout(ta._t); ta._t = setTimeout(parse, 350); });
  $('#v-res').addEventListener('click', e => {
    const b = e.target.closest('[data-vk]'); if (!b) return;
    const i = +b.closest('[data-vi]').dataset.vi, k = b.dataset.vk;
    if (k === 'skip') VR[i].skip = !VR[i].skip; else { VR[i] = retype(VR[i], k); VR[i].skip = false; }
    draw();
  });
  $('#v-mic').onclick = () => {
    if (!SR) { ta.focus(); st.classList.remove('nb-flash'); void st.offsetWidth; st.classList.add('nb-flash'); return; }
    if (on) { rec && rec.stop(); return; }
    rec = new SR(); rec.lang = 'zh-TW'; rec.interimResults = true; rec.continuous = true; base = ta.value ? ta.value + '\n' : '';
    rec.onresult = ev => { let txt = ''; for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript; ta.value = base + txt; parse(); };
    rec.onerror = ev => { st.textContent = ev.error === 'not-allowed' ? '沒有麥克風權限：可以改用鍵盤上的 🎤 聽寫。' : '語音辨識停止了（' + ev.error + '），可以再按一次或用鍵盤聽寫。'; };
    rec.onend = () => { on = false; $('#v-mic').classList.remove('on'); };
    clearTimeout(rec._w); rec._w = setTimeout(() => { if (on && !ta.value.trim()) { rec.stop(); st.innerHTML = '<b>沒有收到聲音</b>：改用鍵盤上的 🎤 聽寫試試。'; ta.focus(); } }, 6000);
    try { rec.start(); on = true; $('#v-mic').classList.add('on'); st.textContent = '在聽…說完按一下麥克風停止。'; } catch (e) { st.textContent = '無法啟動語音辨識，請用鍵盤上的 🎤 聽寫。'; }
  };
  $('#v-x').onclick = () => { rec && on && rec.stop(); closeSheet(); };
  $('#v-ok').onclick = async () => {
    rec && on && rec.stop();
    const todo = VR.filter(r => r.k && !r.skip), alarms = todo.filter(r => r.k === 'alarm');
    closeSheet();
    let n = 0;
    for (const r of todo) {
      const o = r.o;
      if (r.k === 'spend') { if (!o.amount) continue; await save('spend', {id: uid(), date: o.date, cat: o.cat, item: o.item, amount: o.amount, note: '', source: '快速記錄'}); }
      else if (r.k === 'events') await save('events', {id: uid(), date: o.date, time: o.time, title: o.title, type: o.type, course: '', note: '', link: '', done: false, source: '快速記錄'});
      else if (r.k === 'todos') await save('todos', {id: uid(), title: o.title, due: o.due, done: false, pri: o.pri, note: '', source: '快速記錄'});
      else if (r.k === 'notes') await save('notes', {id: uid(), title: o.title, course: '', tags: [], body: o.body, pinned: false, source: '快速記錄'});
      else continue;
      n++;
    }
    if (n) toast(`已存 ${n} 筆`, 1500);
    if (alarms.length) setAlarm(alarms[0].o);
  };
  setTimeout(() => ta.focus(), 80);
}
$('#btn-voice').onclick = openVoice;

// ---------- 鬧鐘：透過 iPhone 的「捷徑」在時鐘 App 建立真的鬧鐘 ----------
const ALARM_SC = '記事本鬧鐘';
function setAlarm(o) {
  const run = () => { location.href = 'shortcuts://run-shortcut?name=' + encodeURIComponent(ALARM_SC) + '&input=text&text=' + encodeURIComponent(o.time + (o.date && o.date !== today() ? ' ' + o.date : '')); };
  let ready = false; try { ready = localStorage.getItem('nbAlarmOk') === '1'; } catch (e) {}
  if (ready) { run(); return; }
  openSheet(`<h2 style="margin:0">設定 ${o.time} 的鬧鐘</h2>
    <span class="note">網頁 App 自己沒辦法在 iPhone 上響鈴，所以用 iPhone 的「捷徑」幫你在時鐘 App 建一個真的鬧鐘。第一次要先做一個捷徑（只要做一次）：</span>
    <ol class="nb-steps"><li>打開「捷徑」App，按右上角 ＋ 新增捷徑</li><li>名稱取「${ALARM_SC}」</li><li>加入動作「建立鬧鐘」</li><li>點時間，選「捷徑輸入」</li><li>完成</li></ol>
    <button class="primary" id="al-go">我做好了，建立鬧鐘</button><button class="ghost" id="al-x">先不要</button>`);
  $('#al-go').onclick = () => { try { localStorage.setItem('nbAlarmOk', '1'); } catch (e) {} closeSheet(); run(); };
  $('#al-x').onclick = closeSheet;
}

// 不讓畫面被雙指放大縮小（iOS 會忽略 user-scalable=no，所以再擋一次）
['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), {passive: false}));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, {passive: false});
