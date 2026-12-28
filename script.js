// If the station data can't load, the words, pictures and links still work
function basic() {
  const show = () => { const v = document.querySelector(`.detail[data-view="${location.hash.slice(1)}"]`); document.querySelectorAll('[data-view]').forEach(s => s.hidden = v ? s !== v : s.dataset.view !== 'main'); if (v) scrollTo(0, 0); else document.getElementById(location.hash.slice(1))?.scrollIntoView(); };
  document.querySelector('.bill').classList.add('on'); addEventListener('hashchange', show); show();
  const p = document.createElement('p'), b = document.createElement('button'); p.className = 'oops'; p.setAttribute('role', 'alert'); b.type = 'button'; b.textContent = 'Reload'; b.onclick = () => location.reload();
  p.append("The station data didn't load, so the interactive parts are off.", b); document.body.append(p);
}
fetch('data/stations.json').then(r => { if (!r.ok) throw r.status; return r.json(); }).then(start).catch(basic);

function start(DATA) {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = DATA;
S.forEach(s => s.label = S.filter(o => o.name === s.name).length > 1 ? `${s.name} (${s.code})` : s.name);
const byName = n => S.find(s => s.name === n);

// ---------- The 85% trap: 272 training recordings (234 normal, 14 Side I, 24 Side II) ----------
{ // mark positions are scattered with a fixed seed, they are not the organiser's data
  let seed = 7; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647, bad = new Set(), box = $('#trap'), dots = box.querySelector('.dots'), key = $('#trapkey'), got = box.querySelector('.got');
  while (bad.size < 38) bad.add(Math.floor(rand() * 272));
  dots.innerHTML = Array.from({ length: 272 }, (_, i) => `<i${bad.has(i) ? ' class="f"' : ''} style="--c:${i % 34}"></i>`).join('');
  const KEY = 'Diamond: worn. Circle: normal. Hollow: wrong call. Positions are illustrative.', big = (n, t) => `<p class="fig"><b>${n}</b> ${t}</p>`;
  const START = ['', '272 marks, one per training recording. The worn ones are not shown yet.', 'Each mark is one recording from our training set. Positions are illustrative.', '<h3>Which ones are worn?</h3><p>You can\'t tell by looking. Pick an approach and see how it does.</p>'];
  const WAY = [
    ['n', '272 marks. 234 normal recordings called right. 38 worn ones called wrong.', KEY, `<h3>Looks great on paper</h3>${big('86%', 'of calls right (234 of 272)')}${big('0 of 38', 'worn recordings found')}<p>Most track is normal, so never looking still scores well.</p>`],
    ['w', '272 marks. 38 worn recordings called right. 234 normal ones called wrong.', KEY, `<h3>Finds it all, helps nobody</h3>${big('14%', 'of calls right (38 of 272)')}${big('38 of 38', 'worn recordings found')}<p>It also raises 234 false alarms, and can't say which side is worn.</p>`],
    ['', '272 marks, left blank for the model.', 'Marks are blank because I only show the model\'s overall scores.', `<h3>A fairer score shows the gap</h3><p>This one counts normal, Side I and Side II equally, so ignoring worn track costs you. It's called macro F1.</p><div class="bars"><div>Call everything normal, <b>0.31</b><i style="width:31%"></i></div><div>Our model, <b>0.81</b> by our own estimate<i class="hi" style="width:81%"></i></div></div><p class="src">The 0.31 covers all 272 recordings. Ours covers the ones from moving trains, each held back from the model while it learned: 0.806 (+/- 0.03). In the final test, on new recordings, it scored 0.888.</p>`]];
  const put = ([mode, label, k, html]) => { dots.dataset.on = mode; dots.setAttribute('aria-label', label); key.textContent = k; got.innerHTML = html; }, bs = [...box.querySelectorAll('.modes button')];
  bs.forEach((b, i) => b.onclick = () => { bs.forEach(x => x.setAttribute('aria-pressed', x === b)); put(WAY[i]); }); put(START);
}

// ---------- Hourly chart: average weekday taps, 5am to 11pm ----------
const CHART = `<div class="key2"><span>Arriving</span><span>Leaving</span></div>
<svg class="chart" viewBox="0 0 360 206" role="img" aria-label="Average weekday taps by hour, arriving and leaving"><rect x="41.7" y="24" width="55.3" height="158" fill="#EFE9E1"/><rect x="226.1" y="24" width="55.3" height="158" fill="#EFE9E1"/>
<text x="69.3" y="16" text-anchor="middle">Morning rush</text><text x="253.8" y="16" text-anchor="middle">Evening rush</text><path d="M5 182H355" stroke="#6B4A36"/>
<path class="i" fill="none" stroke="#A54624" stroke-width="2.5" stroke-dasharray="5 4" stroke-linejoin="round"/><path class="o" fill="none" stroke="#1F6F78" stroke-width="3" stroke-linejoin="round"/>
<text x="14" y="200">5am</text><text x="69.3" y="200" text-anchor="middle">8am</text><text x="143" y="200" text-anchor="middle">noon</text><text x="253.8" y="200" text-anchor="middle">6pm</text><text x="346" y="200" text-anchor="end">11pm</text></svg>
<div class="week"><span>Weekend</span><div class="track"><i></i><b></b></div><strong></strong></div>
<p class="src">Bar: a weekend day compared with a weekday (the line). The chart is scaled to the station's busiest hour.</p>`;
const path = a => 'M' + a.map((x, i) => (14 + i * 332 / 18).toFixed(1) + ' ' + (182 - x * 152).toFixed(1)).join('L');
const times = w => w >= 1.95 ? w.toFixed(1) : w.toFixed(2);
let last = Array(38).fill(0);
function chart(el) {
  el.innerHTML = CHART; let cur = last, raf;
  const put = v => { el.querySelector('.i').setAttribute('d', path(v.slice(0, 19))); el.querySelector('.o').setAttribute('d', path(v.slice(19))); cur = v; };
  return s => {
    const all = [...s.in, ...s.out], m = Math.max(...all), to = all.map(x => x / m), from = cur, t0 = performance.now();
    el.querySelector('.track i').style.width = Math.min(100, s.weekend / 2.2 * 100) + '%'; el.querySelector('strong').textContent = times(s.weekend) + 'x'; last = to;
    cancelAnimationFrame(raf); if (still) return put(to);
    (function tick(t) { const p = Math.min(1, Math.max(0, (t - t0) / 700)), e = 1 - (1 - p) ** 3; put(to.map((x, i) => from[i] + (x - from[i]) * e)); if (p < 1) raf = requestAnimationFrame(tick); })(t0);
  };
}
const THREE = [
  ['Raffles Place', 'Raffles Place is where people work', 'They arrive in the morning and leave in the evening. On weekends the station carries 0.29 times its weekday traffic.'],
  ['Orchard', 'Orchard looks the same at 8am', 'People arrive in the morning here too. Weekends separate the two: Orchard gets busier, at 1.17 times its weekday traffic.'],
  ['Gardens by the Bay', 'Gardens by the Bay fills up twice', 'More people arrive than leave in both rush hours. Stadium is the only other station that clearly does this. Weekends are twice as busy.']];
const c1 = chart($('#c1'));
function three(k) { $$('.pick button').forEach((b, i) => b.setAttribute('aria-pressed', i === k)); $('#h').textContent = THREE[k][1]; $('#p').textContent = THREE[k][2]; c1(byName(THREE[k][0])); }
$$('.pick button').forEach((b, i) => b.onclick = () => three(i)); three(0);

// ---------- The network, drawn as a diagram in the real line colours ----------
// Each token is a bend "x,y" or a fixed station "x,y=CODE". Stations in between are spaced evenly. "a45" is a point on the Circle Line.
const COLOR = { NS: '#E1251B', EW: '#00A24E', CG: '#00A24E', NE: '#A13CC4', CC: '#FFA300', DT: '#1E7BE0', TE: '#A9683A', BP: '#8A948C', SE: '#8A948C', SW: '#8A948C', PE: '#8A948C', PW: '#8A948C' };
const ROUTE = {
  BP: '250,215=NS4 340,215=BP6 360,195 360,150 300,150 300,185 322,203 340,215=BP6',
  SW: '740,127=STC 640,127 625,112 625,92 640,77 705,77 722,94 722,109 740,127=STC', SE: '740,127=STC 840,127 855,112 855,92 840,77 775,77 758,94 758,109 740,127=STC',
  PW: '740,50=PTC 650,50 640,40 640,20 650,10 715,10 722,17 722,32 740,50=PTC', PE: '740,50=PTC 840,50 850,40 850,20 840,10 765,10 758,17 758,32 740,50=PTC',
  CC: '580,350=CC1 612,350 686,424 a-25=CC4 a18=CC9 a28=CC10 a55=CC13 a90=CC15 a118=CC17 a145=CC19 a185=CC22 a245=CC29 a312=CC33 a324=CC34 a335=CC4',
  TE: '340,30=TE1 340,70=TE2 353,70 478,195=TE9 478,250=TE11 478,278 520,320=TE14 520,440=TE17 560,480 677,480=TE20 750,480 780,450 950,450=TE29',
  DT: '340,215=DT1 320,235 320,290 340,310 357,310 417,250=DT9 456,250=DT10 500,250 520,270=DT11 530,280 570,280 590,300 600,300=DT12 615,300 645,330 645,355 655,365=DT14 a-25=DT15 a324=DT16 697,458 608,458 560,410=DT19 548,398 548,390=DT20 548,383 560,371 600,371=DT21 611,371 a28=DT26 752,230 920,230=DT32 955,265 955,321 930,346=DT35',
  NE: '486,509=NE1 486,474 520,440=NE3 530,440 560,410=NE4 580,390 580,350=NE6 580,320 600,300=NE7 600,240 633,207 a55=NE12 740,127=NE16 740,50=NE17 740,12=NE18',
  CG: '880,296=EW4 930,346=CG1 965,381=CG2',
  EW: '920,185=EW1 920,230=EW2 920,256 880,296=EW4 a18=EW8 655,365=EW12 625,395=EW13 625,428=EW14 613,440 520,440=EW16 500,440 425,365 a185=EW21 305,365 250,310=EW24 60,310 40,330 40,430=EW33',
  NS: '250,310=NS1 250,215=NS4 250,160 340,70=NS9 500,70 560,130 a90=NS17 560,230 520,270=NS21 520,320=NS22 550,320 580,350=NS24 625,395=NS25 625,428=NS26 677,480=NS27 677,530=NS28'
};
const W = 1010, H = 590, at = {}; S.forEach(s => s.code.split('/').forEach(c => at[c] = s));
const onRing = a => [560 + 175 * Math.cos(a * Math.PI / 180), 380 - 175 * Math.sin(a * Math.PI / 180)];
const NET = Object.entries(ROUTE).map(([line, text]) => {
  const pts = []; let ang = null;
  for (const tok of text.split(' ')) {
    const [p, code] = tok.split('=');
    if (p[0] === 'a') { const a = +p.slice(1); if (line === 'CC' && ang !== null) for (let k = ang + 2; k < a; k += 2) pts.push([...onRing(k)]); ang = a; pts.push([...onRing(a), code]); }
    else { const [x, y] = p.split(',').map(Number); pts.push([x, y + 30, code]); }
  }
  let from = null, run = [];
  pts.forEach((p, i) => { // place the stations that sit between two fixed ones
    run.push(p); if (!p[2]) return; const s = at[p[2]]; if (s) { s.x = p[0]; s.y = p[1]; }
    if (from) {
      const num = c => { const m = c.match(/^([A-Z]+)(\d+)$/); return m && m[1] === line ? +m[2] : null; }; let a = num(from), b = num(p[2]);
      if (a === null) a = 0; if (line === 'CC' && from === 'CC34') b = 35; else if (b === null || (line === 'BP' && from === 'BP6')) b = 99; if (line === 'BP' && from === 'NS4') { a = 1; b = 6; }
      const mid = Object.keys(at).filter(c => { const n = num(c); return n !== null && n > Math.min(a, b) && n < Math.max(a, b); }).sort((x, y) => (num(x) - num(y)) * (a < b ? 1 : -1));
      const seg = run.slice(1).map((q, k) => Math.hypot(q[0] - run[k][0], q[1] - run[k][1])), all = seg.reduce((x, y) => x + y, 0);
      mid.forEach((c, k) => { let d = all * (k + 1) / (mid.length + 1), j = 0; while (d > seg[j]) d -= seg[j++]; const f = d / seg[j]; at[c].x = run[j][0] + (run[j + 1][0] - run[j][0]) * f; at[c].y = run[j][1] + (run[j + 1][1] - run[j][1]) * f; });
    }
    from = p[2]; run = [p];
  });
  let d = `M${pts[0][0]} ${pts[0][1]}`; // soften the bends
  for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, r1 = Math.min(9, l1 / 2) / l1, r2 = Math.min(9, l2 / 2) / l2; d += `L${(b[0] - (b[0] - a[0]) * r1).toFixed(1)} ${(b[1] - (b[1] - a[1]) * r1).toFixed(1)}Q${b[0].toFixed(1)} ${b[1].toFixed(1)} ${(b[0] + (c[0] - b[0]) * r2).toFixed(1)} ${(b[1] + (c[1] - b[1]) * r2).toFixed(1)}`; }
  const e = pts.at(-1); return { line, d: d + `L${e[0].toFixed(1)} ${e[1].toFixed(1)}`, color: COLOR[line], thin: 'BP SE SW PE PW'.includes(line) };
});
const netSVG = NET.map(n => `<path class="ln${n.thin ? ' thin' : ''}" d="${n.d}" stroke="${n.color}"/>`).join('');
const inter = s => new Set(s.code.split('/').map(c => c.replace(/\d+/, '')).filter(c => c !== 'CG')).size > 1;

