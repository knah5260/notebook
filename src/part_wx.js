function wxKind(code, night) {
  if ([95, 96, 99].includes(code)) return 'storm';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'rain';
  if ([45, 48].includes(code)) return 'fog';
  if (code === 3) return 'cloud';
  if (code === 2) return night ? 'night-cloud' : 'part';
  return night ? 'night' : 'sun';
}
let wxSceneKind = '';
function wxScene(kind) {   // 天氣動畫：太陽、雲、雨、雷、霧、星空（只動 transform／opacity，省電）
  if (kind === wxSceneKind) return; wxSceneKind = kind;
  const R = (a, b) => a + Math.random() * (b - a);
  let h = '';
  const clouds = n => { for (let i = 0; i < n; i++) h += `<i class="cl" style="top:${R(-10, 36).toFixed(1)}%;width:${R(130, 210).toFixed(0)}px;height:${R(46, 72).toFixed(0)}px;animation-duration:${R(40, 75).toFixed(1)}s;animation-delay:${-R(0, 70).toFixed(1)}s;opacity:${R(.35, .65).toFixed(2)}"></i>`; };
  if (kind === 'sun' || kind === 'part') h += '<i class="sun"><b></b></i>';
  if (kind === 'night' || kind === 'night-cloud') { h += '<i class="moon"></i>'; for (let i = 0; i < 20; i++) h += `<i class="st" style="left:${R(2, 98).toFixed(1)}%;top:${R(4, 72).toFixed(1)}%;animation-delay:${-R(0, 4).toFixed(2)}s;animation-duration:${R(2.5, 5).toFixed(2)}s"></i>`; }
  if (kind === 'part' || kind === 'night-cloud') clouds(2);
  if (kind === 'cloud' || kind === 'fog') clouds(4);
  if (kind === 'rain' || kind === 'storm') { clouds(3); for (let i = 0; i < 46; i++) h += `<i class="rn" style="left:${R(-5, 105).toFixed(1)}%;animation-delay:${-R(0, 1.2).toFixed(2)}s;animation-duration:${R(.55, .95).toFixed(2)}s;opacity:${R(.25, .6).toFixed(2)}"></i>`; }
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
  <div class="nb-hrs">${hrs.map(i => `<div><span>${+w.hourly.time[i].slice(11, 13)} 時</span><span class="ic">${(WX[w.hourly.weather_code[i]] || ['', '☁︎'])[1]}</span><b>${Math.round(w.hourly.temperature_2m[i])}°</b><span>${w.hourly.precipitation_probability[i]}%</span></div>`).join('')}</div>
  ${tip ? `<span class="nb-tip">${tip}</span>` : ''}`;
}
