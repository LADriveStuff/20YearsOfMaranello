(function () {
  'use strict';
  const DB = window.FERRARI, app = document.getElementById('app');
  const ALL = DB.flatMap(f => f.v.map(v => ({ f, v })));
  const VIEW = { F: 'Front', S: 'Side', R: 'Rear', I: 'Interior', T: 'Detail' };
  const LANES = ['Mid-engine V8 / V6', 'Flagship & hypercar', 'Front V12', 'Front V8 GT', 'Four-seat GT & SUV', 'Icona & few-off', 'Electric'];
  const Y0 = 2004, Y1 = 2027, MAXV = Math.max(...DB.map(f => f.views));
  let unit = 'metric';
  try { unit = localStorage.getItem('unit') || unit; } catch (e) { /* storage unavailable */ }
  let state = { q: '', type: '', sort: 'date', tkey: 'y0', tdir: 1 };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => n.toLocaleString('en-US');
  const usd = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : '$' + Math.round(n / 1e3) + 'K';
  const us = () => unit === 'us';
  const val = s => s == null ? null : parseFloat(String(s).replace(/[^\d.]/g, ''));
  const sign = s => (String(s).match(/^[<>~]/) || [''])[0];
  const cls = v => v.eng.includes('V12') ? 'V12' : v.eng.includes('V8') ? 'V8' : v.eng.includes('V6') ? 'V6' : 'EV';
  const power = v => us() ? num(Math.round(v.cv * 0.98632)) + ' hp' : num(v.cv) + ' cv';
  const torque = v => v.nm == null ? '—' : us() ? Math.round(v.nm * 0.73756) + ' lb-ft' : v.nm + ' Nm';
  const speed = v => v.vm == null ? '—' : sign(v.vm) + (us() ? Math.round(val(v.vm) / 1.60934) + ' mph' : val(v.vm) + ' km/h');
  const weight = v => v.kg == null ? '—' : us() ? num(Math.round(v.kg * 2.20462)) + ' lb' : num(v.kg) + ' kg';
  const wtype = v => v.kt === 'k' ? 'kerb' : 'dry';
  const secs = s => s == null ? '—' : s + ' s';
  const years = v => v.y1 ? v.y0 + '–' + v.y1 : v.y0 + '–present';
  const s100 = () => us() ? '0–62 mph' : '0–100 km/h', s200 = () => us() ? '0–124 mph' : '0–200 km/h';
  const href = (f, v) => '#/' + f.id + (v ? '/' + v.id : '');

  // If a sized photo fails, fall back to the original file, then to a plain message.
  function fallback(img, p) {
    img.onerror = () => {
      if (p.p && !img.dataset.f) { img.dataset.f = 1; img.src = p.p.replace('/File:', '/Special:FilePath/'); }
      else { img.onerror = null; img.alt = 'Photo unavailable. Check your internet connection.'; }
    };
  }
  const label = p => p.cap || VIEW[p.v];

  // Small price chart: launch price first, then sales by year. Hollow dots are thin or approximate data.
  function priceChart(v) {
    const h = v.hist, used = h.slice(1), launch = h[0];
    if (!launch) return '<p>No public launch price or sales found for this car.</p>';
    if (!used.length) return `<p><b class="big">${usd(launch[1])}</b> ${esc(launch[2].toLowerCase().replace('classic.com', 'CLASSIC.COM'))}. No resale prices found yet, so there is no trend to draw.</p>`;
    const W = 560, H = 210, L = 58, R = 16, T = 20, B = 28, x0 = launch[0], x1 = Math.max(2026, x0 + 1);
    const top = Math.max(...h.map(p => p[1]), v.usd || 0), pow = Math.pow(10, Math.floor(Math.log10(top))), step = [0.2, 0.25, 0.5, 1, 2, 2.5].map(s => s * pow).find(s => top * 1.05 / s <= 4) || 5 * pow, max = Math.ceil(top * 1.05 / step) * step;
    const X = y => L + (y - x0) / (x1 - x0) * (W - L - R), Y = p => T + (1 - p / max) * (H - T - B), pt = p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1);
    const grid = []; for (let g = 0; g <= max + 1; g += step) grid.push(`<line x1="${L}" x2="${W - R}" y1="${Y(g)}" y2="${Y(g)}"/><text x="${L - 8}" y="${Y(g) + 4}" text-anchor="end">${g ? (g >= 1e6 ? '$' + +(g / 1e6).toFixed(2) + 'M' : '$' + +(g / 1e3).toFixed(0) + 'K') : '$0'}</text>`);
    const span = x1 - x0, every = span > 14 ? 4 : span > 7 ? 2 : 1, yrs = []; for (let y = x1; y >= x0; y -= every) yrs.push(`<text x="${X(y)}" y="${H - 8}" text-anchor="middle">${y}</text>`);
    const last = used[used.length - 1], now = v.usd || last[1], ch = Math.round((now / launch[1] - 1) * 100);
    const word = Math.abs(ch) < 5 ? 'About level with its launch price' : ch >= 100 ? `About ${(now / launch[1]).toFixed(1)} times its launch price` : `About ${Math.abs(ch)}% ${ch > 0 ? 'above' : 'below'} its launch price`;
    const bm = v.usd && !last[2].startsWith('CLASSIC') ? `<path class="bm" d="M${X(2026)} ${Y(v.usd) - 7}l7 7-7 7-7-7z"><title>December 2026: ${usd(v.usd)}, CLASSIC.COM benchmark</title></path>` : '';
    return `<p>${word}, at ${usd(now)} against ${usd(launch[1])}${launch[3] ? ' (approximate)' : ''}.</p>
      <svg class="pc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(v.name)} prices: ${h.map(p => p[0] + ' ' + usd(p[1])).join(', ')}"><g class="gr">${grid.join('')}</g><g class="gr">${yrs.join('')}</g>
      <polyline class="gap" points="${pt(launch)} ${pt(used[0])}"/>${used.length > 1 ? `<polyline class="ln" points="${used.map(pt).join(' ')}"/>` : ''}${bm}${h.map(p => `<circle class="${p[3] ? 'thin' : ''}" cx="${X(p[0])}" cy="${Y(p[1])}" r="5"><title>${p[0]}: ${usd(p[1])}, ${esc(p[2])}</title></circle>`).join('')}</svg>
      <p class="note">Hover over a dot for its source. Hollow dots are approximate or based on one or two sales. The dashed line covers years with no data.${bm ? ' The diamond is the CLASSIC.COM benchmark.' : ''}</p>`;
  }

  function home() {
    const axis = [2004, 2007, 2010, 2013, 2016, 2019, 2022, 2025].map(y => `<span style="left:${(y - Y0) / (Y1 - Y0) * 100}%">${y}</span>`).join('');
    const pct = y => (y - Y0) / (Y1 - Y0) * 100;
    const lanes = LANES.map(l => {
      const rows = [];
      DB.filter(f => f.lane === l).map(f => ({ f, a: Math.min(...f.v.map(v => v.y0)), b: Math.max(...f.v.map(v => v.y1 || Y1)) }))
        .sort((x, y) => x.a - y.a).forEach(o => {
          const w = Math.max(o.b - o.a, 1.9); o.end = Math.min(o.a + w, Y1); o.a = Math.min(o.a, Y1 - 1.9);
          let r = rows.find(r => r[r.length - 1].end <= o.a); r ? r.push(o) : rows.push([o]);
        });
      return `<div class="lane"><h3>${esc(l)}</h3><div class="rows">${rows.map(r => `<div class="row">${r.map(o =>
        `<a class="bar ${cls(o.f.v[0])}" href="${href(o.f)}" title="${esc(o.f.name)}: ${o.f.v.length} variant${o.f.v.length > 1 ? 's' : ''}" style="left:${pct(o.a)}%;width:calc(${pct(o.end) - pct(o.a)}% - 3px)">${esc(o.f.name)}</a>`).join('')}</div>`).join('')}</div></div>`;
    }).join('');
    app.innerHTML = `
      <section class="intro"><h1>Every Ferrari road car, 2006 to 2026</h1>
      <p>${DB.length} model families and ${ALL.length} variants, with specs, photos from each side, what enthusiasts think and how each car is regarded today.</p></section>
      <div class="key"><span class="V8"><i></i>V8</span><span class="V12"><i></i>V12</span><span class="V6"><i></i>V6 hybrid</span><span class="EV"><i></i>Electric</span><span>Bars show production years. Pick one to open it.</span></div>
      <div class="chartwrap" tabindex="0" role="region" aria-label="Production timeline"><div class="chart"><div class="axis"><span></span><div>${axis}</div></div>${lanes}</div></div>
      <div class="tools"><h2>Browse models</h2>
        <input type="search" id="q" placeholder="Search, e.g. Speciale" aria-label="Search models" value="${esc(state.q)}">
        <select id="type" aria-label="Filter by engine"><option value="">All engines</option><option value="V8">V8</option><option value="V12">V12</option><option value="V6">V6 hybrid</option><option value="EV">Electric</option></select>
        <select id="sort" aria-label="Sort"><option value="date">Oldest first</option><option value="new">Newest first</option><option value="pop">Most searched today</option></select></div>
      <div class="grid" id="grid"></div>`;
    const g = document.getElementById('grid');
    const draw = () => {
      const q = state.q.trim().toLowerCase(), first = f => Math.min(...f.v.map(v => v.y0));
      const list = DB.filter(f => (!state.type || f.v.some(v => cls(v) === state.type)) && (!q || (f.name + ' ' + f.v.map(v => v.name).join(' ')).toLowerCase().includes(q)))
        .sort((a, b) => state.sort === 'pop' ? b.views - a.views : state.sort === 'new' ? first(b) - first(a) : first(a) - first(b));
      g.innerHTML = list.map(f => {
        const hit = (q && f.v.find(v => v.name.toLowerCase().includes(q))) || (state.type && f.v.find(v => cls(v) === state.type)) || f.v[0];
        return `<a class="card ${cls(hit)}" href="${href(f, hit)}"><div class="ph"><img loading="lazy" alt="${esc(hit.name)}" src="${esc(hit.photos[0].t)}"></div><div class="tx"><h3>${esc(f.name)}</h3><p>${f.v.length > 1 ? f.v.map(v => esc(v.name)).join(', ') : esc(hit.body + ', ' + years(hit))}</p></div></a>`;
      }).join('') || '<p class="empty">No models match. Try a shorter name or all engines.</p>';
      g.querySelectorAll('img').forEach((im, i) => { const v = ALL.find(x => x.v.name === im.alt).v; fallback(im, v.photos[0]); });
    };
    const bind = (id, k, ev) => { const el = document.getElementById(id); el.value = state[k]; el.addEventListener(ev, () => { state[k] = el.value; draw(); }); };
    bind('q', 'q', 'input'); bind('type', 'type', 'change'); bind('sort', 'sort', 'change');
    draw();
    document.title = 'Twenty Years of Maranello: every Ferrari road car, 2006–2026';
  }

  function detail(f, v) {
    const i = DB.indexOf(f), prev = DB[(i + DB.length - 1) % DB.length], next = DB[(i + 1) % DB.length];
    document.title = v.name + ' | Twenty Years of Maranello';
    const have = new Set(v.photos.map(p => p.v)), miss = ['S', 'R', 'I'].filter(k => !have.has(k)).map(k => VIEW[k].toLowerCase());
    const count = {}; const names = v.photos.map(p => { const l = label(p); count[l] = (count[l] || 0) + 1; return count[l] > 1 ? l + ' ' + count[l] : l; });
    app.innerHTML = `
      <p class="crumb"><a href="#/">Models</a> / ${esc(f.lane)}</p>
      <div class="fam"><h1>${esc(f.name)}</h1><p>${esc(f.intro)}</p></div>
      <div class="tabs" role="tablist" aria-label="${esc(f.name)} variants">${f.v.map(x => `<button type="button" role="tab" id="t-${x.id}" aria-controls="panel" aria-selected="${x === v}" tabindex="${x === v ? 0 : -1}" data-v="${x.id}">${esc(x.name)}</button>`).join('')}</div>
      <section class="panel" id="panel" role="tabpanel" aria-labelledby="t-${v.id}">
        <div class="main"><div>
          <button type="button" class="stage" aria-label="Enlarge photo"><img alt=""></button><p class="cred"></p>
          <div class="thumbs n${v.photos.length}">${v.photos.map((p, n) => `<button type="button" data-p="${n}"><img alt="" src="${esc(p.t)}">${esc(names[n])}</button>`).join('')}</div>
          ${miss.length ? `<p class="missing">No verified ${miss.join(' or ')} photo found for this variant.</p>` : ''}
        </div><div>
          <h2 class="vname">${esc(v.name)}</h2><p class="sub">${esc(v.body)}, ${years(v)}</p>
          <div class="hl"><div><b>${power(v)}</b><span>Power</span></div><div><b>${secs(v.s1)}</b><span>${s100()}</span></div><div><b>${speed(v)}</b><span>Top speed</span></div><div><b>${weight(v)}</b><span>${v.kg ? 'Weight (' + wtype(v) + ')' : 'Weight'}</span></div></div>
          <dl class="spec"><dt>Engine</dt><dd>${esc(v.eng)}</dd>${v.cc ? `<dt>Displacement</dt><dd>${num(v.cc)} cc</dd>` : ''}<dt>Torque</dt><dd>${torque(v)}</dd><dt>${s200()}</dt><dd>${secs(v.s2)}</dd><dt>Gearbox</dt><dd>${esc(v.gear)}</dd><dt>Number built</dt><dd>${v.units ? num(v.units) : 'Not limited or not published'}</dd></dl>
          ${v.note ? `<p class="note">${esc(v.note)}</p>` : ''}
          ${v.page ? `<p class="note"><a href="${esc(v.page)}" target="_blank" rel="noopener">See it on ferrari.com</a></p>` : ''}
        </div></div>
        <div class="two"><div><h2>What enthusiasts say</h2><p>${esc(v.resp)}</p></div>
        <div><h2>Popularity today</h2><span class="status ${v.st}">${esc(v.st)}</span><p>${esc(v.today)}</p>
          <div class="pop"><div><b>${v.usd ? usd(v.usd) : 'No benchmark'}</b><span>${v.usd ? 'US market benchmark, Dec 2026' + (v.un ? '. ' + esc(v.un) : '') : esc((v.un || '').replace(/^No benchmark(?: found| yet)?[:;]?\s*/, '')) || 'Too few sales, or too new'}</span></div>
          <div><b>#${f.rank} of ${DB.length}</b><div class="meter"><i style="width:${f.views / MAXV * 100}%"></i></div><span>${num(f.views)} Wikipedia views in 12 months for the ${esc(f.name)} family</span></div></div>
        </div></div>
        <div class="price"><h2>Price over time</h2>${priceChart(v)}</div>
      </section>
      ${f.v.length > 1 ? `<section class="sect"><h2>${esc(f.name)} variants side by side</h2><div class="scroll"><table><thead><tr><th>Variant</th><th>Years</th><th class="n">Power</th><th class="n">Torque</th><th class="n">${s100()}</th><th class="n">${s200()}</th><th class="n">Top speed</th><th class="n">Weight</th><th class="n">Built</th></tr></thead><tbody>${f.v.map(x => `<tr class="${x === v ? 'cur' : ''}"><td><a href="${href(f, x)}">${esc(x.name)}</a></td><td>${years(x)}</td><td class="n">${power(x)}</td><td class="n">${torque(x)}</td><td class="n">${secs(x.s1)}</td><td class="n">${secs(x.s2)}</td><td class="n">${speed(x)}</td><td class="n">${weight(x)}${x.kg && x.kt === 'k' ? ' kerb' : ''}</td><td class="n">${x.units ? num(x.units) : '—'}</td></tr>`).join('')}</tbody></table></div></section>` : ''}
      <section class="sect cols"><div><h2>Special editions and race versions</h2><ul>${f.ed.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div><div><h2>Read more</h2><ul>${f.src.map(s => `<li><a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join('')}<li><a href="https://en.wikipedia.org/wiki/${esc(f.wiki)}" target="_blank" rel="noopener">Wikipedia: ${esc(f.name)}</a></li></ul></div></section>
      <nav class="pager" aria-label="Other models"><a href="${href(prev)}">← ${esc(prev.name)}</a><a href="${href(next)}">${esc(next.name)} →</a></nav>`;

    let cur = 0;
    const stage = app.querySelector('.stage'), im = stage.querySelector('img'), cred = app.querySelector('.cred'), th = [...app.querySelectorAll('.thumbs button')];
    const credit = p => p.p ? `Photo: <a href="${esc(p.p)}" target="_blank" rel="noopener">${esc(p.c)}</a>` : `Photo: ${esc(p.c)}, shown from ferrari.com`;
    const show = n => {
      cur = (n + v.photos.length) % v.photos.length; const p = v.photos[cur];
      delete im.dataset.f; fallback(im, p); im.src = p.f; im.alt = v.name + ', ' + names[cur].toLowerCase(); cred.innerHTML = credit(p);
      th.forEach((b, k) => b.setAttribute('aria-pressed', k === cur));
    };
    th.forEach((b, n) => { fallback(b.querySelector('img'), v.photos[n]); b.onclick = () => show(n); });
    show(0);

    const lb = document.getElementById('lightbox'), li = lb.querySelector('img');
    const sync = () => { delete li.dataset.f; fallback(li, v.photos[cur]); li.src = v.photos[cur].f; li.alt = im.alt; lb.querySelector('figcaption').textContent = v.name + ', ' + names[cur].toLowerCase() + '. Photo: ' + v.photos[cur].c; };
    const step = d => { show(cur + d); sync(); };
    stage.onclick = () => { sync(); lb.showModal(); };
    lb.querySelector('.prev').onclick = () => step(-1); lb.querySelector('.next').onclick = () => step(1);
    lb.querySelector('.lb-close').onclick = () => lb.close();
    lb.onkeydown = e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); };

    const tabs = [...app.querySelectorAll('[role=tab]')];
    const go = (id) => { const y = scrollY; keep = { y, id }; location.hash = '#/' + f.id + '/' + id; };
    tabs.forEach((b, n) => {
      b.onclick = () => go(b.dataset.v);
      b.onkeydown = e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); go(tabs[(n + d + tabs.length) % tabs.length].dataset.v); } };
    });
    const on = tabs.find(b => b.dataset.v === v.id), bar = on.parentNode;
    bar.scrollLeft = on.offsetLeft - bar.offsetLeft - 40;
  }
  let keep = null;

  function table() {
    document.title = 'All specs | Twenty Years of Maranello';
    const C = [['name', 'Variant', x => x.v.name], ['y0', 'Launched', x => x.v.y0, 1], ['eng', 'Engine', x => cls(x.v)], ['cv', 'Power', x => x.v.cv, 1, x => power(x.v)], ['nm', 'Torque', x => x.v.nm, 1, x => torque(x.v)], ['s1', s100(), x => val(x.v.s1), 1, x => secs(x.v.s1)], ['s2', s200(), x => val(x.v.s2), 1, x => secs(x.v.s2)], ['vm', 'Top speed', x => val(x.v.vm), 1, x => speed(x.v)], ['kg', 'Weight', x => x.v.kg, 1, x => weight(x.v) + (x.v.kg && x.v.kt === 'k' ? ' kerb' : '')], ['units', 'Built', x => x.v.units, 1, x => x.v.units ? num(x.v.units) : '—'], ['msrp', 'Launch price', x => x.v.hist[0] && x.v.hist[0][1], 1, x => x.v.hist[0] ? usd(x.v.hist[0][1]) : '—'], ['usd', 'US benchmark', x => x.v.usd, 1, x => x.v.usd ? usd(x.v.usd) : '—'], ['st', 'Status', x => x.v.st]];
    const c = C.find(k => k[0] === state.tkey);
    const rows = [...ALL].sort((a, b) => { const p = c[2](a), q = c[2](b); if (p == null) return q == null ? 0 : 1; if (q == null) return -1; return (p > q ? 1 : p < q ? -1 : 0) * state.tdir; });
    app.innerHTML = `<section class="intro"><h1>All specs</h1><p>Sort by any column. Weights are dry unless marked kerb, so compare them with care. Benchmarks are CLASSIC.COM figures from late December 2026.</p></section><div class="scroll" tabindex="0" role="region" aria-label="Specifications table"><table><thead><tr>${C.map(k => `<th class="${k[3] ? 'n' : ''}" ${k[0] === state.tkey ? `aria-sort="${state.tdir > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" data-k="${k[0]}">${k[1]}</button></th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${C.map(k => `<td class="${k[3] ? 'n' : ''}">${k[0] === 'name' ? `<a href="${href(x.f, x.v)}">${esc(x.v.name)}</a>` : esc((k[4] || k[2])(x))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    app.querySelectorAll('th button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (state.tkey === k) state.tdir *= -1; else { state.tkey = k; state.tdir = 1; } const l = app.querySelector('.scroll').scrollLeft; table(); app.querySelector('.scroll').scrollLeft = l; app.querySelector(`[data-k=${k}]`).focus(); });
  }

  function about() {
    document.title = 'Sources | Twenty Years of Maranello';
    app.innerHTML = `<section class="about"><h1>Sources and method</h1>
      <h2>What is included</h2><p>Every series-production Ferrari road car on sale between 2006 and December 2026, plus limited specials, Icona cars, few-offs of six or more, and the main track-only client cars. The F430 and 612 Scaglietti launched in 2004 but were still in production. One-offs and pure race cars are listed by name only where relevant.</p>
      <h2>Specs</h2><p>Figures come from ferrari.com model pages and press releases first. Wikipedia and press reports fill gaps, mainly for few-offs and older weights. These are manufacturer claims, not independent tests. A dash means I could not confirm the number. One cv equals about 0.986 hp.</p>
      <h2>Enthusiast response</h2><p>Short summaries in my own words of road tests, owner forums and awards. Links are on each model page. Views vary, and the less-covered variants rely more on general reputation than on a single source.</p>
      <h2>Popularity today</h2><p>Three signals. The market benchmark is CLASSIC.COM’s estimate for the US, read in late December 2026; it is not a valuation of any one car. Search interest is English Wikipedia page views from December 2025 to November 2026, counted per model family (the Luce page has only ten months of data). The status label is an editorial judgement:</p>
      <ul><li><b>Icon</b>: a settled favourite or collectible</li><li><b>Rising</b>: interest or values clearly growing</li><li><b>Steady</b>: stable demand</li><li><b>Bargain</b>: good value next to similar Ferraris</li><li><b>Polarising</b>: opinion or values split</li><li><b>Ultra-rare</b>: too few to have a normal market</li><li><b>New</b>: too recent to judge</li></ul>
      <h2>Price graphs</h2><p>Each graph starts with the US launch price before options. Later dots are the median Bring a Trailer sale price for that calendar year, from a sample of about 900 sales read on 28 December 2026. Manual-gearbox F430, 599 and 612 cars are left out because they sell for much more. For rare cars I used CLASSIC.COM, duPont Registry averages or single auction results. Launch prices marked approximate are from general knowledge, not a source I checked. Mileage, options and condition vary a lot, so read the direction rather than the exact figure. Nothing is adjusted for inflation.</p><h2>Photos</h2><p>Most are from Wikimedia Commons under the licence shown beside each one. Ferrari’s own images are displayed directly from ferrari.com, remain Ferrari’s copyright and are for personal viewing. This site is a personal, non-commercial project made for learning.</p></section>`;
  }

  function route() {
    const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
    const lb = document.getElementById('lightbox'); if (lb.open) lb.close();
    const f = DB.find(x => x.id === a);
    if (f) detail(f, f.v.find(x => x.id === b) || f.v[0]); else if (a === 'table') table(); else if (a === 'about') about(); else home();
    document.querySelectorAll('[data-nav]').forEach(n => { const on = n.dataset.nav === (a === 'table' || a === 'about' ? a : 'home'); n.classList.toggle('on', on); on ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'); });
    if (keep && f) { scrollTo(0, keep.y); const t = document.getElementById('t-' + keep.id); if (t) t.focus({ preventScroll: true }); } else scrollTo(0, 0);
    keep = null;
  }
  const ub = [...document.querySelectorAll('[data-unit]')];
  const setU = u => { unit = u; ub.forEach(b => b.setAttribute('aria-pressed', b.dataset.unit === u)); try { localStorage.setItem('unit', u); } catch (e) { /* ignore */ } };
  ub.forEach(b => b.onclick = () => { setU(b.dataset.unit); const y = scrollY; route(); scrollTo(0, y); });
  setU(unit);
  addEventListener('hashchange', route);
  route();
})();