// ---------- The map you can use ----------
const NAMES = { 'Woodlands': [-13, 4, 'end'], 'Jurong East': [-10, 24, 'end'], 'Bishan': [13, -10, 'start'], 'Punggol': [13, 22, 'start'], 'Tampines': [-12, -12, 'end'], 'Changi Airport': [14, 28, 'end'], 'HarbourFront': [-12, 20, 'end'], 'Marina Bay': [13, 24, 'start'], 'Buona Vista': [-12, 24, 'end'], 'Paya Lebar': [14, 24, 'start'], 'Tuas Link': [14, 5, 'start'], 'Pasir Ris': [-12, 4, 'end'], 'Choa Chu Kang': [-13, 5, 'end'] };
const map = $('#map');
map.innerHTML = netSVG + S.map((s, i) => `<g class="m${inter(s) ? ' x' : ''}"><circle r="${inter(s) ? 6.5 : 4}"/></g>`).join('') + Object.entries(NAMES).map(([n, [dx, dy, a]]) => { const s = byName(n); return `<text class="nm" x="${s.x + dx}" y="${s.y + dy}" text-anchor="${a}">${n}</text>`; }).join('') + '<text class="tag"></text>';
const marks = $$('#map .m'), tag = map.querySelector('.tag');
let vb = [0, 0, W, H], sel = null, vraf, game = null, filter = 'all';
function frame(v) {
  vb = v; map.setAttribute('viewBox', v.map(n => n.toFixed(1)).join(' '));
  const px = v[2] / (map.clientWidth || 800), zoom = W / v[2], k = zoom > 1 ? px * 1.2 * (1 + (zoom - 1) * .22) : 1; map.classList.toggle('near', zoom > 1.2);
  marks.forEach((m, i) => m.setAttribute('transform', `translate(${S[i].x.toFixed(1)} ${S[i].y.toFixed(1)}) scale(${(k * (S[i] === sel ? 1.7 : filter !== 'all' && !game && match(S[i]) ? 1.55 : 1)).toFixed(3)})`));
  if (sel) tag.setAttribute('transform', `translate(${sel.x} ${sel.y - k * 22}) scale(${px})`);
}
function fly(s) {
  const w = s ? W / 4.5 : W, h = s ? H / 4.5 : H, to = s ? [s.x - w / 2, s.y - h / 2, w, h] : [0, 0, W, H], from = vb, t0 = performance.now();
  $('#whole').hidden = !s || !!game; cancelAnimationFrame(vraf);
  if (still) return frame(to);
  (function tick(t) { const p = Math.min(1, Math.max(0, (t - t0) / 900)), e = p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2; frame(to.map((x, i) => from[i] + (x - from[i]) * e)); if (p < 1) vraf = requestAnimationFrame(tick); })(t0);
}
const match = s => filter === 'all' || (filter === 'weekend' ? s.weekend > 1 : s.group === filter);
const lift = () => marks.forEach((m, i) => { m.classList.toggle('sel', S[i] === sel); if (S[i] === sel) map.insertBefore(m, tag); });
const dim = () => { map.classList.toggle('filtered', filter !== 'all' && !game); marks.forEach((m, i) => { const on = game || match(S[i]); m.classList.toggle('dim', !on); m.classList.toggle('lit', !game && filter !== 'all' && on); }); frame(vb); };

