// ---------- 交割提醒（讀韭菜紀錄自己記的交易，只讀不寫）----------
let ST = (() => { try { return JSON.parse(localStorage.getItem('nbSt') || 'null'); } catch (e) { return null; } })();
async function loadSettle() {
  try { const r = await NB.loadStock(); ST = r ? {trades: r.trades.filter(t => t.d >= iso(new Date(Date.now() - 20 * 864e5)))} : null; try { localStorage.setItem('nbSt', JSON.stringify(ST)); } catch (e) {} render(); }
  catch (e) { /* 讀不到就先用上次的 */ }
}
// 證交所休市日（平日）：來源 臺灣證券交易所「市場開休市日期」115/116 年公告，涵蓋 2026-2027。
// 注意：春節前「市場無交易，僅辦理結算交割作業」日（2026-02-12/13、2027-02-02/03）照算交割營業日，不列入。
const TWSE_HOLIDAYS = new Set([
  '2026-01-01','2026-02-16','2026-02-17','2026-02-18','2026-02-19','2026-02-20','2026-02-27',
  '2026-04-03','2026-04-06','2026-05-01','2026-06-19','2026-09-25','2026-09-28',
  '2026-10-09','2026-10-26','2026-12-25',
  '2027-01-01','2027-02-04','2027-02-05','2027-02-08','2027-02-09','2027-02-10','2027-03-01',
  '2027-04-05','2027-04-06','2027-04-30','2027-06-09','2027-09-15','2027-09-28',
  '2027-10-11','2027-10-25','2027-12-24','2027-12-31',
]);
function addBiz(k, n) { const d = parse(k); while (n > 0) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w && w < 6 && !TWSE_HOLIDAYS.has(iso(d))) n--; } return iso(d); }
function settles() {   // 成交日＋2 個營業日交割（跳過週末與證交所休市日）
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
  <div class="col" style="gap:4px;min-width:0"><b class="nb-ti">交割${net < 0 ? '應付' : '應收'} <span style="color:${net < 0 ? 'var(--up)' : 'var(--dn)'}">${money(Math.abs(net))}</span></b>
  <div class="nb-meta">${tag('股票', col('股票'))}<span class="nb-one">${esc(names)}</span></div><span class="lbl">${esc(accts)}${g.pay && g.recv ? `・付 ${money(g.pay)}／收 ${money(g.recv)}` : ''}</span></div></div>`;
}
function renderSettle(show) {
  const el = $('#st-card'), gs = settles().filter(g => diff(g.date) <= 5);
  if (!show || !gs.length) { el.style.display = 'none'; return; }
  el.style.display = '';
  const soon = gs.find(g => diff(g.date) <= 1 && g.pay > g.recv);
  $('#st-body').innerHTML = gs.map(settleRow).join('') + (soon ? `<span class="nb-tip">${diff(soon.date) === 0 ? '今天' : '明天'}要扣款 ${money(soon.pay - soon.recv)}，確認交割戶餘額夠不夠。</span>` : '');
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
function openSearch() { $('#gq').value = ''; $('#gq-res').innerHTML = ''; openPage('search'); setTimeout(() => $('#gq').focus(), 280); }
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
  $('#dr-count').textContent = `${S.events.length + S.todos.length + S.notes.length + S.spend.length} 筆`;
  $('#dr-themev').textContent = (zqTheme.byId(window.ZQ_THEME) || {}).name || '';
  $('#dr-ver').textContent = 'v' + APP_VERSION;
  $('#drawer').classList.add('show'); $('#drawer').setAttribute('aria-hidden', 'false'); setTimeout(() => $('#dr-x').classList.add('open'), 120);
}
function closeDrawer() { $('#drawer').classList.remove('show'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#dr-x').classList.remove('open'); }
$('#dr-x').onclick = closeDrawer; $('#dr-bg').onclick = closeDrawer;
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
$('#dr-log').onclick = drGo(() => { $('#log-list').innerHTML = CHANGELOG.map(([v, d, a]) => `<div class="card col" style="gap:6px"><div class="row"><b>v${v}</b><span class="lbl">${d}</span></div>${a.map(x => `<span class="note" style="font-size:14px;color:var(--tx)">・${esc(x)}</span>`).join('')}</div>`).join(''); openPage('log'); });
function rTheme() {
  const mode = zqTheme.mode(), cur = window.ZQ_THEME;
  const it = (id, name, desc, on) => `<button class="ac ${on ? 'on' : ''}" data-th="${id}" style="height:auto;padding:10px"><span class="rd"></span><span class="col" style="gap:2px;align-items:flex-start;text-align:left"><b>${esc(name)}</b><span class="lbl">${esc(desc)}</span></span></button>`;
  $('#th-list').innerHTML = it('system', '跟隨系統', '深色模式／淺色模式跟著手機設定', mode === 'system') + zqTheme.list.map(t => it(t.id, t.name, t.desc, mode === 'fixed' && cur === t.id)).join('');
}
$('#th-list').addEventListener('click', e => { const b = e.target.closest('[data-th]'); if (!b) return; const id = b.dataset.th; id === 'system' ? zqTheme.set({mode: 'system'}) : zqTheme.set({mode: 'fixed', theme: id}); rTheme(); render(); relayout(); });
function rHome() { const o = homeSet(); $('#hs-form').innerHTML = HOME.map(([k, n]) => `<label><span>${n}</span><span class="sw"><input type="checkbox" data-hs="${k}" role="switch" ${o[k] ? 'checked' : ''}><span></span></span></label>`).join(''); }
$('#hs-form').addEventListener('change', e => { const k = e.target.dataset.hs; if (!k) return; const o = homeSet(); o[k] = e.target.checked; try { localStorage.setItem('nbHome', JSON.stringify(o)); } catch (x) {} render(); });
const CHANGELOG = [
  ['2.4.9', '2026-12-16', ['我的課表配色：沒課的空格不再有底色、完全融入背景（今天只標星期文字）；課程卡改實心顏色白字，不再半透明；通識留位子改灰色實心虛線框']],
  ['2.4.8', '2026-12-16', ['我的課表格子文字置中：課名與教室都置中，課名換行時每行字數平均分配，不會一行塞滿、下一行只剩一個字']],
  ['2.4.7', '2026-12-16', ['我的課表手機版改一頁寬看完：週一到週五五欄等寬塞進螢幕、不用左右滑，字體與格距縮小，課名完整顯示；桌面版維持撐滿大字']],
  ['2.4.6', '2026-12-16', ['工具箱新增「我的課表」：115-2 初選 10 門課週課表（週一到週五、節次時間、教室、顏色區分），通識先留位子待公布；今天是星期幾會自動標示']],
  ['2.4.5', '2026-12-15', ['摘要改由 Muse 彙整：「Claude AI 摘要」改名「Muse AI 摘要」，每天早上約 7:30 自動彙整學校信、玩課雲公告、行程與交割；右上角重整改為重新讀取資料，想立刻彙整在 Muse 聊天說一聲']],
  ['2.4.4', '2026-12-15', ['修開啟時卡片亂跳與底部導航列先偏高再落下：第一幀就定好畫面高度、卡片預留骨架高度、打卡卡預先定位、天氣先用上次快取渲染']],
  ['2.4.3', '2026-12-12', ['App 正式改名為「生活助理」（原「我的記事本」）：標題、主畫面名稱、側邊欄與關於頁同步更名，網址與資料不變']],
  ['2.4.2', '2026-12-11', ['修 iPad 橫放桌面版頂部被狀態列霧層遮住：標題與側邊欄頂部加上 safe-area 上距，Mac 與手機版不受影響']],
  ['2.4.1', '2026-12-11', ['桌面版修側邊欄與篩選列被液態玻璃拉成巨型膠囊，選中狀態更清楚', '工具箱工具在桌面滿版開啟，加載入中提示；載入逾時（可能被網站拒絕嵌入）顯示提示卡與瀏覽器開啟按鈕']],
  ['2.4.0', '2026-12-11', ['桌面版今天頁改瀑布流排版，事情少時不再整欄空白', '桌面新增補位卡：接下來 7 天、本月小月曆（點日期跳行事曆）、本月花費分類、待辦總覽', '桌面天氣小窩場景加高']],
  ['2.3.9', '2026-12-11', ['Mac/桌面寬螢幕專屬介面：左側邊欄導航、今天頁多欄、行事曆寬版、鍵盤快捷鍵（1-5 切分頁、⌘K 搜尋、n 快速記錄、? 說明）']],
  ['2.3.8', '2026-12-11', ['新增史努比小角色：開心小跑＋揮手招呼的流暢動畫，在小角色設定裡勾選就會出現']],
  ['2.3.7', '2026-12-11', ['小角色全面換成流暢動畫：四隻走路與揮手都是連續動作，不再是幾張照片輪播', '更換 App 圖示：卡比獸探頭筆記本（Wuhank 簽名）']],
  ['2.3.6', '2026-12-11', ['新增早晚打卡：上午 12 點前、晚上半夜 1 點前各打一次，督促自己早晚都開 App 看有沒有事；連續天數、完美日、樹果收集，紀錄同步試算表', '新增明日預覽：傍晚 6 點後到半夜 1 點顯示明天白天的行程、待辦、交割與天氣（半夜 12 點多仍算睡前，預覽的是即將到來的白天）']],
  ['2.3.5', '2026-12-11', ['交割提醒加上證交所休市日判斷（2026-2027 年，含春節連假與補假），T+2 遇假日自動順延；春節前僅交割日照算營業日']],
  ['2.3.4', '2026-12-11', ['小角色改成 2D 漫遊：不再固定車道，會斜向走、停留休息、偶爾小跳或看四周，遠近有透視縮放']],
  ['2.3.3', '2026-12-11', ['新增自動檢查更新：有新版本時上方會出現提示，點一下就更新，不用等快取過期']],
  ['2.3.2', '2026-12-11', ['修復小角色本體不見、只剩雨傘配件的問題', '生活環境背景改為純環境圖，寶可夢只以角色出現', '下雨撐傘、晴天墨鏡、冷天圍巾、夜晚睡帽疊加在角色身上']],
  ['2.3.1', '2026-12-11', ['小角色徹底去背（卡比獸白底、腳下白塊清除）', '走路改四幀循環動畫：雙腳交替邁步、百變怪壓扁拉長、伊布四腳交替', '生活場景加高、角色站在地面線加影子，不再像貼圖', '今天頁標題移到日期上面、左邊對齊','生活環境背景跟隨當下天氣自動換（晴/多雲/霧/雨/雷雨/夜晚）']],
  ['2.3.0', '2026-12-11', ['小角色新增卡比獸、異色百變怪（白毛帽）、皮卡丘、伊布，毛絨風格，可複選同時出現、走路左右搖晃', '天氣卡小窩換成小木屋生活環境', '新增四套主題：晴天草原、暮色小木屋、星夜螢火、櫻花野餐', '今天頁標題往上移、對齊日期']],
  ['1.5.0', '2026-12-10 22:30', ['預設主題改成暮色天空（側邊欄可換）', '今天頁的天氣有動畫：晴天、多雲、下雨、雷雨、霧、夜晚星空', '交割提醒：讀韭菜紀錄自己記的買賣，成交日＋2 個營業日顯示在今天頁和行事曆', '全站搜尋改成獨立頁，點搜尋框會從框裡長出「最近搜尋」', '新增側邊欄：資料試算表、重新整理、匯出記帳、資料統計、主題、今天頁顯示、更新紀錄', '修正主畫面模式導航列被下方黑邊擋住（需重新加入主畫面）']],
  ['1.4.0', '2026-12-10 21:40', ['今天頁：天氣、Claude 摘要、今日花費、今天的待辦', '新增記帳本', '捷徑可上傳照片當圖示', '行事曆加上本週時間軸與接下來三週']],
  ['1.3.0', '2026-12-10 21:15', ['本週時間軸、全部搜尋、工具箱改成捷徑格']],
  ['1.2.0', '2026-12-10 21:00', ['重要且有期限的行程自動加入待辦']],
  ['1.1.0', '2026-12-10 20:50', ['介面改用韭菜紀錄的樣式與液態玻璃，新增待辦']],
  ['1.0.0', '2026-12-10 20:40', ['第一版：行事曆、筆記、工具箱']]
];

