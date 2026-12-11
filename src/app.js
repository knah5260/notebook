// ---------- 共用（照韭菜紀錄）----------
const APP_VERSION = '2.3.0';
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
  ['2.3.0', '2026-12-11', ['小角色新增卡比獸、異色百變怪（白毛帽）、皮卡丘、伊布，毛絨風格，可複選同時出現、走路左右搖晃', '天氣卡小窩換成小木屋生活環境', '新增四套主題：晴天草原、暮色小木屋、星夜螢火、櫻花野餐', '今天頁標題往上移、對齊日期']],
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

// ================= v2.3.0 寶可夢小角色（複選）＋小木屋生活環境 =================
(function () {
  const IMG = {
    snorlax: 'data:image/webp;base64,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', snorlaxIdle: 'data:image/webp;base64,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', ditto: 'data:image/webp;base64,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',
    pikachu: 'data:image/webp;base64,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', eevee: 'data:image/webp;base64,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', env: 'data:image/webp;base64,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'
  };
  Object.assign(PETS, {
    snorlax: {name: '卡比獸', desc: 'Muse 的替身，戴耳機打電腦，慢慢走、左右搖', speed: 42, out: .5, img: IMG.snorlaxIdle, workImg: IMG.snorlax,
      lines: ['呼……先吃點樹果再工作 🍎', '我在打電腦，等等我一下 💻', '今天也慢慢來就好', '（打哈欠）好想睡一下', '記得休息，我先示範', '肚子餓了…有吃的嗎？']},
    ditto: {name: '異色百變怪', desc: '藍色的，戴白色毛帽，身體會壓扁又拉長', speed: 58, out: .65, img: IMG.ditto,
      lines: ['變身！…今天變成什麼好呢', '帽子有戴好喔 🧢', '嘿嘿，我跟誰都合得來', '（身體拉得長長的）', '今天的我也很可愛吧']},
    pikachu: {name: '皮卡丘', desc: '蹦蹦跳跳跑最快，臉頰偶爾冒小電光', speed: 105, out: .85, img: IMG.pikachu,
      lines: ['皮卡皮卡！⚡', '出發囉，跑一圈！', '今天精神滿滿！', '（臉頰滋滋作響）', '要一起玩嗎？']},
    eevee: {name: '伊布', desc: '毛茸茸的圍巾尾巴，溫柔地跟在旁邊', speed: 72, out: .7, img: IMG.eevee,
      lines: ['布伊～今天也陪你', '（搖搖大尾巴）', '草地上好舒服 🌿', '我聞到樹果的味道了', '慢慢走也沒關係喔']}
  });
  const ORDER = ['snorlax', 'ditto', 'pikachu', 'eevee', 'mochi', 'bear', 'fox', 'bagfox', 'pup'];
  const DEF = ['snorlax', 'ditto', 'pikachu', 'eevee'];
  function selected() {
    let v = ''; try { v = pref('pets'); } catch (e) {}
    if (!v) return DEF.slice();
    if (v === 'none') return [];
    return String(v).split(',').filter(id => PETS[id]);
  }
  // 天氣卡小窩 → 小木屋生活環境
  homeHtml = function (kind, night) {
    const puddles = kind === 'rain' || kind === 'storm' ? '<i class="hm-pd" style="left:22%"></i><i class="hm-pd" style="left:70%;width:44px"></i>' : '';
    const ff = night ? '<i class="hm-ff" style="left:30%;top:8px"></i><i class="hm-ff" style="left:62%;top:16px;--d:1.3s"></i><i class="hm-ff" style="left:84%;top:6px;--d:2.1s"></i>' : '';
    return `<div class="nb-home ${night ? 'night' : ''}" id="pet-home" aria-hidden="true"><img class="nb-home-env" src="${IMG.env}" alt=""><i class="nb-home-tint"></i>${ff}${puddles}<i class="hm-spot" id="pet-spot"></i></div>`;
  };
  // 設定頁：勾選制（複選）
  rPet = function () {
    const sel = selected();
    $('#pet-list').innerHTML = '<span class="note" style="margin:0 2px 6px">可以複選，勾起來的會同時出現在今天頁；全部取消就不顯示。</span>' +
      ORDER.filter(id => PETS[id]).map(id => { const P = PETS[id], on = sel.includes(id);
        const pv = P.img ? `<img src="${P.img}" alt="">` : petSvg(id, 64);
        return `<button class="nb-petc ${on ? 'on' : ''}" data-pid="${id}"><span class="nb-petpv">${pv}</span><span class="col" style="gap:3px;min-width:0;flex:1;text-align:left"><b>${esc(P.name)}</b><span class="lbl">${esc(P.desc)}</span></span><span class="rd"></span></button>`; }).join('');
  };
  const petList = $('#pet-list');
  if (petList) petList.addEventListener('click', async e => {
    const b = e.target.closest('[data-pid]'); if (!b) return;
    e.stopImmediatePropagation();
    const id = b.dataset.pid; let sel = selected();
    sel = sel.includes(id) ? sel.filter(x => x !== id) : ORDER.filter(x => sel.includes(x) || x === id);
    await save('prefs', {id: 'pets', value: sel.length ? sel.join(',') : 'none'});
    if (sel.length) { try { await save('prefs', {id: 'pet', value: sel[0]}); } catch (x) {} }
    rPet(); syncPets(true);
    toast(sel.length ? `現在有 ${sel.length} 隻小角色陪你` : '小角色先休息囉', 1400);
  }, true);
  // 多角色引擎
  const PK = {}; let pkVis = false, pkLast = performance.now();
  const sizeFor = (id, n) => Math.round((n <= 1 ? 66 : n === 2 ? 60 : n === 3 ? 54 : 48) * (id === 'snorlax' ? 1.18 : 1));
  function canShow() {
    return current === 'today' && !pageCur && !document.body.classList.contains('nb-out') &&
      !$('#sheet').classList.contains('show') && !$('#drawer').classList.contains('show') &&
      !$('#td-stack').style.display && $('#wx').style.display !== 'none';
  }
  function homeSpot(id) {
    const home = $('#pet-home'); if (!home) return null;
    const r = home.getBoundingClientRect(); if (!r.width) return null;
    const sel = selected(), i = Math.max(0, sel.indexOf(id)), n = Math.max(1, sel.length);
    const frac = n === 1 ? .5 : .14 + .72 * (i / (n - 1));
    const s = sizeFor(id, n);
    return {x: r.left + r.width * frac - s / 2, y: r.bottom - s - 4, r};
  }
  function makeEl(id) {
    const P = PETS[id], el = document.createElement('div');
    el.className = 'nb-pet2'; el.dataset.pet = id;
    el.innerHTML = `<div class="nb-petb"></div><div class="pk-flip"><div class="pk-wad">${P.img ? `<img class="pk-img" src="${P.img}" alt="${esc(P.name)}">` : `<span class="pk-svg">${petSvg(id, 64)}</span>`}</div></div>`;
    document.body.appendChild(el);
    const st = PK[id] = {el, x: -99, y: -99, tx: 0, ty: 0, dir: 1, mode: 'home', drag: null, timer: 0, said: 0};
    el.addEventListener('pointerdown', e => {
      if (e.target.closest('.nb-petb')) return;
      e.preventDefault(); st.drag = {x0: e.clientX, y0: e.clientY, px: st.x, py: st.y, moved: false};
      try { el.setPointerCapture(e.pointerId); } catch (x) {}
    });
    el.addEventListener('pointermove', e => {
      const g = st.drag; if (!g) return;
      const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (!g.moved && Math.hypot(dx, dy) < 6) return;
      if (!g.moved) { g.moved = true; el.classList.add('held'); el.classList.remove('walk'); }
      st.x = g.px + dx; st.y = g.py + dy; if (Math.abs(dx) > 2) st.dir = dx < 0 ? -1 : 1; place(id);
    });
    const up = () => {
      const g = st.drag; if (!g) return; st.drag = null; el.classList.remove('held');
      if (!g.moved) { const w = el.querySelector('.pk-wad'); w.classList.remove('pk-jump'); void w.offsetWidth; w.classList.add('pk-jump'); say(id, true); return; }
      const hm = homeSpot(id);
      if (hm && Math.hypot(hm.x - st.x, hm.y - st.y) < 70) { st.mode = 'home'; }
      else { st.mode = 'out'; st.y = Math.max(110, Math.min(innerHeight - 190, st.y)); st.tx = st.x; st.ty = st.y; }
      plan(id);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.querySelector('.nb-petb').addEventListener('click', ev => { const f = ev.currentTarget._act; ev.currentTarget.classList.remove('show'); if (f) f(); });
    return st;
  }
  function place(id) {
    const st = PK[id]; if (!st) return;
    st.el.style.transform = `translate(${st.x}px,${st.y}px)`;
    st.el.querySelector('.pk-flip').style.transform = `scaleX(${st.dir})`;
  }
  function say(id, force) {
    const st = PK[id]; if (!st) return;
    const b = st.el.querySelector('.nb-petb');
    let m = null;
    try { const ms = ctxMsgs(); if (ms.length && (force === 'first' || Math.random() < .4)) m = ms[0]; } catch (e) {}
    if (!m) { petCur = id; m = {t: petLine()}; }
    b.textContent = m.t; b._act = m.act || null; b.classList.toggle('act', !!m.act);
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('show'), m.act ? 6000 : 3400);
  }
  function plan(id) {
    const st = PK[id]; if (!st) return;
    clearTimeout(st.timer);
    st.timer = setTimeout(() => {
      if (!pkVis || st.drag || !PK[id]) return plan(id);
      const h = new Date().getHours(), night = h >= 23 || h < 6;
      if (st.mode === 'home') {
        if (night || Math.random() > (PETS[id].out || .6)) return plan(id);
        st.mode = 'out';
        const go = k => {
          if (!PK[id] || st.drag) return;
          if (!k) { st.mode = 'home'; plan(id); return; }
          st.tx = 16 + Math.random() * Math.max(40, innerWidth - 110);
          st.ty = 150 + Math.random() * Math.max(60, innerHeight - 360);
          st.then = () => setTimeout(() => { if (Math.random() < .3) say(id); go(k - 1); }, 1200 + Math.random() * 2600);
        };
        go(1 + Math.floor(Math.random() * 3));
      } else plan(id);
    }, 5000 + Math.random() * 9000 + ORDER.indexOf(id) * 1400);
  }
  function syncPets(force) {
    const sel = selected();
    Object.keys(PK).forEach(id => { if (!sel.includes(id)) { clearTimeout(PK[id].timer); PK[id].el.remove(); delete PK[id]; } });
    sel.forEach(id => {
      const st = PK[id] || makeEl(id), s = sizeFor(id, sel.length);
      st.el.style.width = s + 'px';
      if (st.x < -50 || force) { const hm = homeSpot(id); if (hm) { st.x = hm.x; st.y = hm.y; st.mode = 'home'; place(id); } }
      if (!st.timer) plan(id);
    });
  }
  function step(now) {
    const dt = Math.min(.05, (now - pkLast) / 1000); pkLast = now;
    const v = canShow() && selected().length > 0;
    if (v !== pkVis) {
      pkVis = v;
      if (v) { syncPets(); const sel = selected(); if (sel.length) setTimeout(() => pkVis && say(sel[0], 'first'), 1400); }
    }
    if (v) {
      syncPets();
      const h = new Date().getHours(), night = h >= 23 || h < 6;
      Object.entries(PK).forEach(([id, st]) => {
        st.el.classList.toggle('on', true);
        st.el.classList.toggle('sleep', night && st.mode === 'home');
        const img = st.el.querySelector('img.pk-img'), P = PETS[id];
        if (img && P.workImg) { const src = st.mode === 'home' ? P.workImg : P.img; if (!img.src.endsWith(src.slice(-24))) img.src = src; }
        if (st.drag) return;
        if (st.mode === 'home') { const hm = homeSpot(id); if (hm) { st.tx = hm.x; st.ty = hm.y; } }
        const dx = st.tx - st.x, dy = st.ty - st.y, d = Math.hypot(dx, dy), sp = (PETS[id].speed || 70) * dt;
        if (Math.abs(dx) > 2) st.dir = dx < 0 ? -1 : 1;
        if (d <= Math.max(sp, 1.5)) {
          const wasWalk = st.el.classList.contains('walk');
          st.x = st.tx; st.y = st.ty; st.el.classList.remove('walk');
          if (wasWalk && st.then) { const f = st.then; st.then = null; f(); }
        } else { st.x += dx / d * sp; st.y += dy / d * sp; st.el.classList.add('walk'); }
        place(id);
      });
    } else Object.values(PK).forEach(st => st.el.classList.remove('on'));
    requestAnimationFrame(step);
  }
  try { if (typeof wxData !== 'undefined' && wxData) renderWx(); } catch (e) {}
  syncPets();
  requestAnimationFrame(step);
})();

