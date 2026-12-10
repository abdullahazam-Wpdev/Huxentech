// Distinct, illustrative banner visuals and people components. All visuals are decorative mockups (aria-hidden) — no real data.
export function makeVisuals({esc, ic}){
  const host = name => name.toLowerCase().includes('shop') ? 'yourstore.com' : 'yourbrand.com';

  // websites & platforms: a browser assembling itself
  const build = s => `<div class="vz vz-build" aria-hidden="true">
    <div class="vz-browser"><div class="vz-bar"><i></i><i></i><i></i><span>${host(s.name)}</span></div>
      <div class="vz-page"><div class="vz-nav"><b></b><span></span><span></span><span></span><em></em></div>
        <div class="vz-hero"><div><i style="--w:80%"></i><i style="--w:60%"></i><i class="sm" style="--w:70%"></i><u></u></div><div class="vz-img"></div></div>
        <div class="vz-cards"><span></span><span></span><span></span></div></div></div>
    <div class="vz-chip c1">${ic('check')}Responsive</div><div class="vz-chip c2">${ic('shield')}Accessible</div><div class="vz-chip c3">${ic('search')}SEO-ready</div></div>`;

  // search: a results page with an AI answer and your result rising
  const search = s => `<div class="vz vz-search" aria-hidden="true">
    <div class="vz-q">${ic('search')}<span class="vz-type">${esc(s.query||s.name.toLowerCase()+' near me')}</span></div>
    ${s.name.includes('GEO')?`<div class="vz-ai"><b>${ic('spark')}AI overview</b><i style="--w:92%"></i><i style="--w:78%"></i><small>Source: ${host(s.name)}</small></div>`:''}
    <div class="vz-res">${[0,1,2].map(k=>`<div class="r${k===0?' you':''}"><small>${k===0?host(s.name):'competitor-'+k+'.com'}</small><b style="--w:${[74,62,56][k]}%"></b><i style="--w:${[90,80,70][k]}%"></i></div>`).join('')}</div>
    <div class="vz-chip c1">${ic('chart')}Visibility trending</div></div>`;

  // ads: funnel + live-looking bars (illustrative, no numbers)
  const ads = s => `<div class="vz vz-ads" aria-hidden="true">
    <div class="vz-head"><b>${esc(s.name)}</b><span>Campaign overview</span></div>
    <div class="vz-funnel">${['Reach','Clicks','Leads','Customers'].map((t,k)=>`<div style="--w:${100-k*20}%"><span>${t}</span></div>`).join('')}</div>
    <div class="vz-bars">${[38,52,46,64,58,72,68,84].map(h=>`<i style="--h:${h}%"></i>`).join('')}</div>
    <div class="vz-chip c1">${ic('target')}Tracking verified</div></div>`;

  // social: phone with a scrolling feed
  const social = s => `<div class="vz vz-social" aria-hidden="true">
    <div class="vz-phone"><div class="vz-notch"></div><div class="vz-feed"><div class="vz-roll">${[0,1,2,0,1,2].map(k=>`<div class="post p${k}"><header><i></i><b></b></header><div class="ph"></div><footer><span>♥</span><span>💬</span><span>↗</span></footer></div>`).join('')}</div></div></div>
    <div class="vz-chip c1">${ic('chat')}${esc(s.name.replace(' Marketing',''))}</div><div class="vz-chip c2">♥ Community</div></div>`;

  // ai: workflow graph with travelling pulses
  const ai = () => `<div class="vz vz-ai-flow" aria-hidden="true"><svg class="flow" viewBox="0 0 420 300" preserveAspectRatio="none" fill="none">
    <path class="ln" d="M70 70 C160 70 150 150 210 150"/><path class="ln" d="M70 230 C160 230 150 150 210 150"/><path class="ln" d="M210 150 H300"/><path class="ln" d="M300 150 C340 150 330 80 360 80"/><path class="ln" d="M300 150 C340 150 330 220 360 220"/>
    <path class="pulse" d="M70 70 C160 70 150 150 210 150 H300 C340 150 330 80 360 80"/><path class="pulse p2" d="M70 230 C160 230 150 150 210 150 H300 C340 150 330 220 360 220"/></svg>
    ${[['Data in',16.7,23.3],['Requests',16.7,76.7],['AI draft',50,50],['Human review',71.4,50],['Publish',85.7,26.7],['Report',85.7,73.3]].map(([t,x,y],k)=>`<div class="nd${k===3?' hl':''}" style="left:${x}%;top:${y}%">${t}</div>`).join('')}
    <div class="vz-chip c1">${ic('shield')}Human in the loop</div></div>`;

  const byCat = {build, search, ads, social, ai};

  // markets orbit around the China team
  const orbit = (markets, label='China team') => `<div class="vz-orbit" aria-hidden="true"><div class="ring r1"></div><div class="ring r2"></div><div class="ring r3"></div>
    <div class="core"><b>${esc(label)}</b><span>UTC+8 · remote delivery</span></div>
    <div class="spin">${markets.map((m,i)=>`<span class="sat" style="--a:${i*360/markets.length}deg"><span><b><img src="/media/flags/${m.flag}.svg" alt="" width="34" height="23">${esc(m.short)}</b></span></span>`).join('')}</div></div>`;

  // team card
  const team = t => `<article class="xteam" style="--h:${t.hue}">
    <div class="xteam-av">${t.photo?`<img src="${t.photo}" alt="${esc(t.name)}">`:`<span>${ic(t.icon)}</span>`}<i></i></div>
    <span class="xtag">${esc(t.role)}</span><h3>${esc(t.name)}</h3><p>${esc(t.bio)}</p>
    <div class="xteam-sk">${t.skills.map(k=>`<span>${esc(k)}</span>`).join('')}</div></article>`;

  // testimonial card
  const quote = (q, i) => `<figure class="xquote">
    <svg class="xquote-m" viewBox="0 0 48 36" aria-hidden="true"><path d="M0 36V20C0 8 7 1 19 0v8c-6 1-9 5-9 12h9v16zm29 0V20c0-12 7-19 19-20v8c-6 1-9 5-9 12h9v16z"/></svg>
    <blockquote>${esc(q.quote)}</blockquote>
    <figcaption><span class="xquote-av">${esc(q.org.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase())}</span><span><b>${esc(q.who)}</b><small>${esc(q.org)}</small></span>${q.sample?'<em class="xsample">Sample</em>':''}</figcaption></figure>`;

  // journey timeline panel: steps light up one after another
  const journey = (title, sub, steps, icon='compass') => `<div class="vp vp-journey" style="--n:${steps.length}">
    <div class="vp-head"><span class="vp-badge">${ic(icon)}</span><div><b>${esc(title)}</b><small>${esc(sub)}</small></div><span class="vp-live"><i></i>Live path</span></div>
    <ol class="vp-steps">${steps.map((s,i)=>`<li style="--i:${i}"><span class="vp-dot">${String(i+1).padStart(2,'0')}</span><div><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div></li>`).join('')}</ol>
    <div class="vp-foot"><span>Every stage answered on your site</span><span class="vp-pill">${ic('check')}Mapped</span></div></div>`;

  // sector grid panel
  const sectors = (list, total) => `<div class="vp vp-sectors"><div class="vp-head"><span class="vp-badge">${ic('layers')}</span><div><b>Sectors we support</b><small>${total} industries · one method</small></div></div>
    <div class="vp-grid">${list.map(([name,icon,href])=>`<a href="${href}">${ic(icon)}<span>${esc(name)}</span></a>`).join('')}</div>
    <div class="vp-foot"><span>Buyer-first content for every sector</span><a class="vp-pill" href="#sectors">${ic('compass')}Browse all</a></div></div>`;

  // audit scope panel with a scanning beam
  const audit = rows => `<div class="vp vp-audit"><div class="vp-head"><span class="vp-badge">${ic('search')}</span><div><b>Initial website review</b><small>Human review · no automated scan</small></div></div>
    <div class="vp-scan"><i class="beam"></i>${rows.map((r,i)=>`<div class="vp-row" style="--i:${i}">${ic(r[2])}<div><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div><em>Covered</em></div>`).join('')}</div>
    <div class="vp-foot"><span>Findings discussed in a short call</span><span class="vp-pill">${ic('clock')}Personal reply</span></div></div>`;

  // Search Console evidence card (data parsed from the supplied screenshots section)
  const num = v => { const m = String(v).replace(/,/g,'').match(/^(~?)(\d+(?:\.\d+)?)([kKmM]?)$/); if (!m) return null; return {pre:m[1], n:+m[2], suf:m[3], val:+m[2]*(m[3].toLowerCase()==='k'?1e3:m[3].toLowerCase()==='m'?1e6:1)}; };
  const counter = v => { const p = num(v); if (!p) return esc(v); const dec = (String(p.n).split('.')[1]||'').length; return `<span data-count="${p.n}" data-prefix="${p.pre}" data-suffix="${p.suf}" data-dec="${dec}"${!p.suf&&p.n>=1000?' data-comma="1"':''}>${esc(v)}</span>`; };
  const gsc = (r, i) => `<article class="xgsc">
    <header><span class="xgsc-src">${ic('chart')}Search Console</span><span class="xgsc-type">${esc(r.type)}</span></header>
    <a class="xgsc-shot" href="${r.img}" data-lightbox aria-label="${esc(r.title)} — open screenshot"><img src="${r.img}" alt="${esc(r.title)} — ${esc(r.type)} screenshot" loading="lazy" decoding="async" width="1600" height="800"><span class="xgsc-zoom">${ic('search')}View</span></a>
    <div class="xgsc-body"><h3>${esc(r.title)}</h3><div class="xgsc-m">${r.metrics.map(m=>{const c=num(m.v), p=num(m.prev); const d = c&&p&&p.val ? Math.round((c.val/p.val-1)*100) : null;
      return `<div><b>${counter(m.v)}</b><span>${esc(m.label)}</span>${d!==null?`<em class="${d>=0?'up':'down'}">${d>=0?'▲':'▼'} ${d>=0?'+':''}${d.toLocaleString('en-US')}%</em>`:''}<small>${esc(m.prev?`${m.prev} previous`:'')}</small></div>`}).join('')}</div>
    <p class="xgsc-period">${ic('clock')}${esc(r.period)}</p></div></article>`;

  // social insight card (no engagement metrics — content only)
  const socialCard = s => `<article class="xsoc"><header><span class="xsoc-av"><svg viewBox="0 0 106 128" aria-hidden="true"><use href="#hx"/></svg></span><span><b>HUXENTECH</b><small>${esc(s.fmt)}</small></span><em>${esc(s.tag)}</em></header>
    <div class="xsoc-art"><span>${esc(s.title)}</span></div><p>${esc(s.text)}</p>
    <a class="xlink xsoc-link" href="${s.url||s.link}">${s.url?'View post':'Read the full guide'}<span class="vh"> — ${esc(s.title)}</span></a></article>`;

  // Meta Business Suite insight card (figures from client screenshots)
  const delta = d => `<em class="${d.startsWith('-')?'down':'up'}">${d.startsWith('-')?'▼':'▲'} ${esc(d.replace(/^[+-]/,''))}</em>`;
  const metaCard = (c, period, shot) => `<article class="xmeta">
    <header><span class="xmeta-src"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07"/></svg>Facebook insights</span><span class="xmeta-name">${esc(c.name)}</span></header>
    ${shot?`<a class="xgsc-shot" href="${shot}" data-lightbox aria-label="${esc(c.name)} — open screenshot"><img src="${shot}" alt="${esc(c.name)} — Facebook insights screenshot" loading="lazy" decoding="async"><span class="xgsc-zoom">${ic('search')}View</span></a>`:''}
    <div class="xmeta-hero"><span>Views</span><b>${counter(c.views)}</b>${delta(c.viewsD)}<svg class="xmeta-spark" viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34 L18 33 L30 30 L42 12 L50 26 L62 31 L80 32 L96 28 L108 18 L120 22" fill="none" stroke="currentColor" stroke-width="2"/></svg></div>
    <div class="xmeta-grid">${c.m.map(([l,v,d])=>`<div><span>${esc(l)}</span><b>${counter(v)}</b>${delta(d)}</div>`).join('')}</div>
    <div class="xmeta-extra">${c.extra.map(([l,v,d])=>`<span><small>${esc(l)}</small><b>${esc(v)}</b>${delta(d)}</span>`).join('')}</div>
    <p class="xgsc-period">${ic('clock')}${esc(period)}</p></article>`;

  // market banner panel: flag badge, twin live clocks, fact tiles
  const market = (m, tz) => `<div class="vp vp-market">
    <div class="vp-head"><span class="vp-flag"><img src="/media/flags/${m.flag}.svg" alt="${esc(m.name)} flag" width="60" height="40"></span><div><b>${esc(m.name)}</b><small>Target market · ${esc(m.cities.slice(0,3).join(' · '))}</small></div><span class="vp-live"><i></i>Live</span></div>
    <div class="vp-clocks"><div><small>${esc(m.cities[0])}</small><b class="xclock"><span data-clock="${tz}">--:--</span></b><span>Local time</span></div><i aria-hidden="true">${ic('clock')}</i><div><small>Shanghai</small><b class="xclock"><span data-clock="Asia/Shanghai">--:--</span></b><span>Our team (UTC+8)</span></div></div>
    <p class="vp-overlap">${ic('check')}${esc(m.overlap)}</p>
    <div class="vp-facts">${[['Language',m.lang,'globe'],['Currency',m.cur,'chart'],['Time zone',m.tz,'clock'],['Key cities',m.cities.join(', '),'pin']].map(r=>`<div>${ic(r[2])}<small>${esc(r[0])}</small><b>${esc(r[1])}</b></div>`).join('')}</div>
    <div class="vp-foot"><span>Remote delivery, planned around your time zone</span><span class="vp-pill">${ic('globe')}${esc(m.short)}</span></div></div>`;

  // real Facebook screenshot card
  const fbIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07"/></svg>';
  const shotCard = (s, period) => `<article class="xfb">
    <header><span class="xmeta-src">${fbIcon}Facebook insights</span><span class="xmeta-name">${esc(s.client)}</span></header>
    <a class="xfb-shot" href="${s.src}" data-lightbox aria-label="${esc(s.client)} — ${esc(s.label)}: open full-size screenshot"><img src="${s.src}" alt="${esc(s.client)} — Facebook ${esc(s.label.toLowerCase())} screenshot, ${esc(period)}" loading="lazy" decoding="async"><span class="xgsc-zoom">${ic('search')}View full size</span></a>
    <div class="xfb-foot"><div><b>${esc(s.label)}</b><small>${esc(period)}</small></div><span class="xfb-kpi"><b>${counter(s.views)}</b> views <em class="up">▲ ${esc(s.delta)}</em></span></div></article>`;

  return {byCat, orbit, team, quote, journey, sectors, audit, gsc, socialCard, metaCard, market, shotCard};
}
