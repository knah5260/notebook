// 我的記事本：資料存在自己 Google 雲端硬碟的一份試算表「我的記事本（App 資料）」
// 登入方式沿用韭菜紀錄（導向式 Google 登入、drive.file 權限：App 只看得到自己建立的檔案）
// Claude 會直接在這份試算表新增、修改列，所以每次寫入前都先重新讀一次，用 id 找到那一列再改，不會蓋掉 Claude 剛寫的東西
(function () {
  'use strict';
  const CLIENT_ID = window.NB_CLIENT_ID || '';
  const ALLOW = (window.NB_ALLOW || []).map(s => s.toLowerCase());
  const SCOPE = 'https://www.googleapis.com/auth/drive.file openid email profile';
  const TK = 'nbGTok', FK = 'nbGFile', SK = 'nbGState', MK = 'nbGMe', CK = 'nbCache4';
  const TITLE = '我的記事本（App 資料）';
  const SHEETS = {
    events: {name: '行程', cols: ['id', 'date', 'time', 'title', 'type', 'course', 'note', 'link', 'done', 'source', 'updated'],
      head: ['id', '日期', '時間', '標題', '類型', '課程／分類', '備註', '連結', '完成', '來源', '更新時間']},
    notes: {name: '筆記', cols: ['id', 'title', 'course', 'tags', 'body', 'pinned', 'source', 'updated'],
      head: ['id', '標題', '分類', '標籤', '內容', '置頂', '來源', '更新時間']},
    todos: {name: '待辦', cols: ['id', 'title', 'due', 'done', 'pri', 'note', 'source', 'updated'],
      head: ['id', '待辦事項', '期限', '完成', '重要', '備註', '來源', '更新時間']},
    tools: {name: '工具', cols: ['id', 'name', 'desc', 'url', 'updated', 'icon'],
      head: ['id', '名稱', '說明', '網址', '更新時間', '圖示']},
    spend: {name: '記帳', cols: ['id', 'date', 'cat', 'item', 'amount', 'note', 'source', 'updated'],
      head: ['id', '日期', '類別', '項目', '金額', '備註', '來源', '更新時間']},
    brief: {name: '摘要', cols: ['id', 'date', 'body', 'updated'],
      head: ['id', '日期', '內容', '更新時間']},
    prefs: {name: '設定', cols: ['id', 'value', 'updated'],
      head: ['項目', '內容', '更新時間']}
  };
  const LS = {get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }};
  const err = m => { throw new Error(m); };
  const pad = n => String(n).padStart(2, '0');

  // ---------- 登入 ----------
  const redirectUri = () => location.origin + location.pathname;
  function getTok() { try { const o = JSON.parse(LS.get(TK) || 'null'); return o && o.t ? o : null; } catch (e) { return null; } }
  function signIn(opt) {
    opt = opt || {};
    if (!CLIENT_ID) err('尚未設定 Google 登入');
    const st = Math.random().toString(36).slice(2) + Date.now().toString(36);
    LS.set(SK, JSON.stringify({s: st, silent: !!opt.silent}));
    const tok = getTok();
    const p = new URLSearchParams({client_id: CLIENT_ID, redirect_uri: redirectUri(), response_type: 'token', scope: SCOPE, include_granted_scopes: 'true', state: st});
    if (opt.silent) p.set('prompt', 'none'); else if (opt.select) p.set('prompt', 'select_account');
    if (tok && tok.email) p.set('login_hint', tok.email);
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + p.toString();
    return new Promise(() => {});
  }
  function takeRedirect() {
    if (!/access_token=|error=/.test(location.hash)) return null;
    const h = new URLSearchParams(location.hash.slice(1));
    let st = null; try { st = JSON.parse(LS.get(SK) || 'null'); } catch (e) {}
    LS.set(SK, null);
    history.replaceState(null, '', location.pathname + location.search);
    if (!st || h.get('state') !== st.s) return {error: '登入狀態不符，請再試一次'};
    if (h.get('error')) return {error: h.get('error'), silent: st.silent};
    const old = getTok();
    LS.set(TK, JSON.stringify({t: h.get('access_token'), exp: Date.now() + (+h.get('expires_in') || 3600) * 1000 - 60e3, email: old ? old.email : ''}));
    return {ok: true, silent: !!st.silent};
  }
  async function ensureTok() {
    const t = getTok();
    if (t && t.exp > Date.now()) return t.t;
    if (!t) err('請先登入 Google');
    return signIn({silent: true});
  }
  function signOut() {
    const t = getTok();
    if (t && t.t) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(t.t), {method: 'POST'}).catch(() => {});
    [TK, FK, MK, CK].forEach(k => LS.set(k, null)); FILE = null;
  }
  async function gapi(url, opt) {
    opt = opt || {};
    const tok = await ensureTok();
    const r = await fetch(url, {method: opt.method || 'GET', headers: Object.assign({Authorization: 'Bearer ' + tok}, opt.body ? {'Content-Type': 'application/json'} : {}),
      body: opt.body ? JSON.stringify(opt.body) : undefined});
    if (r.status === 401) { const t = getTok(); if (t) { t.exp = 0; LS.set(TK, JSON.stringify(t)); } return signIn({silent: true}); }
    if (r.status === 204) return null;
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      if (r.status === 404 && opt.file) { LS.set(FK, null); FILE = null; }
      err(r.status === 429 ? 'Google 忙碌中，請稍後再試' : String((j.error && (j.error.message || j.error)) || ('HTTP ' + r.status)));
    }
    return j;
  }
  async function me(force) {
    let m = null; try { m = JSON.parse(LS.get(MK) || 'null'); } catch (e) {}
    if (m && !force && Date.now() - (m.at || 0) < 864e5) return m;
    const u = await gapi('https://openidconnect.googleapis.com/v1/userinfo');
    m = {email: (u.email || '').toLowerCase(), name: u.name || u.given_name || '', picture: u.picture || '', at: Date.now()};
    LS.set(MK, JSON.stringify(m));
    const o = getTok(); if (o) { o.email = m.email; LS.set(TK, JSON.stringify(o)); }
    return m;
  }
  const allowed = email => !ALLOW.length || ALLOW.includes(String(email || '').toLowerCase());

  // ---------- 資料檔 ----------
  let FILE = null;   // {id, sid:{events:sheetId,...}}
  async function sheetIds(id) {
    const meta = await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + id + '?fields=sheets.properties', {file: true});
    const sid = {};
    meta.sheets.forEach(s => { for (const k in SHEETS) if (SHEETS[k].name === s.properties.title) sid[k] = s.properties.sheetId; });
    return sid;
  }
  async function findFile() {
    if (FILE) return FILE;
    let id = LS.get(FK);
    if (!id) {
      const q = encodeURIComponent("appProperties has { key='nbApp' and value='1' } and trashed=false and mimeType='application/vnd.google-apps.spreadsheet'");
      const r = await gapi('https://www.googleapis.com/drive/v3/files?q=' + q + '&orderBy=createdTime&fields=files(id)&spaces=drive');
      id = r.files && r.files.length ? r.files[0].id : await createFile();
      LS.set(FK, id);
    }
    FILE = {id, sid: await sheetIds(id)};
    if (!LS.get('nbHead2')) {   // 舊檔的「工具」分頁補上「圖示」欄標題
      try { await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + id + '/values/' + encodeURIComponent('工具!F1') + '?valueInputOption=RAW', {method: 'PUT', file: true, body: {values: [['圖示']]}}); LS.set('nbHead2', '1'); } catch (e) {}
    }
    const miss = Object.keys(SHEETS).filter(k => FILE.sid[k] === undefined);
    if (miss.length) {   // 舊的資料檔少了新分頁（例如「待辦」）：補上
      await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + id + ':batchUpdate', {method: 'POST', file: true, body: {requests:
        miss.map(k => ({addSheet: {properties: {title: SHEETS[k].name, gridProperties: {frozenRowCount: 1}}}}))}});
      await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + id + '/values:batchUpdate', {method: 'POST', file: true, body: {valueInputOption: 'RAW',
        data: miss.map(k => ({range: SHEETS[k].name + '!A1', values: [SHEETS[k].head]}))}});
      FILE.sid = await sheetIds(id);
    }
    return FILE;
  }
  async function createFile() {
    const f = await gapi('https://www.googleapis.com/drive/v3/files?fields=id', {method: 'POST', body: {name: TITLE,
      mimeType: 'application/vnd.google-apps.spreadsheet', appProperties: {nbApp: '1'}}});
    const meta = await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + f.id + '?fields=sheets.properties');
    const first = meta.sheets[0].properties.sheetId;
    await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + f.id + ':batchUpdate', {method: 'POST', body: {requests: [
      {updateSheetProperties: {properties: {sheetId: first, title: '行程', gridProperties: {frozenRowCount: 1}}, fields: 'title,gridProperties.frozenRowCount'}},
      {addSheet: {properties: {title: '筆記', gridProperties: {frozenRowCount: 1}}}},
      {addSheet: {properties: {title: '待辦', gridProperties: {frozenRowCount: 1}}}},
      {addSheet: {properties: {title: '工具', gridProperties: {frozenRowCount: 1}}}},
      {addSheet: {properties: {title: '記帳', gridProperties: {frozenRowCount: 1}}}},
      {addSheet: {properties: {title: '摘要', gridProperties: {frozenRowCount: 1}}}},
      {addSheet: {properties: {title: '設定', gridProperties: {frozenRowCount: 1}}}},
      {addSheet: {properties: {title: '說明'}}}]}});
    await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + f.id + '/values:batchUpdate', {method: 'POST', body: {valueInputOption: 'RAW', data: [
      {range: '行程!A1', values: [SHEETS.events.head]},
      {range: '筆記!A1', values: [SHEETS.notes.head]},
      {range: '待辦!A1', values: [SHEETS.todos.head]},
      {range: '工具!A1', values: [SHEETS.tools.head]},
      {range: '記帳!A1', values: [SHEETS.spend.head]},
      {range: '摘要!A1', values: [SHEETS.brief.head]},
      {range: '設定!A1', values: [SHEETS.prefs.head]},
      {range: '說明!A1', values: [
        ['這份試算表由「我的記事本」App 建立，存你的行程、筆記和工具連結。Claude 也會直接在這裡新增、修改列。'],
        ['格式（Claude 寫入時照這個）：每列一筆，第一欄 id 要獨一無二（例如 c-20261210-1）。'],
        ['行程：日期 YYYY-MM-DD；時間 HH:MM 或留空＝整天；類型＝作業／考試／課程／活動／公告／股票／其他；完成＝TRUE 或 FALSE；來源＝手動、Claude、Gmail 等。'],
        ['筆記：標籤用逗號分隔；置頂＝TRUE 或 FALSE。工具：網址要 https 開頭。更新時間＝毫秒時間戳記。'],
        ['待辦：期限 YYYY-MM-DD 或空白；完成、重要＝TRUE 或 FALSE。'],
        ['工具＝App 裡的捷徑（圖示是縮小過的 JPEG data URL）。記帳：日期 YYYY-MM-DD、類別＝三餐／交通／飲料／房租／日用／其他、金額為數字。'],
        ['摘要：Claude 每天寫一則，id＝brief-YYYY-MM-DD；內容用「## 標題」分段。'],
        ['不要改分頁名稱、不要刪第一列標題。']]}]}});
    return f.id;
  }

  // ---------- 讀寫 ----------
  const toObj = (k, row) => {
    const o = {}; SHEETS[k].cols.forEach((c, i) => { o[c] = row[i] === undefined ? '' : String(row[i]); });
    if (k === 'spend') { o.amount = +String(o.amount).replace(/[^\d.-]/g, '') || 0; o.date = normDate(o.date); }
    if (k === 'brief') { o.date = normDate(o.date); }
    if (k === 'todos') { o.done = /^(true|1|是|v|✓)$/i.test(o.done); o.pri = /^(true|1|是|v|✓)$/i.test(o.pri); o.due = o.due ? normDate(o.due) : ''; }
    if (k === 'events') { o.done = /^(true|1|是|v|✓)$/i.test(o.done); o.date = normDate(o.date); }
    if (k === 'notes') { o.pinned = /^(true|1|是|v|✓)$/i.test(o.pinned); o.tags = o.tags ? o.tags.split(/[,，]/).map(s => s.trim()).filter(Boolean) : []; }
    o.updated = +o.updated || 0;
    return o;
  };
  const toRow = (k, o) => SHEETS[k].cols.map(c => {
    const v = o[c];
    if (c === 'tags') return (v || []).join(', ');
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    return v === undefined || v === null ? '' : String(v);
  });
  function normDate(v) {
    const s = String(v || '').trim();
    const m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    return m ? m[1] + '-' + pad(m[2]) + '-' + pad(m[3]) : s;
  }
  const lastCol = k => String.fromCharCode(64 + SHEETS[k].cols.length);
  async function loadAll() {
    const F = await findFile();
    const ranges = Object.keys(SHEETS).map(k => 'ranges=' + encodeURIComponent(SHEETS[k].name + '!A2:' + lastCol(k))).join('&');
    const r = await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + F.id + '/values:batchGet?' + ranges + '&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING', {file: true});
    const out = {};
    Object.keys(SHEETS).forEach((k, i) => {
      const vals = (r.valueRanges[i] && r.valueRanges[i].values) || [];
      out[k] = vals.filter(row => row && row[0]).map(row => toObj(k, row));
    });
    LS.set(CK, JSON.stringify(out));
    return out;
  }
  function cached() { try { return JSON.parse(LS.get(CK) || 'null'); } catch (e) { return null; } }
  async function rowOf(k, id) {   // 寫入前重新找這筆在第幾列（Claude 可能剛新增過）
    const F = await findFile();
    const r = await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + F.id + '/values/' + encodeURIComponent(SHEETS[k].name + '!A2:A'), {file: true});
    const ids = (r.values || []).map(x => String(x[0] || ''));
    const i = ids.indexOf(String(id));
    return i < 0 ? -1 : i + 2;
  }
  async function put(k, o) {
    const F = await findFile();
    o.updated = Date.now();
    const row = await rowOf(k, o.id), name = SHEETS[k].name;
    if (row > 0) await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + F.id + '/values/' + encodeURIComponent(name + '!A' + row + ':' + lastCol(k) + row) + '?valueInputOption=RAW',
      {method: 'PUT', file: true, body: {values: [toRow(k, o)]}});
    else await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + F.id + '/values/' + encodeURIComponent(name + '!A1') + ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',
      {method: 'POST', file: true, body: {values: [toRow(k, o)]}});
  }
  async function putMany(k, list) {   // 一次新增好幾列（自動待辦用）
    if (!list.length) return;
    const F = await findFile(), now = Date.now();
    await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + F.id + '/values/' + encodeURIComponent(SHEETS[k].name + '!A1') + ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',
      {method: 'POST', file: true, body: {values: list.map(o => { o.updated = now; return toRow(k, o); })}});
  }
  async function del(k, id) {
    const F = await findFile();
    const row = await rowOf(k, id);
    if (row < 0) return;
    await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + F.id + ':batchUpdate', {method: 'POST', file: true, body: {requests: [
      {deleteDimension: {range: {sheetId: F.sid[k], dimension: 'ROWS', startIndex: row - 1, endIndex: row}}}]}});
  }
  // ---------- 韭菜紀錄（只讀）：同一個 Google 登入用戶端建立的「韭菜紀錄（App 資料）」，拿來算交割提醒 ----------
  async function loadStock() {
    let id = LS.get('nbZqFile');
    if (!id) {
      const q = encodeURIComponent("appProperties has { key='zqApp' and value='1' } and trashed=false and mimeType='application/vnd.google-apps.spreadsheet'");
      const r = await gapi('https://www.googleapis.com/drive/v3/files?q=' + q + '&orderBy=createdTime&fields=files(id)&spaces=drive');
      if (!r.files || !r.files.length) return null;
      id = r.files[0].id; LS.set('nbZqFile', id);
    }
    let r;
    try { r = await gapi('https://sheets.googleapis.com/v4/spreadsheets/' + id + '/values:batchGet?ranges=' + encodeURIComponent('紀錄!A2:P') + '&ranges=' + encodeURIComponent('設定!A2:B') + '&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING'); }
    catch (e) { LS.set('nbZqFile', null); throw e; }
    const accts = {}; (r.valueRanges[1].values || []).forEach(x => { if (x[0] === 'accounts') { try { JSON.parse(x[1]).forEach(a => { accts[a.id] = a.name; }); } catch (e) {} } });
    const trades = (r.valueRanges[0].values || []).map(x => ({acct: accts[String(x[0] || 'main')] || (String(x[0] || 'main') === 'main' ? '主帳戶' : String(x[0])), d: normDate(x[2]), item: String(x[3] || '').trim(),
      name: String(x[4] || '').trim(), units: +x[5] || 0, price: +x[6] || 0, dt: x[10] === true || String(x[10]).toUpperCase() === 'TRUE', gross: +x[11] || 0, net: +x[15] || 0})).filter(t => t.d);
    return {id, trades};
  }
  const fileUrl = () => FILE ? 'https://docs.google.com/spreadsheets/d/' + FILE.id + '/edit' : '';

  window.NB = {signIn, signOut, takeRedirect, signedIn: () => !!getTok(), me, allowed, loadAll, cached, put, putMany, del, fileUrl, loadStock, ready: () => !!CLIENT_ID};
})();
