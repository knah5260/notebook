// ---------- 共用（照韭菜紀錄）----------
const APP_VERSION = '2.3.3';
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