const pct = s => Math.round((1 + Math.abs(s.am)) / 2 * 100);
function clue(s) {
  const who = `${pct(s)}% of morning rush taps are people ${s.am < 0 ? 'leaving' : 'arriving'}`;
  if (s.group === 'residential') return `${who}, so this is mostly a place people live.`;
  if (s.group === 'job') return s.weekend > 1 ? `${who}, and weekends are busier. That makes it a destination.` : `${who}, so this is mostly a place people work or study.`;
  return s.weekend > 1 ? 'Morning arrivals and departures are close to even, and weekends are busier.' : 'Morning arrivals and departures are close to even, so it mixes homes with other uses.';
}
const TYPE = { residential: 'Residential', mixed: 'Mixed', job: 'Job centre' }, panel = $('#panel');
let draw;
function idle() { panel.innerHTML = '<h3>Tap anywhere on the map</h3><p>It picks the nearest station. You can also search by name, or use the buttons to see one type at a time.</p>'; draw = null; }
function pick(s) {
  sel = s; tag.textContent = s.label; lift();
  if (!draw) { panel.innerHTML = '<div aria-live="polite"><h3></h3><p class="ty"></p><p class="cl"></p></div><div class="ch"></div>'; draw = chart(panel.querySelector('.ch')); }
  panel.querySelector('h3').textContent = s.label; panel.querySelector('.ty').textContent = `${TYPE[s.group]}${s.weekend > 1 ? ', busier on weekends' : ''}. ${s.lines.join(', ')}`; panel.querySelector('.cl').textContent = clue(s);
  draw(s); fly(s);
}
const nearest = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(map.getScreenCTM().inverse()); return S.filter(match).reduce((a, b) => Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b); };
map.onpointermove = e => { if (game || sel || e.pointerType !== 'mouse') return; const s = nearest(e); tag.textContent = s.label; const px = vb[2] / (map.clientWidth || 800); tag.setAttribute('transform', `translate(${Math.max(70, Math.min(W - 70, s.x))} ${s.y - 14}) scale(${px})`); map.classList.add('hover'); marks.forEach((m, i) => m.classList.toggle('hot', S[i] === s)); };
map.onpointerleave = () => { map.classList.remove('hover'); marks.forEach(m => m.classList.remove('hot')); if (!sel) tag.textContent = ''; };
map.onclick = e => {
  if (game) return;
  pick(nearest(e));
};
function whole() { sel = null; lift(); tag.textContent = ''; $('#find').value = ''; idle(); fly(null); }
$('#whole').onclick = whole;
$('#names').innerHTML = S.map(s => s.label).sort().map(n => `<option value="${n}">`).join('');
$('#find').oninput = $('#find').onchange = e => { const q = e.target.value.trim().toLowerCase(), s = S.find(x => x.label.toLowerCase() === q); if (s && s !== sel) { if (!match(s)) setFilter('all'); pick(s); } };
const count = f => S.filter(s => f === 'weekend' ? s.weekend > 1 : s.group === f).length;
[['residential', 'Residential'], ['mixed', 'Mixed'], ['job', 'Job centre'], ['weekend', 'Busier on weekends']].forEach(([f, n]) => {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.f = f; b.setAttribute('aria-pressed', false);
  b.innerHTML = `${n} <span>${count(f)}</span>`;
  b.onclick = () => setFilter(filter === f ? 'all' : f); $('#tools').append(b);
});
function setFilter(f) { filter = f; $$('#tools button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f)); dim(); }

// ---------- Guess the station: 5 of these 10 each game ----------
const FACT = {
  'Buangkok': 'It was ready in 2003 but stayed closed until January 2006. In 2005, eight white cardboard elephants appeared nearby in protest.',
  'Bishan': 'It stands on the site of a former Chinese cemetery.',
  'Toa Payoh': 'It opened on 7 November 1987, the first day of the MRT.',
  'Bras Basah': 'One of its escalators is 41 metres long. The ride takes about a minute.',
  'Novena': 'Its working name was Thomson. It was renamed in 1982 after the nearby Novena Church.',
  'Stadium': "Its building won Design of the Year at the 2010 President's Design Award.",
  'Changi Airport': 'A 150 metre bridge runs above the platform and links two terminals.',
  'Gardens by the Bay': 'My photo on the home page was taken here.',
  'Raffles Place': 'About 18,000 people tap in between 6pm and 7pm on an average weekday.',
  'Marina South Pier': "It's the southern end of the North-South Line, right by the ferries."
};
const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
function options(s) { // nearby stations, choosing ones with a different pattern first so the chart helps
  const near = S.filter(o => o.name !== s.name).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y)).slice(0, 22);
  const differ = near.filter(o => o.group !== s.group || (o.weekend > 1) !== (s.weekend > 1));
  return shuffle([s, ...shuffle((differ.length >= 3 ? differ : near).slice(0, 7)).slice(0, 3)]);
}
function round() {
  const s = byName(game.list[game.n]); sel = s; tag.textContent = '?'; tag.setAttribute('class', 'tag q'); lift();
  panel.innerHTML = `<h3 tabindex="-1">What's this station?</h3><p>Station ${game.n + 1} of ${game.list.length}. Use the map and its daily pattern.</p><div class="opts"></div><div class="res" aria-live="polite"></div><div class="ch"></div>`;
  chart(panel.querySelector('.ch'))(s); fly(s);
  options(s).forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.label; b.onclick = () => answer(b, o, s); panel.querySelector('.opts').append(b); });
}
function answer(b, o, s) {
  const ok = o === s; game.score += ok; tag.textContent = s.label; tag.setAttribute('class', 'tag'); frame(vb);
  [...panel.querySelectorAll('.opts button')].forEach(x => { x.disabled = true; if (x.textContent === s.label) x.className = 'yes'; else if (x !== b) x.hidden = true; }); if (!ok) b.className = 'no';
  panel.querySelector('.res').innerHTML = `<p><b>${ok ? 'Yes, it is' : "Not quite. It's"} ${s.label}.</b> ${clue(s)}</p><p class="fact"><b>Fun fact:</b> ${FACT[s.name]}</p>`;
  const n = document.createElement('button'); n.type = 'button'; n.className = 'next'; n.textContent = game.n + 1 < game.list.length ? 'Next station' : 'See my score';
  n.onclick = () => { game.n++; game.n < game.list.length ? round() : over(); panel.querySelector('h3').focus({ preventScroll: true }); if (panel.getBoundingClientRect().top < 0 || innerWidth < 960) map.scrollIntoView({ block: 'start' }); };
  panel.querySelector('.res').append(n); n.focus({ preventScroll: true });
}
function over() {
  sel = null; lift(); tag.textContent = ''; fly(null);
  panel.innerHTML = `<h3 tabindex="-1">You got ${game.score} of ${game.list.length}</h3><p>${game.score > 3 ? 'You know your way around.' : 'The evening rush is a good clue to look at next time.'}</p><button type="button" class="next">Play again</button>`;
  panel.querySelector('.next').onclick = () => mode(true);
}
function mode(play) {
  $('#mg').setAttribute('aria-pressed', play); $('#mx').setAttribute('aria-pressed', !play); $('#tools').hidden = play; map.classList.toggle('play', play);
  game = play ? { list: shuffle(Object.keys(FACT)).slice(0, 5), n: 0, score: 0 } : null; tag.setAttribute('class', 'tag'); dim(); play ? round() : whole();
}
$('#mg').onclick = () => mode(true); $('#mx').onclick = () => mode(false);
idle(); frame(vb); new ResizeObserver(() => frame(vb)).observe(map);

