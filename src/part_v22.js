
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
const _settleOn = settleOn;
settleOn = function (d) { return settleLate(d) ? null : _settleOn(d); };

// ---------- 工具箱：在 App 裡全螢幕打開 ----------
const isSheet = u => /^https:\/\/docs\.google\.com\/spreadsheets\//.test(u);
function openTool(t) {
  const u = String(t.url || '').trim();
  if (u === 'nb:pw') { pwInit(); openPage('pw'); return; }
  if (u === 'nb:sched') { rSched(); openPage('sched'); return; }
  if (u === 'nb:sched') { rSched(); openPage('sched'); return; }
  if (u === 'nb:sched') { rSched(); openPage('sched'); return; }
  if (isSheet(u)) { openSheetApp(u); return; }
  const s = safeUrl(u); if (!s) return;
  $('#web-f').src = 'about:blank';
  $('#web-t').textContent = t.name || '';
  $('#web-x').dataset.url = s;
  openPage('web');
  requestAnimationFrame(() => { $('#web-f').src = s; });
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

// ---------- 內建工具：我的課表（115-2 初選，來源 2026-12-16 學校選課信；改課改這裡）----------
// d: 星期 1=一..5=五；p: 節次陣列；初選不代表選上，通識為志願待分發
const SCHED = [
  {name:'運動技能與涵養（初級羽球）', cls:'體必一B', type:'必修', cr:1, d:1, p:[3,4], room:'體育館', c:'#4ebe96'},
  {name:'英文（二）', cls:'化科A班', type:'必修', cr:2, d:1, p:[5,6], room:'思源416', c:'#479ffa'},
  {name:'會計學（一）', cls:'財工一A', type:'必修', cr:3, d:1, p:[7,8,9], room:'靜安253', c:'#ff7a6b'},
  {name:'無人機操作實務', cls:'財工一A', type:'選修', cr:3, d:2, p:[2,3,4], room:'一研102', c:'#ffa16c'},
  {name:'商業軟體數據分析', cls:'財工一A', type:'選修', cr:3, d:2, p:[5,6], room:'一研101', c:'#e0a93a'},
  {name:'閱讀與書寫（二）', cls:'閱讀與書寫一Dh', type:'必修', cr:2, d:2, p:[7,8], room:'伯鐸417', c:'#f08aa0'},
  {name:'商用數學（二）', cls:'財工一A', type:'必修', cr:3, d:3, p:[2,3,4], room:'靜安421', c:'#8ea6e6'},
  {name:'經濟學（二）', cls:'財工一A', type:'選修', cr:3, d:3, p:[5,6,7], room:'靜安151', c:'#5ac8d8'},
  {name:'商業軟體數據分析', cls:'財工一A', type:'選修', cr:3, d:3, p:[8], room:'一研101', c:'#e0a93a'},
  {name:'通識（志願序，待公布）', cls:'', type:'通識', cr:0, d:4, p:[3,4], room:'', c:'#b39ddb'},
  {name:'人工智慧簡介', cls:'財工一A', type:'選修', cr:2, d:5, p:[3,4], room:'一研101', c:'#66bb6a'},
];
const SCHED_T = {1:'08:10',2:'09:10',3:'10:10',4:'11:10',5:'13:10',6:'14:10',7:'15:10',8:'16:10',9:'17:10',10:'18:10',11:'19:10',12:'20:10'};
function rSched() {
  const days = ['一','二','三','四','五'], maxP = Math.max(...SCHED.flatMap(x => x.p)), todayD = (new Date().getDay() + 6) % 7 + 1;
  let h = '<div class="nb-sched"><table><thead><tr><th class="nb-scp">節</th>' + days.map((d, i) => `<th class="${todayD === i + 1 ? 'on' : ''}">週${d}</th>`).join('') + '</tr></thead><tbody>';
  const skip = new Set();
  for (let p = 1; p <= maxP; p++) {
    h += `<tr><td class="nb-scp"><b>${p}</b><span>${SCHED_T[p] || ''}</span></td>`;
    for (let d = 1; d <= 5; d++) {
      if (skip.has(d + '-' + p)) continue;
      const x = SCHED.find(s => s.d === d && s.p[0] === p);
      if (!x) { h += `<td class="${todayD === d ? 'on' : ''}"></td>`; continue; }
      x.p.slice(1).forEach(q => skip.add(d + '-' + q));
      h += `<td rowspan="${x.p.length}" class="${todayD === d ? 'on' : ''}"><div class="nb-scc" style="background:color-mix(in srgb,${x.c} 18%,transparent);border-color:color-mix(in srgb,${x.c} 45%,transparent)"><b>${esc(x.name)}</b><span>${esc(x.room)}</span></div></td>`;
    }
    h += '</tr>';
  }
  h += '</tbody></table></div>';
  const seen = new Set(), list = SCHED.filter(x => { const k = x.name + x.d; if (seen.has(x.name)) return false; seen.add(x.name); return true; });
  const total = list.reduce((a, x) => a + x.cr, 0);
  h += `<span class="note" style="padding:0 4px">115 學年度第 2 學期初選 ${list.length - 1} 門課、${total} 學分，另有通識志願序待公布（初選不代表選上，以教務處公告為準）。</span>`;
  h += '<div class="card col" style="gap:10px">' + SCHED.map(x => `<div class="nb-scl"><span class="nb-scd" style="background:${x.c}"></span><div class="col" style="gap:2px;min-width:0;flex:1"><b>${esc(x.name)}</b><span class="lbl">週${days[x.d - 1]} 第${x.p.join('、')}節 ${x.room ? ' · ' + esc(x.room) : ''}${x.cls ? ' · ' + esc(x.cls) : ''}${x.cr ? ' · ' + esc(x.type) + ' ' + x.cr + ' 學分' : ''}</span>${x.note ? `<span class="lbl" style="line-height:1.6">${esc(x.note)}</span>` : ''}</div></div>`).join('') + '</div>';
  $('#sched-body').innerHTML = h;
}
document.addEventListener('click', e => { if (e.target.closest('[data-sched]')) { rSched(); openPage('sched'); } });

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
  const am = s.match(new RegExp(`(${NUMRE})\\s*(元|塊|块|圓|圆|塊錢|元整)?`, 'g'));
  const cat = SPK.find(([, re]) => re.test(s));
  const amt = (() => { for (const a of am || []) { const mm = a.match(new RegExp(`(${NUMRE})\\s*(元|塊|块|圓|圆)?`)); const v = cnNum(mm[1]); if (!isNaN(v) && v > 0 && (mm[2] || cat)) { if (!mm[2] && new RegExp(`${mm[1]}\\s*(點|点|號|号|月|/|:)`).test(s)) continue; return v; } } return 0; })();
  if (amt && (cat || /元|塊|块/.test(s)) && !/考|作業|報告|繳交|截止/.test(s)) {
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
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  st.textContent = SR ? '按麥克風開始說話，說完再按一次。也可以直接打字。' : '這台裝置的 App 模式不支援網頁語音辨識：點輸入框，按鍵盤上的 🎤 用 iPhone 聽寫就可以。';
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
    if (!SR) { ta.focus(); return; }
    if (on) { rec && rec.stop(); return; }
    rec = new SR(); rec.lang = 'zh-TW'; rec.interimResults = true; rec.continuous = true; base = ta.value ? ta.value + '\n' : '';
    rec.onresult = ev => { let txt = ''; for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript; ta.value = base + txt; parse(); };
    rec.onerror = ev => { st.textContent = ev.error === 'not-allowed' ? '沒有麥克風權限：可以改用鍵盤上的 🎤 聽寫。' : '語音辨識停止了（' + ev.error + '），可以再按一次或用鍵盤聽寫。'; };
    rec.onend = () => { on = false; $('#v-mic').classList.remove('on'); };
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
