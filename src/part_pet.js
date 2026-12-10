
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
function renderCtx() { const m = ctxMsgs()[0]; const el = $('#td-ctx'); if (!el) return; el.textContent = m ? m.t : ''; el.style.display = m ? '' : 'none'; }
const PET_IDLE = ['今天也辛苦了 ✨', '嘿嘿～', '要不要喝口水？💧', '我在巡邏 👀', '摸摸頭 ♡', '記得伸展一下 🙆', '（打哈欠）', '有事都可以記在這裡喔 📒', '你今天很棒！'];

// ---------- 小角色「糰糰」（原創）：住在天氣卡的小窩，會出門在今天頁自由走動 ----------
const PET_SVG = `<svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
  <g class="p-umb"><path d="M10 22c2-14 42-14 44 0z" fill="#7DB6F9" stroke="#3a4a66" stroke-width="1.6"/><path d="M32 10v28" stroke="#3a4a66" stroke-width="1.8" stroke-linecap="round"/><path d="M10 22c4-3 7-3 11 0 4-3 7-3 11 0 4-3 7-3 11 0 4-3 7-3 11 0" fill="none" stroke="#3a4a66" stroke-width="1.4"/></g>
  <ellipse cx="32" cy="60" rx="15" ry="2.6" fill="rgba(0,0,0,.22)"/>
  <g class="p-body">
    <path d="M30 20c-1-5 2-9 7-10-1 5-3 8-7 10z" fill="#8fd18a" stroke="#4d7a4a" stroke-width="1.3"/>
    <path d="M31 20c-3-3-7-3-9-1 3 2 6 2 9 1z" fill="#a9df9f" stroke="#4d7a4a" stroke-width="1.2"/>
    <path d="M12 44c0-14 9-24 20-24s20 10 20 24c0 9-8 13-20 13S12 53 12 44z" fill="#fff4e6" stroke="#5b4a3f" stroke-width="1.8"/>
    <g class="p-eye"><ellipse cx="25" cy="40" rx="2.3" ry="2.8" fill="#3b302a"/><ellipse cx="39" cy="40" rx="2.3" ry="2.8" fill="#3b302a"/><circle cx="25.8" cy="39" r=".8" fill="#fff"/><circle cx="39.8" cy="39" r=".8" fill="#fff"/></g>
    <path class="p-zzz" d="M22 41q3 2 6 0M36 41q3 2 6 0" fill="none" stroke="#3b302a" stroke-width="1.6" stroke-linecap="round"/>
    <ellipse cx="20" cy="46" rx="3.4" ry="2" fill="#ffb3b8" opacity=".75"/><ellipse cx="44" cy="46" rx="3.4" ry="2" fill="#ffb3b8" opacity=".75"/>
    <path d="M30 45q2 2 4 0" fill="none" stroke="#3b302a" stroke-width="1.4" stroke-linecap="round"/>
    <g class="p-sun"><rect x="19" y="36.5" width="11" height="6.5" rx="3" fill="#2b2f3a"/><rect x="34" y="36.5" width="11" height="6.5" rx="3" fill="#2b2f3a"/><path d="M30 39h4" stroke="#2b2f3a" stroke-width="1.6"/></g>
    <g class="p-scarf"><path d="M15 50c10 4 24 4 34 0l-1 4c-10 3-22 3-32 0z" fill="#ff8a7a" stroke="#a84d43" stroke-width="1.1"/><path d="M42 52l4 7-5 1-2-7z" fill="#ff8a7a" stroke="#a84d43" stroke-width="1.1"/></g>
    <g class="p-cap"><path d="M16 30c4-12 26-14 32-2-10-3-22-2-32 2z" fill="#6c7bd9" stroke="#3a4380" stroke-width="1.2"/><path d="M47 28c5 1 7 5 7 9" fill="none" stroke="#3a4380" stroke-width="1.2"/><circle cx="54" cy="38" r="2.6" fill="#fff"/></g>
    <ellipse class="p-ft" cx="23" cy="57" rx="4.5" ry="2.4" fill="#fff4e6" stroke="#5b4a3f" stroke-width="1.4"/><ellipse class="p-ft2" cx="41" cy="57" rx="4.5" ry="2.4" fill="#fff4e6" stroke="#5b4a3f" stroke-width="1.4"/>
  </g></svg>`;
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
petI.innerHTML = PET_SVG;
function petLook() {
  const c = wxData && wxData.current, h = new Date().getHours(), night = h < 6 || h >= 18;
  const k = c ? wxKind(c.weather_code, night) : '', t = c ? c.temperature_2m : 22;
  petEl.classList.toggle('umb', (k === 'rain' || k === 'storm') && PET.mode !== 'home');
  petEl.classList.toggle('shades', k === 'sun' && !night);
  petEl.classList.toggle('scarf', t < 17);
  petEl.classList.toggle('cap', h >= 22 || h < 6);
  petEl.classList.toggle('sleep', (h >= 23 || h < 6) && PET.mode === 'home');
}
function petHome() { const s = $('#pet-spot'); if (!s) return null; const r = s.getBoundingClientRect(); return r.width || r.height ? {x: r.left - 28, y: r.top - 50, r} : null; }
function petCanShow() { return current === 'today' && !pageCur && !document.body.classList.contains('nb-out') && !$('#sheet').classList.contains('show') && !$('#drawer').classList.contains('show') && !$('#td-stack').style.display && $('#wx').style.display !== 'none'; }
function petPlace() { petEl.style.transform = `translate(${PET.x}px,${PET.y}px)`; petI.style.transform = `scaleX(${PET.dir})`; }
function petMove(tx, ty, then) {
  PET.tx = tx; PET.ty = ty; PET.then = then; petEl.classList.add('walk');
  if (!PET.raf) { PET.last = performance.now(); PET.raf = requestAnimationFrame(petStep); }
}
function petStep(now) {
  const dt = Math.min(.05, (now - PET.last) / 1000); PET.last = now;
  if (PET.mode === 'home' && !PET.drag) { const hm = petHome(); if (hm) { PET.tx = hm.x; PET.ty = hm.y; } }
  const dx = PET.tx - PET.x, dy = PET.ty - PET.y, d = Math.hypot(dx, dy), sp = 70 * dt;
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
      if (night || Math.random() < .35) return petPlan();   // 半夜在家睡覺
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
  let m = ms.length && (force || Math.random() < .6) ? ms[Math.floor(Math.random() * Math.min(2, ms.length))] : {t: PET_IDLE[Math.floor(Math.random() * PET_IDLE.length)]};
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