// ---------- Movement helpers. One pause button stops everything ----------
let held = still; const loops2 = [];
function loop(el, step) { // runs only while the element is on screen
  const me = { on: false, el }; let id, last;
  const tick = t => { if (!me.on || held) { id = 0; return; } step(Math.min(.05, (t - (last ?? t)) / 1000), t / 1000); last = t; id = requestAnimationFrame(tick); };
  me.wake = () => { if (me.on && !held && !id) { last = undefined; id = requestAnimationFrame(tick); } };
  new IntersectionObserver(([e]) => { me.on = e.isIntersecting; me.wake(); }, { threshold: .15 }).observe(el); loops2.push(me); return me;
}
const ICON = { stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg>', play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3l15 9-15 9z"/></svg>' };
const hold = $('#hold'), setHold = v => { held = v; hold.innerHTML = v ? ICON.play : ICON.stop; hold.ariaLabel = v ? 'Play movement' : 'Pause movement'; document.documentElement.classList.toggle('hold', v); loops2.forEach(l => l.wake()); };
hold.onclick = () => setHold(!held); setHold(still);
const fit = c => { const d = Math.min(2, devicePixelRatio), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; };


// ---------- Changing words: they rest on "useful." while the bird is out, so only one thing moves at a time ----------
let useful = true, birdOut = false;
{
  const words = $$('#flip span'); let w = words.length - 1, left = 2.6;
  loop($('#home'), dt => { if (birdOut) return; left -= dt; if (left > 0) return; const n = (w + 1) % words.length; words.forEach((e, i) => e.className = i === n ? 'on' : i === w ? 'gone' : ''); w = n; useful = n === words.length - 1; left = useful ? 5.5 : 2.8; });
}

// ---------- Lost arrows: wherever you point, everyone turns that way ----------
{
  const k = $('#knot'), c = k.querySelector('canvas'); let dots = [], size = '', aim = null, now2 = 0, ping = 0;
  const setup = (w, h) => { const big = k.classList.contains('big'), gap = big ? Math.max(54, Math.min(84, w / 15)) : 40, nx = Math.ceil(w / gap), ny = Math.ceil(h / gap); dots = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) dots.push({ x: (i + .5) * w / nx, y: (j + .5) * h / ny, a: Math.random() * 6.28, v: 0, home: Math.random() * 6.28, s: .4 + Math.random() * .8, g: gap }); };
  const step = dt => {
    const [g, w, h] = fit(c), key = w + 'x' + h; if (key !== size) { size = key; setup(w, h); } now2 += dt; ping = Math.max(0, ping - dt * 2.2);
    g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
    for (const d of dots) {
      const far = aim ? Math.hypot(aim.x - d.x, aim.y - d.y) : 0, goal = aim ? Math.atan2(aim.y - d.y, aim.x - d.x) : d.home + Math.sin(now2 * d.s + d.home * 3) * 1.4;
      const off = Math.atan2(Math.sin(goal - d.a), Math.cos(goal - d.a)), pull = aim ? 150 : 14; d.v += (off * pull - d.v * (aim ? 13 : 5)) * dt; d.a += d.v * dt; if (still) d.a = goal;
      const L = d.g * .3, hd = L * .62, lit = aim ? Math.max(.4, 1 - far / Math.max(w, h) * .75) : .5;
      g.save(); g.translate(d.x, d.y); g.rotate(d.a); g.globalAlpha = lit; g.lineWidth = d.g * .085; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.moveTo(L - hd, -hd); g.lineTo(L, 0); g.lineTo(L - hd, hd); g.stroke(); g.restore();
    }
    if (aim) { g.fillStyle = '#FFD9C2'; g.beginPath(); g.arc(aim.x, aim.y, 9 + ping * 16, 0, 7); g.fill(); }
  };
  const l = loop(k, step), at2 = e => { const b = k.getBoundingClientRect(); if (!aim) ping = 1; aim = { x: e.clientX - b.left, y: e.clientY - b.top }; if (held) step(0); };
  k.onpointermove = at2; k.onpointerdown = e => { ping = 1; at2(e); }; k.onpointerleave = e => { if (e.pointerType === 'mouse') { aim = null; if (held) step(0); } };
  k.addEventListener('zoomed', e => { aim = e.detail ? { x: k.clientWidth * .72, y: k.clientHeight * .38 } : null; ping = 1; if (held) step(0); }); new ResizeObserver(() => held && step(0)).observe(k); step(0);
}

// ---------- Squash: it plays itself until you take over ----------
{
  const box = $('#squash'), c = box.querySelector('canvas'), msg = $('#rally'); let x = .5, y = .3, vx = .34, vy = .52, r = .5, mine = -9, hits = 0, best = 0, clock = 0, squash = 0;
  const step = dt => {
    const [g, w, h] = fit(c), floor = box.querySelector('.cap').offsetTop - 24, R = 9, half = Math.min(34, w * .17); clock += dt; const you = clock - mine < 3;
    x += vx * dt; y += vy * dt; if (x * w < R) { x = R / w; vx = Math.abs(vx); } if (x * w > w - R) { x = 1 - R / w; vx = -Math.abs(vx); } if (y * h < 14 + R) { y = (14 + R) / h; vy = Math.abs(vy); squash = 1; }
    if (!you) r += (x - r) * Math.min(1, dt * 7); r = Math.max(half / w, Math.min(1 - half / w, r));
    if (vy > 0 && y * h > floor - R && y * h < floor + 16 && Math.abs(x - r) * w < half + R) { vy = -Math.min(1.15, Math.abs(vy) * (you ? 1.05 : 1)); vx = Math.max(-.9, Math.min(.9, (x - r) * w / half * .6 + vx * .4)); squash = 1; if (you) { hits++; best = Math.max(best, hits); msg.textContent = `Rally: ${hits}${best > hits ? `. Best: ${best}` : ''}`; } }
    if (y * h > h + 20) { x = .5; y = .25; vy = .52; vx = Math.random() < .5 ? .3 : -.3; if (hits) msg.textContent = `Out! You got ${hits}. Best: ${best}`; hits = 0; }
    squash = Math.max(0, squash - dt * 5);
    g.strokeStyle = 'rgb(255 253 249 / .4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h * .44); g.lineTo(w, h * .44); g.moveTo(w / 2, h * .44); g.lineTo(w / 2, floor + 6); g.stroke(); g.fillStyle = '#F0946A'; g.fillRect(0, 0, w, 6 + squash * 3);
    g.fillStyle = '#FFFDF9'; g.beginPath(); g.roundRect ? g.roundRect(r * w - half, floor, half * 2, 9, 5) : g.rect(r * w - half, floor, half * 2, 9); g.fill(); g.fillStyle = '#33241B'; g.beginPath(); g.ellipse(x * w, y * h, R * (1 + squash * .35), R * (1 - squash * .25), 0, 0, 7); g.fill();
  };
  const l = loop(box, step), take = v => { r = Math.max(.08, Math.min(.92, v)); mine = clock; }; new ResizeObserver(() => held && step(0)).observe(box);
  box.onpointermove = e => { if (!box.classList.contains('big')) return; const b = box.getBoundingClientRect(); take((e.clientX - b.left) / b.width); };
  box.onkeydown = e => { if (!box.classList.contains('big')) return; const d = { ArrowLeft: -.13, ArrowRight: .13 }[e.key]; if (d) { e.preventDefault(); take(r + d); } };
}

// ---------- A six letter puzzle ----------
{
  const L = [...'MSPIEL'], g = $('.let'), w = $('#word'); let from = -1;
  g.innerHTML = L.map(l => `<button type="button" aria-pressed="false">${l}</button>`).join(''); const bs = [...g.children];
  bs.forEach((b, i) => b.onclick = () => {
    if (w.classList.contains('won')) return; if (from < 0) { from = i; return b.setAttribute('aria-pressed', true); }
    const a = bs[from]; a.setAttribute('aria-pressed', false); if (from !== i) { const dx = b.offsetLeft - a.offsetLeft;[a.textContent, b.textContent] = [b.textContent, a.textContent]; if (!still) { a.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,1.3,.4,1)' }); b.animate([{ transform: `translateX(${-dx}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,1.3,.4,1)' }); } } from = -1;
    if (bs.map(x => x.textContent).join('') === 'SIMPLE') { w.classList.add('won'); $('#wh').textContent = "That's how I like things."; $('#wm').innerHTML = 'My daily three: <a href="https://www.sporcle.com/groups/acrostics/">Sporcle</a>, <a href="https://krillion.io/">Krillion</a> and Jetish.'; if (!still) bs.forEach((x, k) => x.animate([{ transform: 'none' }, { transform: 'translateY(-.8rem)' }, { transform: 'none' }], { duration: 420, delay: 300 + k * 60, easing: 'ease-out' })); }
  });
}


// ---------- About me: a tile zooms up to fill the screen ----------
let openTile = null;
function zoomTile(t, on, quick) {
  if (on === (openTile === t)) return;
  const run = () => { if (openTile && openTile !== t) shutNow(openTile); t.classList.toggle('big', on); openTile = on ? t : null; $$('.t').forEach(x => { x.querySelector('.open').hidden = on; x.querySelector('.more').hidden = x.querySelector('.shut').hidden = !(on && x === t); }); $('#squash').tabIndex = openTile?.id === 'squash' ? 0 : -1; t.dispatchEvent(new CustomEvent('zoomed', { detail: on })); (on ? t.querySelector('.shut') : t.querySelector('.open')).focus({ preventScroll: true }); };
  const shutNow = x => { x.classList.remove('big'); x.dispatchEvent(new CustomEvent('zoomed', { detail: false })); };
  if (still || quick || !document.startViewTransition) return run();
  t.style.viewTransitionName = 'tile'; const v = document.startViewTransition(run); v.ready.catch(() => {}); v.finished.catch(() => {}).finally(() => t.style.viewTransitionName = '');
}
$$('.t').forEach(t => { t.querySelector('.open').onclick = () => zoomTile(t, true); t.querySelector('.shut').onclick = () => zoomTile(t, false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && openTile) zoomTile(openTile, false); });

// ---------- Projects ----------
const PROJ = ['mrt', 'nebula', 'japbot']; let act = 0;
function shelf(id, first, changed) { // hover, tap or tab along the row to change the big picture
  const bills = $$(`#${id} .bill`), reel = $$(`#${id} .row > *`); let cur = -1, wait;
  const show = i => { cur = i; changed?.(i); const row = reel[i].parentElement; row.scrollTo({ left: reel[i].offsetLeft - 60, behavior: still ? 'auto' : 'smooth' }); bills.forEach((x, k) => { x.classList.toggle('on', k === i); x.inert = k !== i; }); reel.forEach((x, k) => { x.classList.toggle('on', k === i); if (x.tagName === 'BUTTON') x.setAttribute('aria-pressed', k === i); }); };
  reel.forEach((b, i) => { b.onpointerenter = e => { if (e.pointerType === 'mouse' && i !== cur) { clearTimeout(wait); wait = setTimeout(() => show(i), 140); } }; b.onpointerleave = () => clearTimeout(wait); b.onfocus = () => b.matches(':focus-visible') && show(i); b.onclick = e => { clearTimeout(wait); if (i !== cur) { e.preventDefault(); show(i); } }; });
  show(first); return { reel, show };
}
const { reel, show: feature } = shelf('projects', 0, i => { act = i; loops2.forEach(l => l.wake()); });
$('#thumbmap').innerHTML = netSVG;
{ // an average weekday on the network, from the real hourly taps
  const c = $('#day'), top = Math.max(...S.flatMap(s => [...s.in, ...s.out])), paths = NET.map(n => ({ ...n, p: new Path2D(n.d) })); let h = 2.6, lastH = -1;
  const step = dt => {
    if (act !== 0) return; h = (h + dt * .9) % 18; const [g, w, ht] = fit(c), wide = w >= 960, side = !wide && ht < 480 && w > ht, bw = wide ? Math.min(w * .66, (ht - 230) * W / H) : side ? Math.min(w * .6, (ht - 110) * W / H) : w * 1.25, k = bw / W, ox = wide || side ? w - bw - w * .015 : -w * .16, oy = wide ? 56 : side ? 44 : 104, a = Math.floor(h), f = h - a;
    g.save(); g.translate(ox, oy); g.scale(k, k); g.lineJoin = 'round'; for (const n of paths) { g.globalAlpha = .55; g.strokeStyle = n.color; g.lineWidth = n.thin ? 2.5 : 5; g.stroke(n.p); } g.globalAlpha = 1;
    for (const s of S) { const i = s.in[a] + (s.in[a + 1] - s.in[a]) * f, o = s.out[a] + (s.out[a + 1] - s.out[a]) * f, n = o - i, R = 2.4 + Math.sqrt(Math.abs(n) / top) * 34; g.fillStyle = n > 0 ? 'rgb(255 255 255 / .92)' : 'rgb(20 20 20 / .8)'; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.arc(s.x, s.y, R, 0, 7); g.fill(); g.stroke(); }
    g.restore(); const hh = 5 + a; if (hh !== lastH) { lastH = hh; $('#hr').textContent = hh === 12 ? 'noon' : hh > 12 ? hh - 12 + 'pm' : hh + 'am'; }
  };
  loop($('#projects'), step); if (still) step(0); new ResizeObserver(() => step(0)).observe(c);
}

// ---------- JapBot demo: the same steps and checks as the bot's index.js, with tidied replies ----------
{
  const box = $('#chat'), log = box.querySelector('.log'), input = box.querySelector('input'), st = box.querySelector('.st'), cmds = $('#cmds'), mn = box.querySelector('.mn'), body = $('.book tbody'), RATE = .008, rows = [];
  const CATS = [['\u{1F354} Food', 'food'], ['\u{1F686} Transport', 'transport'], ['\u{1F39F} Activities', 'activities'], ['\u{1F6CD} Shopping', 'shopping'], ['\u{1F4E6} Others', 'others']];
  let state = null, queue = Promise.resolve();
  const put = el => { log.append(el); log.scrollTop = log.scrollHeight; return el; };
  const clock = () => new Date().toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit', hour12: false });
  const note = text => { const p = document.createElement('p'); p.className = 'sys'; p.textContent = text; put(p); };
  const bubble = (text, mine) => { // commands in the bot's messages can be tapped, as in Telegram
    const d = document.createElement('div'), t = document.createElement('span'), m = document.createElement('span'); d.className = mine ? 'b u' : 'b'; t.className = 'tx'; m.className = 'tm'; m.textContent = clock();
    if (mine) { t.textContent = text; m.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 18 11" aria-hidden="true"><path d="M1 6l4 4 8-9M8 9l1 1 8-9"/></svg>'); }
    else text.split(/(\/(?:expense|undo|today|menu))/).forEach((x, i) => { if (i % 2) { const b = document.createElement('button'); b.type = 'button'; b.className = 'cmd'; b.textContent = x; b.onclick = () => send(x); t.append(b); } else t.append(x); });
    d.append(t, m); return put(d);
  };
  const say = (text, after) => { queue = queue.then(async () => { if (!still) { st.textContent = 'typing...'; st.classList.add('typing'); await new Promise(r => setTimeout(r, 450)); st.textContent = 'bot'; st.classList.remove('typing'); } bubble(text); after?.(); }); };
  const cats = () => { const d = document.createElement('div'); d.className = 'cats'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Choose a category'); for (const [label, id] of CATS) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => choose(id); d.append(b); } put(d); };
  const sheet = fresh => { body.replaceChildren(...Array.from({ length: Math.max(5, rows.length) }, (_, i) => { const tr = document.createElement('tr'), r = rows[i]; for (let k = 0; k < 5; k++) { const td = document.createElement('td'); if (r && !k) { const y = document.createElement('span'); y.className = 'yr'; y.textContent = r[0].slice(0, 5); td.append(y, r[0].slice(5)); } else td.textContent = !r ? '' : k === 3 ? r[3].toFixed(2) : r[k]; if (r && k === 4) td.title = r[4]; tr.append(td); } if (fresh && i === rows.length - 1) tr.className = 'new'; return tr; })); if (rows.length) $('.after').hidden = false; };
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  const ask = () => { state = {}; say('Choose category:', cats); };
  const choose = id => { if (!state) return say('Session expired. Press /expense.'); state.category = id; say('Send expense like:\n1050 ramen'); if (matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true }); }
  const MENU = `\u{1F4B0} Hi, I'm Mr Specs, your Financial Manager Bear.\nPlease stop spending money, I got no more salmon to sell already.`;
  const CMD = {
    '/menu': () => say(`${MENU}\n\n\u{1F9FE} /expense \u2192 Add new expense\n\u21A9\uFE0F /undo \u2192 Undo the last entry\n\u{1F4C5} /today \u2192 Today's spending\n\u{1F4A1} /menu \u2192 Show this menu`),
    '/expense': ask,
    '/undo': () => { if (!rows.length) return say('\u{1F4ED} No expenses to undo.'); const row = rows.length + 1; rows.pop(); say(`\u21A9\uFE0F Can you please read before you add? Don't make me so busy.\nOk, I removed your most recent expense (row ${row}).`, sheet); },
    '/today': () => { if (!rows.length) return say('No expenses today. Good, I can rest \u{1F43B}'); const by = {}; let all = 0; for (const r of rows) { by[r[1]] = (by[r[1]] || 0) + r[3]; all += r[3]; } say(`\u{1F4C5} Today you spent this much\n\n${Object.entries(by).map(([c, n]) => `${c}: $${n.toFixed(2)}`).join('\n')}\n\n\u{1F4B0} Total Damage: $${all.toFixed(2)}\n\nNo more shopping for today, I'm broke.`); }
  };
  const send = text => { // const, so these names can't replace the map's
    text = text.trim(); if (!text) return; menu(false); bubble(text, true);
    if (text[0] === '/') { if (CMD[text]) CMD[text](); else note('This demo knows /expense, /undo, /today and /menu'); return; }
    if (!state?.category) { note(state ? 'Pick a category first' : 'Press /expense to add another one'); return; }
    const [first, ...rest] = text.split(/\s+/), amount = parseFloat(first.replace(/,/g, '')), what = rest.join(' ') || '-';
    if (!Number.isFinite(amount) || amount <= 0) return say('Format: 1200 ramen');
    const sgd = amount * RATE; rows.push([today(), state.category, amount, sgd, what]);
    say(`\u2705 K. I saved liao: ${state.category}\n${amount} yen (SGD $${sgd.toFixed(2)}): ${what}\nWant to add another? Press /expense, or /menu to see the menu.`, () => sheet(true)); state = null;
  }
  box.querySelector('form').onsubmit = e => { e.preventDefault(); send(input.value); input.value = ''; };
  const menu = open => { cmds.hidden = !open; mn.setAttribute('aria-expanded', open); };
  mn.onclick = () => menu(cmds.hidden); cmds.querySelectorAll('button').forEach(b => b.onclick = () => { send(b.firstChild.textContent); mn.focus({ preventScroll: true }); });
  box.addEventListener('keydown', e => { if (e.key === 'Escape' && !cmds.hidden) { menu(false); mn.focus(); } }); log.addEventListener('pointerdown', () => menu(false));
  bubble(MENU); bubble('Choose category:'); state = {}; cats(); sheet();
}

// Tiles grow under the mouse only once it really moves, so they never resize while the page is sliding in
$('.tiles').addEventListener('pointermove', e => { if (!moving && (e.movementX || e.movementY)) $('.tiles').classList.add('live'); });

// ---------- Getting around ----------
const view = v => $(`[data-view=${v}]`), tabs = ['home', 'projects', 'jobs', 'about'], root = document.documentElement, panels = tabs.map(t => $('#' + t));
let now = 'main', keep = null, left = 0, moving = false;
const hash = () => location.hash.slice(1), mark = t => $$('nav a').forEach(a => a.hash === '#' + t ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
const here = () => tabs.findLast(t => $('#' + t).getBoundingClientRect().top < innerHeight * .4) || 'home';
function spy() {
  if (now === 'main') { mark(here()); const p = tabs.findLast(t => $('#' + t).getBoundingClientRect().top < 40) || 'home'; $('nav').dataset.on = p; }
  else $('nav').dataset.on = scrollY < view(now).querySelector('.hero').offsetHeight - 40 ? 'projects' : 'page';
}
addEventListener('scroll', spy, { passive: true });

// Every screen is a click-stop. One flick moves one screen, and the wheel has to rest before it can move again, so spinning it hard never skips.
const pager = () => now === 'main' && !still;
const stops = () => { const out = []; panels.forEach(p => { out.push(p.offsetTop); if (p.offsetHeight > innerHeight + 4) out.push(p.offsetTop + p.offsetHeight - innerHeight); }); out.push(root.scrollHeight - innerHeight); return out.filter((x, i) => !i || x > out[i - 1] + 4); };
const glide = u => u < .42 ? .5 * (u / .42) ** 2.6 : 1 - .5 * ((1 - u) / .58) ** 3.2; // heavy to start, slow to settle
function travel(y, instant) {
  if (openTile) zoomTile(openTile, false, true);
  const from = scrollY; if (Math.abs(y - from) < 2) return; if (instant || still) return scrollTo({ top: y, behavior: 'instant' });
  cancelAnimationFrame(drag); drag = 0; sum = 0; moving = true; $('.tiles').classList.remove('live'); root.classList.add('moving'); const p = panels.find(p => Math.abs(p.offsetTop - y) < 4), down = y > from; p?.classList.add('wait'); let hit = false; const t0 = performance.now();
  (function tick(t) {
    if (now !== 'main') { moving = false; p?.classList.remove('wait'); return root.classList.remove('moving'); } // a project was opened on the way
    const u = Math.min(1, Math.max(0, (t - t0) / 1050)); scrollTo({ top: from + (y - from) * glide(u), behavior: 'instant' });
    if (u > .5 && !hit) { hit = true; p?.classList.remove('wait'); p?.animate([{ transform: 'none' }, { transform: `scaleY(${down ? 1.015 : 1.01})`, offset: .3 }, { transform: 'scaleY(.998)', offset: .62 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
    if (u < 1) return requestAnimationFrame(tick); moving = false; landed = performance.now(); root.classList.remove('moving'); spy();
  })(t0);
}
let quiet = -1e4, lastD = 0, armed = true, sum = 0, landed = -1e4, base = 0, drag = 0;
const GIVE = 190; // how hard you push before the screen lets go. One notch of a mouse wheel is about 100
const next = d => { const y = scrollY, l = stops(), to = d > 0 ? l.find(s => s > y + 4) : l.findLast(s => s < y - 4); if (to !== undefined) travel(to); };
function strain() { // the page leans the way you push, then pulls back if you stop
  if (now !== 'main') root.classList.remove('moving'); if (moving || now !== 'main') { drag = 0; return; }
  if (performance.now() - quiet > 230) sum = 0;
  const goal = base + Math.sign(sum) * innerHeight * .13 * (1 - Math.exp(-Math.abs(sum) / 170)), y = scrollY + (goal - scrollY) * (sum ? .16 : .13);
  if (!sum && Math.abs(goal - scrollY) < 1.5) { scrollTo({ top: base, behavior: 'instant' }); drag = 0; root.classList.remove('moving'); return; }
  scrollTo({ top: goal > scrollY ? Math.ceil(y) : Math.floor(y), behavior: 'instant' }); drag = requestAnimationFrame(strain);
}
addEventListener('wheel', e => {
  if (!pager() || e.ctrlKey) return; e.preventDefault(); const t = performance.now(), d = Math.abs(e.deltaY), rested = t - quiet > 200;
  if (rested) armed = true; else if (!armed && lastD < 25 && d > lastD * 3 + 12) { armed = true; sum = 0; } // rested, or a new swipe while a trackpad is still coasting
  quiet = t; lastD = d; if (moving || t - landed < 260) armed = false; if (!armed) return;
  if (!drag) { base = scrollY; sum = 0; } if (sum * e.deltaY < 0) sum = 0; sum += Math.max(-120, Math.min(120, e.deltaY));
  if (Math.abs(sum) >= GIVE) { const l = stops(), to = sum > 0 ? l.find(s => s > base + 4) : l.findLast(s => s < base - 4); armed = false; sum = 0; if (to !== undefined) { cancelAnimationFrame(drag); drag = 0; return travel(to); } }
  if (!drag) { root.classList.add('moving'); drag = requestAnimationFrame(strain); }
}, { passive: false });
addEventListener('keydown', e => { const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (!d || !pager() || openTile || e.target.matches('input,[tabindex="0"]')) return; e.preventDefault(); if (!moving && !e.repeat) next(d); });
$$('nav a').forEach(a => a.addEventListener('click', e => { if (now !== 'main') return; e.preventDefault(); history.replaceState(null, '', a.hash); travel($(a.hash).offsetTop); }));
let fixT; addEventListener('resize', () => { const at3 = here(); spy(); clearTimeout(fixT); if (now === 'main') fixT = setTimeout(() => { if (now === 'main' && innerWidth >= 960) scrollTo({ top: $('#' + at3).offsetTop, behavior: 'instant' }); }, 120); });

const home0 = document.title, NAMED = { mrt: 'Train Taps', nebula: 'Nebula X', japbot: 'JapBot' };
function route() { const h = hash(); return h === 'gardens' ? (three(2), 'mrt') : PROJ.includes(h) ? h : 'main'; }
function swap(to) {
  $$('[data-view]').forEach(s => s.hidden = s.dataset.view !== to); now = to; document.title = NAMED[to] ? NAMED[to] + ': Goh Yi Xian' : home0; root.classList.toggle('snap', to === 'main');
  if (to !== 'main') { mark('projects'); scrollTo({ top: 0, behavior: 'instant' }); if (to === 'mrt') frame(vb); return spy(); }
  const t = tabs.includes(hash()) ? hash() : 'home'; const home = $('#' + t).offsetTop; scrollTo({ top: t === 'projects' && keep !== null && Math.abs(keep - home) < innerHeight * .6 ? keep : home, behavior: 'instant' }); keep = null; spy();
}
function go() {
  const to = route(), from = now; if (to === from) return; if (from === 'main') keep = hash() === 'gardens' ? null : left;
  const pic = v => reel[PROJ.indexOf(v)], focus = () => { if (to !== 'main') view(to).querySelector('h1').focus({ preventScroll: true }); else if (hash() === 'projects') $('#projects .bill.on .go')?.focus({ preventScroll: true }); };
  if (to === 'main' && PROJ.includes(from)) feature(PROJ.indexOf(from)); if (still || !document.startViewTransition) { swap(to); return focus(); }
  const opening = from === 'main', a = opening ? pic(to) : view(from).querySelector('.hero'), b = opening ? view(to).querySelector('.hero') : hash() === 'projects' ? pic(from) : null;
  a.style.viewTransitionName = 'zoom'; const t = document.startViewTransition(() => { a.style.viewTransitionName = ''; swap(to); if (b) b.style.viewTransitionName = 'zoom'; focus(); });
  t.ready.catch(() => {}); t.finished.catch(() => {}).finally(() => { if (b) b.style.viewTransitionName = ''; });
}
addEventListener('click', () => { if (now === 'main') left = scrollY; }, true);
addEventListener('touchstart', () => {}, { passive: true }); // iPhones only show a pressed look when the page listens for touches
$('#skip').onclick = () => { const v = now === 'main' ? $('#' + here()) : view(now), h = v.querySelector('.bill.on h2') || v.querySelector('h1, h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); };
$('#toplay').onclick = () => { mode(true); scrollTo({ top: $('.map2').getBoundingClientRect().top + scrollY - 80, behavior: still ? 'instant' : 'smooth' }); panel.querySelector('h3').focus({ preventScroll: true }); };
[['toprd', 'prd'], ['totrap', 'traph'], ['tobot', 'tryh']].forEach(([b, id]) => $('#' + b).onclick = () => { const h = $('#' + id); scrollTo({ top: h.getBoundingClientRect().top + scrollY - 80, behavior: still ? 'instant' : 'smooth' }); h.focus({ preventScroll: true }); });
// ---------- The bird from my bag. birdOn() puts one on an edge of the page and plays its script ----------
const smooth = u => u * u * (3 - 2 * u), clip = (n, a, b) => Math.max(a, Math.min(b, n));
function birdOn(host, plot, { watch = host, place = '', first } = {}) {
  const stage = document.createElement('span'); stage.className = 'perch ' + place; stage.setAttribute('aria-hidden', true); host.prepend(stage);
  stage.innerHTML = `<svg class="bird" viewBox="0 0 64 64"><g class="turn"><path class="leg o"/><path class="leg"/><g class="bod"><path class="o" d="M13 17C13 8 17 4 22.500 4C29 4 32 9 32 16L33 27C40 27 46 30 50 32C54 32.500 57 31 60 28.500C61 42 52 52 37 52C23 52 15 45 15.500 34C15.600 31 14 26 13 17Z" fill="#fff"/><path d="M32 36C40 34 46 36 49 39C46 45 39 47 34 44C31 42 30 38 32 36Z" fill="#E9DFD0"/><path class="o" d="M13 14.500L4.500 18.500Q8 22.500 13.800 21Z" fill="#F2B632"/><path d="M12.600 21.500C19 25 27 25 33.200 21.500L42 20.500L39.500 25.500L43.500 30.500L34.200 28.500C28 33.500 19 33.500 13.600 29.500Z" fill="#2F7A78"/><ellipse class="ey" cx="19.500" cy="14" rx="1.900" ry="2.100" fill="#33241B"/></g></g></svg>`;
  const b = stage.firstChild, turn = b.querySelector('.turn'), bod = b.querySelector('.bod'), legs = b.querySelectorAll('.leg'), ey = b.querySelector('.ey');
  const s = { stage, W: 50, room: 300, x: 0, y: -99, to: 1, face: 1, low: 0, shake: 0, shut: false, scared: false }; let v = 0, gone = 0, c = 0, cv = 0, air = 0, stride = 0, blink = 2;
  s.measure = () => { if (!b.clientWidth) return; s.W = b.clientWidth; s.room = stage.clientWidth; first?.(s); };
  const foot = (hip, p) => { p = (p % 1 + 1) % 1; const on = p < .5, u = on ? p * 2 : p * 2 - 1, fx = (on ? u - .5 : .5 - smooth(u)) * 11 * stride + air * 2.5, up = (on ? 0 : Math.sin(u * Math.PI) * 5 * stride) + air * 1.5; return `M${hip} 48L${(hip + fx).toFixed(2)} ${(59.5 - up).toFixed(2)}h-5`; };
  s.draw = dt => { // the body sits on a soft spring, so starts, stops and landings all settle by themselves
    for (let n = 0; n < 2; n++) { cv += ((s.low - c) * 420 - cv * 24) * dt / 2; c += cv * dt / 2; } s.face += (s.to - s.face) * (1 - Math.exp(-dt * 16)); stride += (Math.min(1, Math.abs(v) / (s.W * .7)) - stride) * (1 - Math.exp(-dt * 14)); blink -= dt; if (blink < -.12) blink = 1.6 + Math.random() * 2.4;
    const p = gone / (s.W / 64 * 22), bob = Math.cos(p * Math.PI * 4) * .9 * stride; b.style.transform = `translate3d(${(s.x + Math.sin(performance.now() / 11) * s.shake).toFixed(2)}px,${(-s.y).toFixed(2)}px,0)`;
    turn.setAttribute('transform', `translate(30 0) scale(${s.face.toFixed(3)} 1) translate(-30 0)`); bod.setAttribute('transform', `translate(0 ${(c + bob).toFixed(2)}) rotate(${(-stride * 3 - air * 4).toFixed(2)} 32 50) translate(32 52) scale(${(1 + c * .012).toFixed(3)} ${(1 - c * .018).toFixed(3)}) translate(-32 -52)`);
    const d = foot(28, p) + foot(38, p + .5); legs.forEach(l => l.setAttribute('d', d)); ey.setAttribute('ry', s.shut || blink < 0 ? .3 : 2.1);
  };
  s.rest = function* (t) { while (t > 0) t -= yield; }; s.wait = function* (t) { while (t > 0 && !s.scared) t -= yield; }; // rest can't be interrupted by a tap
  s.rise = function* (goal, t) { const from = s.y; for (let u = 0; u < 1;) { u = Math.min(1, u + (yield) / t); s.y = from + (goal - from) * smooth(u); } };
  s.walk = function* (goal, top) { s.to = goal < s.x ? 1 : -1; for (;;) { const dt = yield, d = Math.abs(goal - s.x), want = Math.min(top, Math.sqrt(d * top * 5)); v += Math.sign(want - v) * Math.min(Math.abs(want - v), top * 5 * dt); const m = Math.min(d, v * dt); s.x += Math.sign(goal - s.x) * m; gone += m; if (d < .6 || s.scared && top < s.W * 3) break; } v = 0; };
  s.hop = function* (goal, h, t, hit) { const from = s.x; let done = false; for (let u = 0; u < 1;) { u = Math.min(1, u + (yield) / t); s.y = h * 4 * u * (1 - u); s.x = from + (goal - from) * u; air = Math.sin(u * Math.PI); if (u >= .5 && !done) { done = true; hit?.(); } } s.y = air = 0; cv += 62; };
  s.crouch = function* (t) { s.low = 6; yield* s.wait(t); s.low = 0; };
  b.onclick = () => { if (s.y > -s.W * .7) s.scared = true; }; new ResizeObserver(() => { s.measure(); if (still) { s.y = 0; s.x = s.room - s.W * 1.1; s.draw(0); } }).observe(host);
  if (still) return; const show = plot(s); show.next(); let over = false;
  loop(watch, dt => { if (over) return; over = show.next(dt).done; if (over) return stage.remove(); s.draw(dt); }); s.draw(0);
}

{ // Home: "messy" slumps, it hops along and headbutts the letters straight
  const say = $('.line [aria-hidden]').firstChild, wrap = document.createElement('span'), facts = $('.facts3');
  wrap.innerHTML = say.data.replace('messy', m => [...m].map(l => `<span class="ltr">${l}</span>`).join('')); say.replaceWith(wrap);
  const L = [...wrap.querySelectorAll('.ltr')], SAG = [[-14, .1], [15, .15], [-17, .07], [12, .17], [-11, .12]]; let reach = 9, mids = L.map(() => 0);
  const slump = () => L.forEach((l, i) => { l.style.transition = `transform .8s cubic-bezier(.45,0,.2,1) ${[.16, 0, .3, .08, .24][i]}s`; l.style.transform = `translateY(${SAG[i][1]}em) rotate(${SAG[i][0]}deg)`; });
  const fix = l => { if (l.style.transform === 'none') return; const from = l.style.transform; l.style.transition = 'none'; l.style.transform = 'none'; l.animate([{ transform: from, easing: 'cubic-bezier(.2,.8,.4,1)' }, { transform: 'translateY(-.15em)', offset: .3, easing: 'ease-in-out' }, { transform: 'translateY(.025em)', offset: .7, easing: 'ease-in-out' }, { transform: 'none' }], 560); };
  birdOn(facts, function* (s) {
    const head = i => mids[i] - s.W * .35, between = i => i < 0 ? head(0) - s.W * .22 : i > 3 ? head(4) + s.W * .3 : (head(i) + head(i + 1)) / 2;
    for (let first = true; ; first = false) {
      if (!first) { yield* s.rest(24); while (!useful) yield; } birdOut = true; yield* s.rest(first ? 1.2 : 1.6);
      s.scared = false; s.measure(); slump(); yield* s.wait(1.35); s.x = between(4) + s.W * 1.5; s.to = s.face = 1; s.y = -s.W * 1.1;
      yield* s.rise(-s.W * .56, .55); yield* s.wait(.75); yield* s.rise(0, .4); yield* s.wait(.15); // looks over the line before climbing up
      if (!s.scared) yield* s.walk(between(4), s.W * 1.5); if (!s.scared) yield* s.crouch(.16);
      for (let i = 4; i >= 0 && !s.scared; i--) { yield* s.hop(between(i - 1), reach, .5, () => fix(L[i])); yield* s.wait(.09); }
      if (s.scared) { s.low = 0; yield* s.hop(s.x, s.W * .4, .4); L.forEach(fix); s.scared = false; yield* s.walk(s.room - s.W * 1.1, s.W * 6); }
      else { yield* s.wait(.3); s.to = -1; yield* s.wait(.55); yield* s.crouch(.12); if (!s.scared) yield* s.hop(s.x, s.W * .16, .3); yield* s.wait(.8); }
      yield* s.rise(-s.W * 1.1, .45); birdOut = false; s.scared = false;
    }
  }, { watch: $('#home'), first: s => { const r = s.stage.getBoundingClientRect(), f = parseFloat(getComputedStyle(L[0]).fontSize), t = L[0].parentElement.parentElement.getBoundingClientRect(); mids = L.map(l => l.offsetLeft + l.offsetWidth / 2 - facts.offsetLeft); reach = Math.max(7, r.bottom - (t.top + t.height / 2 + f * .42) - s.W * .94); } });
}

{ // Everywhere else it turns up once per visit, after you have settled, and always on empty space
  const settled = function* (ok) { for (let t = 0; t < 2.2;) { const dt = yield; t = !moving && ok() ? t + dt : 0; } }, off = s => s.rise(-s.W * 1.1, .35);
  const start = (s, at) => { s.measure(); s.x = at; s.y = -s.W * 1.1; s.to = s.face = 1; s.scared = false; };
  const peek = (ok, at) => function* (s) { yield* settled(ok); start(s, at(s)); yield* s.rise(-s.W * .5, .5); yield* s.wait(.7); s.to = -1; yield* s.wait(.9); s.to = 1; yield* s.wait(.6); yield* off(s); }; // looks both ways, thinks better of it
  const hops = (ok, at) => function* (s) { yield* settled(ok); start(s, at(s)); yield* s.rise(0, .45); yield* s.wait(.4); for (let i = 0; i < 3 && !s.scared; i++) { yield* s.crouch(.1); yield* s.hop(s.x - s.W * .8, s.W * .32, .42); } yield* s.wait(.5); s.to = -1; yield* s.wait(.7); yield* off(s); };
  const rattle = ok => function* (s) { // Nebula X, "one second of vibration": it is already standing there, and then it vibrates for one second
    start(s, right(s)); s.y = 0; yield* settled(() => { s.x = right(s); return ok(); }); for (let t = 0; t < 1;) { t += yield; s.shake = Math.sin(Math.min(1, t) * Math.PI) * 2.6; s.low = 3 * Math.sin(Math.min(1, t) * Math.PI); }
    s.shake = s.low = 0; yield* s.wait(.7); s.to = -1; yield* s.wait(.6); s.to = 1; yield* s.wait(.6); yield* s.walk(s.room + s.W * .3, s.W * 5); // looks around, decides to leave
  };
  const order = ok => function* (s) { // JapBot: it strolls in, texts its lunch and strolls out
    yield* settled(ok); start(s, s.room + s.W * .2); s.y = 0; yield* s.walk(right(s), s.W * 1.8); yield* s.wait(.35);
    if (!s.scared) { const m = document.createElement('span'); m.className = 'says'; m.textContent = '1050 ramen'; s.stage.append(m); m.style.right = s.room - s.x + s.W * .12 + 'px'; m.animate([{ scale: 0 }, { scale: 1.06, offset: .7 }, { scale: 1 }], { duration: 260, easing: 'ease-out' }); yield* s.wait(2.2); m.remove(); }
    yield* s.walk(s.room + s.W * .3, s.W * (s.scared ? 6 : 1.8));
  };
  const run = ok => function* (s) { yield* settled(ok); start(s, s.room + s.W * .2); s.y = 0; yield* s.walk(-s.W * 1.3, clip(s.room / 2.6, s.W * 4, s.W * 8)); };
  const top = v => () => now === v && scrollY < 90, hero = v => view(v).querySelector('.hero'), right = s => s.room - s.W * 1.7, on = t => () => now === 'main' && here() === t;
  if (!still) {
    birdOn($('.shelf h3'), peek(on('projects'), s => { const c = $('.row > :last-child'); return c.offsetLeft + c.offsetWidth - s.W * 1.3; }), { place: 'gap' }); birdOn($('.slabs'), hops(on('jobs'), right));
    birdOn(hero('mrt'), run(top('mrt')), { place: 'low' }); birdOn(hero('nebula'), rattle(top('nebula')), { place: 'low' }); birdOn(hero('japbot'), order(top('japbot')), { place: 'low' });
  }
  birdOn($('footer .view'), function* (s) { // the end: it fell asleep waiting for you, wakes up, and stays
    start(s, right(s)); s.y = 0; s.low = 7; s.shut = true; for (let t = 0; t < 1.5 && !s.scared;) { s.x = right(s); t += yield; }
    s.shut = false; yield* s.wait(.35); s.low = 0; s.scared = false; yield* s.wait(.3); yield* s.crouch(.1); yield* s.hop(s.x, s.W * .3, .4);
    for (; ;) { s.scared = false; yield* s.wait(3 + Math.random() * 3); if (s.scared) yield* s.hop(s.x, s.W * .5, .45); else { s.to = -s.to; yield* s.wait(1.2); s.to = 1; } s.x = right(s); }
  }, { place: 'low' });
}

addEventListener('hashchange', go); swap(route());
}
