// Build all English inner pages from shared templates.
// Usage: node build/build.mjs   (no dependencies)
// Header, footer, SVG symbols, base styles and the WebGL field are taken from index.html so every page matches the homepage.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {S as SV, CATS, PROCESS, WHY} from './content/services.mjs';
import {I as IND} from './content/industries.mjs';
import {M as MK, LOCAL} from './content/markets.mjs';
import {WORK, ARTICLES, SOCIAL, META, META_PERIOD} from './content/misc.mjs';
import {TEAM, TESTIMONIALS} from './content/people.mjs';
import {makeVisuals} from './visuals.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const wr = (f, s) => { fs.mkdirSync(path.dirname(path.join(ROOT, f)), {recursive:true}); fs.writeFileSync(path.join(ROOT, f), s); };
const HOME = rd('index.html');
const cut = (s, a, b, from=0) => { const i = s.indexOf(a, from); if (i < 0) throw new Error('marker not found: '+a); const j = s.indexOf(b, i + a.length); if (j < 0) throw new Error('end not found: '+b); return s.slice(i, j); };

/* ---------- shared pieces extracted from the homepage ---------- */
const baseCss = cut(HOME, '<style>', '</style>').slice(7);
// one stylesheet for inner pages: homepage base + shared nav + results + inner-page styles (purged and minified at the end)
const CSS_SOURCES = [baseCss, rd('assets/home-extra.css'), rd('assets/navigation.css'), rd('build/pages.css'), rd('build/visuals.css')];
const fieldJs = cut(HOME, 'const cv = document.getElementById(\'field\');', '/* ===================== hero dust particles');
wr('assets/v2/pages.js', rd('build/runtime.js').replace('/*@@FIELD@@*/', fieldJs).replace('/*@@LEADFORM@@*/', rd('build/lead-form.js')));
const headLinks = [...HOME.slice(0, HOME.indexOf('<style>')).matchAll(/<link rel="(?:icon|preconnect|preload)"[^>]*>(?:<noscript>.*?<\/noscript>)?/g)].map(m => m[0]).join('\n');
const SVGDEFS = cut(HOME, '<svg width="0" height="0"', '</svg>') + '</svg>';
const fixLinks = s => s.replace(/href="#top"/g, 'href="/"').replace(/href="#process"/g, 'href="/#process"');
const TOPBAR = fixLinks(cut(HOME, '<div class="progress-top"', '<header class="nav"'));
const HEADER = fixLinks(cut(HOME, '<header class="nav" id="nav">', '</header>') + '</header>');
const FOOTER = fixLinks(cut(HOME, '<footer class="cta" id="contact"', '</footer>') + '</footer>').replace(/<h4>/g, '<h3 class="fh">').replace(/<\/h4>/g, '</h3>');
const LEG = Object.fromEntries(JSON.parse(rd('build/source/legacy.json')).map(p => [p.path, p]));
const RESULTS = rd('build/source/results-section.html');
const LEGACY_WORK = JSON.parse(rd('build/content/showcase-legacy.json')).filter(work => !work.preview_only && !work.hidden);
// structured results data parsed from the supplied Search Console screenshots section
const GSC = [...RESULTS.matchAll(/<article class="result-card">([\s\S]*?)<\/article>/g)].map(m=>{const a=m[1];
  return {title:(a.match(/<h3>([^<]*)<\/h3>/)||[])[1], type:(a.match(/class="result-type">([^<]*)</)||[])[1], img:(a.match(/<img src="([^"]*)"/)||[])[1],
    metrics:[...a.matchAll(/<strong>([^<]*)<\/strong><span>([^<]*?)(?:<br>([^<]*))?<\/span>/g)].map(x=>({v:x[1], label:x[2].replace(/ · shown period/,''), prev:(x[3]||'').replace(/ previous$/,'')})),
    period:(a.match(/class="result-period">([^<]*)</)||[])[1]||''}});

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/&(?!(?:[a-z]+|#\d+);)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const NE = '<svg viewBox="0 0 14 14" aria-hidden="true"><use href="#ne"/></svg>';
const AR = '<svg viewBox="0 0 14 14" aria-hidden="true"><use href="#arr"/></svg>';
const BI = '<i><svg viewBox="0 0 10 10" fill="none" stroke-width="1.6"><path d="M2 8 8 2M3.5 2H8v4.5"/></svg></i>';
const P = {
  browser:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/>',
  search:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  spark:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"/>',
  pin:'<path d="M12 21s-6-5.4-6-10a6 6 0 0 1 12 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>',
  target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
  chat:'<path d="M5 5h14v10H9l-4 4z"/><path d="M9 10h6"/>',
  bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  code:'<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13 5l-2 14"/>',
  camera:'<rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8 7l1.5-2.5h5L16 7"/>',
  briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12h18"/>',
  play:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 9 5 3-5 3z"/>',
  shield:'<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
  factory:'<path d="M3 20V10l6 3V9l6 3V5h6v15z"/><path d="M7 16h2M12 16h2M17 16h2"/>',
  crane:'<path d="M5 20V5l14 3M5 5l6 3M19 8v5M17 13h4v3h-4z"/><path d="M3 20h8"/>',
  car:'<path d="M4 16v-3l2-5h12l2 5v3z"/><circle cx="8" cy="16.5" r="1.8"/><circle cx="16" cy="16.5" r="1.8"/>',
  cap:'<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6"/>',
  heart:'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  scale:'<path d="M12 4v16M6 20h12M5 7h14M7 7l-3 6a3 3 0 0 0 6 0zM17 7l-3 6a3 3 0 0 0 6 0z"/>',
  chart:'<path d="M4 20V4M4 20h16"/><path d="m8 15 4-4 3 3 5-6"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.5 3.9 5.5 3.9 9s-1.3 6.5-3.9 9c-2.6-2.5-3.9-5.5-3.9-9S9.4 5.5 12 3z"/>',
  home:'<path d="m3 11 9-7 9 7"/><path d="M5 10v10h14V10M10 20v-6h4v6"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 4 6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  doc:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
};
const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]||P.spark}</svg>`;
const icb = n => `<span class="xico">${ic(n)}</span>`;
const V = makeVisuals({esc, ic});
const QUERY = {seo:'oem flooring supplier australia', geo:'best b2b website partner', 'local-seo':'accountant near me', 'google-business-profile':'dentist near me', 'google-merchant-center':'preserved flower gift box'};
const TZ = {usa:'America/New_York', canada:'America/Toronto', uk:'Europe/London', germany:'Europe/Berlin', france:'Europe/Paris', australia:'Australia/Sydney', singapore:'Asia/Singapore', malaysia:'Asia/Kuala_Lumpur'};
const btn = (label, href, kind='grad') => kind==='grad' ? `<a class="btn btn-grad" href="${href}">${esc(label)} ${BI}</a>` : `<a class="btn btn-${kind}" href="${href}">${esc(label)}</a>`;
const ul = items => `<ul class="xlist">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
const pad2 = n => String(n).padStart(2, '0');
const svcName = slug => SV[slug]?.name || slug;
const indName = slug => IND[slug]?.name || slug;

/* legacy content accessor */
function L(p){
  const d = LEG[p] || {sections:[]}; const out = {h1:d.h1, desc:d.desc, title:d.title, pillars:[], head:null, insight:null};
  for (const s of d.sections){
    const it = s.items.map(x => { const k = x.indexOf(': '); return [x.slice(0,k).trim(), x.slice(k+2)]; });
    if (/section light$/.test(s.cls) || s.cls === 'section light'){ out.head = {h2:(it.find(x=>x[0]==='h2')||[])[1], p:(it.find(x=>x[0]==='p')||[])[1]};
      for (let k=0;k<it.length;k++) if (it[k][0]==='h3') out.pillars.push([it[k][1], (it[k+1]||[])[1]||'']); }
    if (/insight-band/.test(s.cls)){ const ps = it.filter(x=>x[0]==='p').map(x=>x[1]); out.insight = {h2:(it.find(x=>x[0]==='h2')||[])[1], ps:ps.filter(p=>p!=='How we approach the work')}; }
  }
  return out;
}

/* ---------- components ---------- */
// Round 3 §6: only figures the site itself evidences (8 market pages, EN + 中文, 6 published case studies, 12 industry pages).
// Do not add years/projects/offices until the company has verified and approved them.
const COMPANY = [['8','Target markets'],['2','Working languages · EN & 中文'],['6','Published case studies'],['12','Industries supported']];
function banner(o){
  const crumbs = o.crumbs ? `<nav class="xcrumb" aria-label="Breadcrumb" data-fade>${o.crumbs.map(([t,h],i)=> (i?'<span>/</span>':'') + (h?`<a href="${h}">${esc(t)}</a>`:`<b>${esc(t)}</b>`)).join('')}</nav>` : '';
  const stats = o.stats===false ? '' : `<div class="wrap xb-stats" data-fade>${(o.stats||COMPANY).map(([v,l])=>{const m=String(v).match(/^(\d+)(\+?)$/);return `<div><b>${m?`<span data-count="${m[1]}" data-suffix="${m[2]}">${esc(v)}</span>`:esc(v)}</b><span>${esc(l)}</span></div>`}).join('')}</div>`;
  return `<section class="xb${o.center?' is-center':''}${o.center&&o.stats===false&&!o.visual?' is-short':''}${o.cls?' '+o.cls:''}" data-field="${o.field||'rise'}" aria-labelledby="h1">
  <canvas id="dust" aria-hidden="true"></canvas><div class="xb-floor" aria-hidden="true"><i></i></div><div class="xb-horizon" aria-hidden="true"></div>
  <div class="wrap xb-inner">
    <div>${crumbs}<span class="eyebrow" data-fade>${esc(o.eyebrow)}</span><h1 id="h1" data-split>${esc(o.h1)}</h1><p class="xlead" data-fade>${esc(o.lead)}</p>
      ${o.ctas&&!o.ctas.length?'':`<div class="xb-ctas" data-fade>${(o.ctas||[['Get a free website audit','/free-website-audit/'],['Talk to our team','#contact','ghost']]).map(c=>btn(c[0],c[1],c[2])).join('')}${o.preview?`<a class="btn btn-ghost" href="${esc(o.preview)}" target="_blank" rel="noopener noreferrer">Preview website ↗</a>`:''}</div>`}
      ${o.chips?`<div class="xchips" data-fade>${o.chips.map(c=>`<span class="xchip">${esc(c)}</span>`).join('')}</div>`:''}${o.after||''}</div>
    ${o.visual?`<div class="xb-visual">${o.visual}</div>`:''}
  </div>${stats}
  <div class="xscroll" aria-hidden="true"><i></i>Scroll</div>
</section>`;
}
const panel = (title, tag, rows, floats=[]) => `<div class="xpanel"><div class="xpanel-h"><b>${esc(title)}</b><span class="xpanel-dots"><i></i><i></i><i></i></span></div>${rows.map(r=>`<div class="xrow">${icb(r[2]||'check')}<div><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div>${tag?`<em>${esc(tag)}</em>`:''}</div>`).join('')}</div>${floats.map((f,i)=>`<div class="xfloat f${i+1}"><i>${f[0]}</i>${esc(f[1])}</div>`).join('')}`;
function sec(o){
  const head = o.head ? `<div class="xh${o.head.center?' center':''}"><div><span class="eyebrow" data-fade>${esc(o.head.eyebrow||'')}</span><h2 data-split>${esc(o.head.h2)}</h2></div>${o.head.p?`<p data-fade>${esc(o.head.p)}</p>`:''}</div>` : '';
  return `<section class="xs${o.light?' light':''}${o.tight?' tight':''}${o.cls?' '+o.cls:''}"${o.id?` id="${o.id}"`:''}${o.field&&!o.light?` data-field="${o.field}"`:''}><div class="wrap">${o.pre||''}${head}${o.html||''}</div></section>`;
}
const marquee = items => `<section class="xs tight" style="padding:24px 0" aria-hidden="true"><div class="xmq"><div class="xmq-t">${[...items,...items].map(i=>`<span>${esc(i)}</span>`).join('')}</div></div></section>`;
const cards = (items, cols=3, numbered=true) => `<div class="xg c${cols}" data-stagger>${items.map((c,i)=>`<article class="xcard xspot">${numbered?`<div class="xnum">${pad2(i+1)}</div>`:icb(c[2]||'spark')}<h3 style="margin-top:28px">${esc(c[0])}</h3><p>${esc(c[1])}</p>${c[3]?`<a class="xlink" href="${c[3]}">${esc(c[4]||'Learn more')} ${NE}</a>`:''}</article>`).join('')}</div>`;
const bento = items => `<div class="xbento" data-stagger>${items.map(c=>`<article class="xcard xspot xglow ${c.cls||''}">${icb(c.icon||'spark')}<h3>${esc(c.t)}</h3><p>${esc(c.p)}</p>${c.href?`<a class="xlink" href="${c.href}">${esc(c.link||'Learn more')} ${NE}</a>`:''}</article>`).join('')}</div>`;
function tabs(list){
  return `<div data-tabs><div class="xt-list" role="tablist"><span class="xt-ink" aria-hidden="true"></span>${list.map((t,i)=>`<button type="button" role="tab" data-tab="${i}"${i?'':' class="on"'} aria-selected="${!i}">${esc(t.label)}</button>`).join('')}</div>
  ${list.map((t,i)=>`<div class="xt-panel" role="tabpanel" data-panel="${i}"${i?' hidden':''}><div><span class="xtag">${pad2(i+1)} / ${pad2(list.length)}</span><h3>${esc(t.h)}</h3>${t.p?`<p class="xmute" style="margin-top:12px;line-height:1.7">${esc(t.p)}</p>`:''}${t.items&&!t.p?`<p class="xmute" style="margin-top:14px;line-height:1.75;max-width:460px">The ${t.items.length} deliverables in this workstream are scoped with you before work begins and reviewed at agreed checkpoints.</p>`:''}${t.items&&t.p?ul(t.items):''}<a class="xlink" href="${t.href||'/contact/'}">${esc(t.link||'Discuss this workstream')} ${NE}</a></div>
    <div class="xt-art" aria-hidden="true"><div class="xmock"><small>${esc(t.mockSub||'Workstream')}</small><b>${esc(t.mock||t.label)}</b>${t.items?`<ul class="xmock-l">${t.items.slice(0,4).map((x,k)=>`<li style="--k:${k}">${ic('check')}<span>${esc(x)}</span></li>`).join('')}</ul>`:`<div class="xbars" style="margin-top:14px">${[86,64,72,48].map(w=>`<i style="--w:${w}%"></i>`).join('')}</div>`}</div></div></div>`).join('')}</div>`;
}
const stack = list => `<div class="xstack" data-stack>${list.map((c,i)=>`<article class="xstack-card" style="--i:${i}"><div class="xnum">${pad2(i+1)}</div><div><h3>${esc(c[0])}</h3><p>${esc(c[1])}</p></div>${c[2]?ul(c[2]):`<div class="xstage"><small>Stage ${pad2(i+1)} of ${pad2(list.length)}</small><div class="xstage-bar">${list.map((_,k)=>`<i${k<=i?' class="on"':''}></i>`).join('')}</div><p>${esc(c[3]||'')}</p></div>`}</article>`).join('')}</div>`;
function carousel(head, items, light){
  return `<div data-carousel><div class="xcar-head"><div><span class="eyebrow" data-fade>${esc(head.eyebrow||'')}</span><h2 data-split>${esc(head.h2)}</h2>${head.p?`<p class="${light?'':'xmute'}" style="margin-top:14px;max-width:520px;${light?'color:var(--dark-mute)':''}" data-fade>${esc(head.p)}</p>`:''}</div>
  <div class="xcar-nav"><button type="button" class="xcar-prev" aria-label="Previous">${AR}</button><button type="button" class="xcar-next" aria-label="Next">${AR}</button></div></div>
  <div class="xcar-track">${items.join('')}</div><div class="xcar-bar"><i></i></div></div>`;
}
const ccard = (t, p, href, icon, tag) => `<article class="xcard xspot">${icb(icon||'spark')}${tag?`<span class="xtag" style="margin:22px 0 0">${esc(tag)}</span>`:''}<h3 style="margin-top:${tag?'8':'26'}px">${esc(t)}</h3><p>${esc(p)}</p>${href?`<a class="xlink" href="${href}">Learn more<span class="vh"> about ${esc(t)}</span> ${NE}</a>`:''}</article>`;
const answer = (q, a, points=[]) => `<div class="xans" data-fade><div class="xans-q"><span class="xans-tag">${ic('spark')}Quick answer</span><h2>${esc(q)}</h2></div><div class="xans-a"><p>${esc(a)}</p>${points.length?`<ul>${points.map(x=>`<li>${ic('check')}<span>${esc(x)}</span></li>`).join('')}</ul>`:''}</div></div>`;
const lc = t => /^[A-Z][a-z]/.test(t) && !/^(Google|LinkedIn|Meta|Shopify|TikTok|Facebook|Instagram|WordPress|Gutenberg|Performance Max|Reels|Messenger)\b/.test(t) ? t[0].toLowerCase()+t.slice(1) : t;
const list = arr => arr.length > 1 ? arr.slice(0,-1).join(', ') + ' and ' + arr[arr.length-1] : arr.join('');
const gscSection = (light, head, items=GSC) => `<div data-carousel>${''}<div class="xcar-head"><div><span class="eyebrow" data-fade>${esc(head.eyebrow)}</span><h2 data-split>${esc(head.h2)}</h2>${head.p?`<p class="${light?'':'xmute'}" style="margin-top:14px;max-width:560px;${light?'color:var(--dark-mute)':''}" data-fade>${esc(head.p)}</p>`:''}</div><div class="xcar-nav"><button type="button" class="xcar-prev" aria-label="Previous">${AR}</button><button type="button" class="xcar-next" aria-label="Next">${AR}</button></div></div><div class="xcar-track xgsc-track">${items.map(V.gsc).join('')}</div><div class="xcar-bar"><i></i></div><p class="xnote-sample" style="${light?'':'color:var(--mute)'}">Anonymised client examples from supplied Google Search Console screenshots. Results vary by market, competition and resources.</p></div>`;
const metaShot = c => { for (const ext of ['webp','png','jpg']) { const f = `media/social/social-${c.id}.${ext}`; if (fs.existsSync(path.join(ROOT, f))) return '/' + f; } return null; };
// real social screenshots: every image dropped into /media/social (any file name) is shown as a framed screenshot
const SOCIAL_SHOTS = fs.existsSync(path.join(ROOT,'media/social')) ? fs.readdirSync(path.join(ROOT,'media/social')).filter(f=>/\.(webp|png|jpe?g)$/i.test(f)).sort().map(f=>'/media/social/'+f) : [];
const FB_SHOTS = [
  {file:'fb-a-1-overview', client:'Client example A', label:'Performance overview', views:'532.2K', delta:'607.4%'},
  {file:'fb-b-overview',   client:'Client example B', label:'Performance overview', views:'465.4K', delta:'350.8%'},
  {file:'fb-c-overview',   client:'Client example C', label:'Performance overview', views:'292.3K', delta:'719.1%'},
  {file:'fb-a-2-views',    client:'Client example A', label:'Views dashboard',      views:'532,168', delta:'607%'},
  {file:'fb-d-overview',   client:'Client example D', label:'Performance overview', views:'93.7K',  delta:'496.5%'},
  {file:'fb-a-3-home',     client:'Client example A', label:'Page insights',        views:'532K',   delta:'607%'},
  {file:'fb-e-overview',   client:'Client example E', label:'Performance overview', views:'24.5K',  delta:'242.9%'},
].map(x=>({...x, src:`/media/social/${x.file}.webp`})).filter(x=>fs.existsSync(path.join(ROOT, x.src)));
const shotGallery = (light, shots) => !shots.length ? '' : `<div class="xshots" data-stagger>${shots.map((src,i)=>`<figure class="xshotcard"><a class="xgsc-shot" href="${src}" data-lightbox aria-label="Open Facebook insights screenshot ${i+1}"><img src="${src}" alt="Facebook insights screenshot ${i+1} — client page performance, last 30 days" loading="lazy" decoding="async"><span class="xgsc-zoom">${ic('search')}View full size</span></a><figcaption><span class="xmeta-src"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07"/></svg>Facebook insights</span><span>${esc(META_PERIOD)}</span></figcaption></figure>`).join('')}</div>`;
const metaSection = (light, head) => `<div data-carousel><div class="xcar-head"><div><span class="eyebrow" data-fade>${esc(head.eyebrow)}</span><h2 data-split>${esc(head.h2)}</h2>${head.p?`<p class="${light?'':'xmute'}" style="margin-top:14px;max-width:560px;${light?'color:var(--dark-mute)':''}" data-fade>${esc(head.p)}</p>`:''}</div><div class="xcar-nav"><button type="button" class="xcar-prev" aria-label="Previous">${AR}</button><button type="button" class="xcar-next" aria-label="Next">${AR}</button></div></div><div class="xcar-track xfb-track">${(FB_SHOTS.length?FB_SHOTS.map(x=>V.shotCard(x, META_PERIOD)):META.map(c=>V.metaCard(c, META_PERIOD, metaShot(c)))).join('')}</div><div class="xcar-bar"><i></i></div><p class="xnote-sample" style="${light?'':'color:var(--mute)'}">Anonymised client examples. Real Meta Business Suite screenshots (${META_PERIOD.replace('Last 30 days · ','')}, compared with the previous 30 days). Select a screenshot to view it full size. Results vary.</p></div>`;
const hscroll = (head, steps) => `<section class="xs" data-hscroll data-field="tunnel"><div class="wrap"><div class="xh"><div><span class="eyebrow" data-fade>${esc(head.eyebrow)}</span><h2 data-split>${esc(head.h2)}</h2></div>${head.p?`<p data-fade>${esc(head.p)}</p>`:''}</div>
  <div class="xh-wrap"><div class="xh-track">${steps.map((s,i)=>`<article class="xh-step xglow"><div class="xnum">${pad2(i+1)}</div><h3>${esc(s[0])}</h3><p>${esc(s[1])}</p></article>`).join('')}</div></div><div class="xh-prog"><i></i></div></div></section>`;
const SHARED_FAQ = [['What happens after an initial conversation?','We review your goals and the information available, then discuss scope, responsibilities and next steps. Specific deliverables and timelines are agreed before work begins.'],['Can results or rankings be guaranteed?','No. Outcomes depend on the market, competition, website and resources. We agree meaningful ways to review progress without promising rankings or business results.'],['Do you work with clients outside China?','Yes. Our team is based in China and works remotely with clients across international markets, with communication planned around time zones.']];
const faq = (list, light=true, title='Questions, answered.') => `<div class="xfaq"><div class="xfaq-side"><span class="eyebrow" data-fade>Frequently asked questions</span><h2 data-split>${esc(title)}</h2><p class="${light?'':'xmute'}" style="${light?'color:var(--dark-mute)':''}" data-fade>Still unsure? Email <a href="mailto:info@huxentech.com" style="text-decoration:underline">info@huxentech.com</a> and we’ll help you find the right next step.</p></div>
  <div>${list.map((q,i)=>`<details${i?'':' open'}><summary>${esc(q[0])}<i aria-hidden="true"></i></summary><p>${esc(q[1])}</p></details>`).join('')}</div></div>`;
const compare = (a, b) => `<div class="xcomp" data-fade><div><span class="xtag">${esc(a[0])}</span><h3>${esc(a[1])}</h3>${ul(a[2])}</div><div><span class="xtag" style="color:#d8cfff">${esc(b[0])}</span><h3>${esc(b[1])}</h3>${ul(b[2])}</div></div>`;
const statement = (h, ps, extra='') => `<div class="xstate-wrap"><div><span class="eyebrow" data-fade>How we approach the work</span><p class="xstate" data-split>${esc(h)}</p></div><div data-fade>${ps.map(p=>`<p style="margin-bottom:14px">${esc(p)}</p>`).join('')}${extra}</div></div>`;
const stats = list => `<div class="xstats" data-stagger>${list.map(s=>`<div class="xstat xglow"><b><span data-count="${s[0]}" data-suffix="${s[1]||''}">0</span></b><span>${esc(s[2])}</span></div>`).join('')}</div>`;
const rel = list => `<div class="xrel" data-stagger>${list.map(r=>`<a href="${r[2]}"><span><b>${esc(r[0])}</b>${r[1]?`<small>${esc(r[1])}</small>`:''}</span><i>${NE}</i></a>`).join('')}</div>`;
const check = list => `<div class="xcheck" data-stagger>${list.map(c=>`<div><b>${esc(c[0])}</b><p>${esc(c[1])}</p></div>`).join('')}</div>`;
const flagTile = (slug, extra='') => { const m = MK[slug]; return `<a class="xflag${extra}" href="/markets/${slug}/"><img src="/media/flags/${m.flag}.svg" alt="" width="64" height="43" loading="lazy"><span>${esc(m.name)}</span><small>${esc(m.cities.slice(0,2).join(' · '))}</small></a>`; };
const workCard = (w, i) => `<a href="/work/${w.slug}/" data-cat="${w.cat}"><span class="n">${pad2(i+1)}</span><img src="/media/${w.img}.webp" srcset="/media/${w.img}-480.webp 480w, /media/${w.img}-720.webp 720w, /media/${w.img}.webp 880w" sizes="(max-width: 700px) calc(100vw - 40px), 50vw" alt="${esc(w.name)} website" loading="lazy" width="880" height="587"><div class="cap"><div><h3>${esc(w.name)}</h3><div class="cat">${esc(w.sector)} · ${esc(w.focus.join(' · '))}</div></div><span class="go">${NE}</span></div></a>`;
const legacyWorkCard = (w, i) => `<a href="${esc(w.preview_only ? w.image : w.url)}" target="_blank" rel="noopener noreferrer" data-cat="${esc(w.category)}"${i>=6?' class="hide"':''}><span class="n">${pad2(i+7)}</span><img src="${esc(w.image)}" srcset="${esc(w.image.replace(/\.webp$/,'-560.webp'))} 560w, ${esc(w.image.replace(/\.webp$/,'-800.webp'))} 800w, ${esc(w.image)} 1100w" sizes="(max-width: 700px) calc(100vw - 40px), 50vw" alt="${esc(w.name)} website showcase" loading="lazy" decoding="async" width="1100" height="734" style="filter:hue-rotate(255deg) saturate(.9)"><div class="cap"><div><h3>${esc(w.name)}</h3><div class="cat">${w.preview_only ? 'Website showcase · View image ↗' : 'Website showcase · Preview website ↗'}</div></div><span class="go">${NE}</span></div></a>`;

/* ---------- page shell ---------- */
// Launch switches: set SITE_URL to the production domain and INDEXABLE=1 when these pages should be indexed.
const SITE = (process.env.SITE_URL || 'https://huxentech1122.vercel.app').replace(/\/$/, '');
const INDEXABLE = process.env.INDEXABLE === '1';
const ORG = {'@type':'Organization','@id':SITE+'/#org','name':'HUXENTECH','url':SITE+'/','email':'info@huxentech.com','telephone':'+86 158 6784 9392','description':'Website development, Google SEO, GEO, digital advertising, social media marketing and AI solutions for businesses growing internationally.','areaServed':['United States','Canada','United Kingdom','Germany','France','Australia','Singapore','Malaysia'],'knowsAbout':['Website development','Search engine optimisation','Generative engine optimisation','Digital advertising','Social media marketing','AI automation']};
const unesc = s => s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
function schemaFor(o){
  const url = SITE + o.path, graph = [ORG, {'@type':'WebSite','@id':SITE+'/#site','url':SITE+'/','name':'HUXENTECH','publisher':{'@id':SITE+'/#org'},'inLanguage':'en'},
    {'@type':o.pageType||'WebPage','@id':url+'#page','url':url,'name':o.title,'description':o.desc,'isPartOf':{'@id':SITE+'/#site'},'inLanguage':'en'}];
  const crumb = o.main.match(/<nav class="xcrumb"[^>]*>([\s\S]*?)<\/nav>/);
  if (crumb){ const items = [...crumb[1].matchAll(/<(?:a href="([^"]*)"|b)>([^<]*)<\/(?:a|b)>/g)];
    graph.push({'@type':'BreadcrumbList','itemListElement':items.map((m,i)=>({'@type':'ListItem','position':i+1,'name':unesc(m[2]),...(m[1]?{'item':SITE+m[1]}:{item:url})}))}); }
  const qa = [...o.main.matchAll(/<details[^>]*><summary>([\s\S]*?)<i aria-hidden="true"><\/i><\/summary><p>([\s\S]*?)<\/p><\/details>/g)];
  if (qa.length) graph.push({'@type':'FAQPage','mainEntity':qa.map(m=>({'@type':'Question','name':unesc(m[1]),'acceptedAnswer':{'@type':'Answer','text':unesc(m[2])}}))});
  for (const extra of (o.schema||[])) graph.push(extra);
  return JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c');
}
function page(o){
  const zh = fs.existsSync(path.join(ROOT, 'zh', o.path, 'index.html')) ? `/zh${o.path}` : '/zh/';
  const top = TOPBAR.replace('href="/zh/"', `href="${zh}"`);
  const header = HEADER.replace('href="/" hreflang="en"', `href="${o.path}" hreflang="en"`).replace('href="/zh/" hreflang="zh-Hans"', `href="${zh}" hreflang="zh-Hans"`);
  const url = SITE + o.path;
  const ogImg = SITE + (o.image || '/media/inner-banner.webp');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta name="robots" content="${INDEXABLE?'index, follow, max-image-preview:large':'noindex, nofollow'}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="HUXENTECH"><meta property="og:type" content="${o.pageType==='Article'?'article':'website'}"><meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:image" content="${ogImg}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(o.title)}"><meta name="twitter:description" content="${esc(o.desc)}">
<meta name="theme-color" content="#050509">
${headLinks}
<link rel="stylesheet" href="/assets/v2/site.css?v=@@CSSV@@">
${o.preload?`<link rel="preload" as="image" href="${o.preload}" fetchpriority="high">`:''}
<link rel="alternate" hreflang="en" href="${url}"><link rel="alternate" hreflang="zh-Hans" href="${SITE}${zh}"><link rel="alternate" hreflang="x-default" href="${url}">
<script type="application/ld+json">${schemaFor(o)}</script>
<script defer src="/assets/navigation.js?v=@@NAVV@@"></script>
</head>
<body class="xp ${o.body||''}">
${SVGDEFS}
<canvas id="field" aria-hidden="true"></canvas>
${o.read?'<div class="xread" aria-hidden="true"><i></i></div>':''}
${top}
${header}

<main id="top">
${o.main}
</main>

${FOOTER}
<script defer src="/assets/vendor/gsap.min.js"></script>
<script defer src="/assets/vendor/ScrollTrigger.min.js"></script>
<script defer src="/assets/vendor/lenis.min.js"></script>
${(o.js||[]).map(j=>`<script defer src="${j}?v=@@JSV@@"></script>`).join('')}
<script defer src="/assets/v2/pages.js?v=@@JSV@@"></script>
</body>
</html>
`;
  OUT.push({file:o.path.replace(/^\//, '') + 'index.html', html, path:o.path, title:o.title, desc:o.desc});
  BUILT.push(o.path);
}
const OUT = [];
const BUILT = [];
const T = s => `${s} | HUXENTECH`;
const svcCard = slug => { const s = SV[slug]; return ccard(s.name, L(`/services/${slug}/`).desc, `/services/${slug}/`, s.icon, CATS[s.cat].title); };
const indCard = slug => { const d = IND[slug]; return ccard(d.name, L(`/industries/${slug}/`).desc, `/industries/${slug}/`, d.icon, 'Industry'); };

/* ================= SERVICE DETAIL ================= */
for (const [slug, s] of Object.entries(SV)){
  const p = `/services/${slug}/`, l = L(p), cat = CATS[s.cat];
  const h1 = l.h1.includes(':') ? l.h1.split(':').slice(1).join(':').trim() : (l.desc.length < 90 ? l.desc : s.name);
  const lead = l.h1.includes(':') ? l.desc : (h1===l.desc ? `${s.name} from HUXENTECH covers ${s.out.map(o=>/^[A-Z][a-z]/.test(o[0])&&!/^(Gutenberg|LinkedIn|Performance Max|Messenger|Meta|Google|Shopify|TikTok|Spark|Pixel|Facebook|Instagram|Reels)\b/.test(o[0])?o[0][0].toLowerCase()+o[0].slice(1):o[0]).join(', ').replace(/, ([^,]*)$/,' and $1')} — planned around your audience, markets and goals.` : l.desc);
  const main = [
    banner({crumbs:[['Home','/'],['Services','/services/'],[s.name]], eyebrow:s.name, h1, lead, field:cat.field, chips:s.tabs.map(t=>t[0]),
      visual:V.byCat[s.cat]({...s, query:QUERY[slug]})}),
    marquee(s.tabs.flatMap(t=>t[2])),
    sec({light:true, pre:answer(`What does ${s.name} include?`, `${l.desc} At HUXENTECH it typically covers ${list(s.out.map(o=>lc(o[0])))}, delivered in four stages: ${list(PROCESS[s.cat].map(x=>x[0].toLowerCase()))}. Scope and reporting are agreed before work begins, and results are never guaranteed.`, s.tabs.map(t=>t[1])), head:{eyebrow:'Our approach', h2:l.head?.h2||'A considered path from strategy to execution.', p:l.head?.p}, html:cards(l.pillars.length?l.pillars:s.out, 3)}),
    sec({field:'flowerL', head:{eyebrow:'What’s included', h2:`Everything ${s.name.toLowerCase().includes('marketing')?'your channel':'the work'} needs, in one plan.`, p:'Choose the workstreams that fit your goals. Deliverables, responsibilities and reporting are agreed before we begin.'},
      html:tabs(s.tabs.map(t=>({label:t[0], h:t[1], items:t[2], mock:t[0], mockSub:s.name})))}),
    sec({light:true, head:{eyebrow:'How we work', h2:'Four clear stages. No surprises.', p:'A repeatable process keeps scope, ownership and progress visible at every step.'}, html:stack(PROCESS[s.cat].map(x=>[x[0],x[1],null,'Agreed with you before we move on.']))}),
    sec({field:'orb', head:{eyebrow:'Why HUXENTECH', h2:`${cat.title} with a global perspective.`, p:l.insight?.ps?.[0]}, html:bento([
      {t:WHY[s.cat][0][0], p:WHY[s.cat][0][1], icon:'globe', cls:'w4 feature'}, {t:WHY[s.cat][1][0], p:WHY[s.cat][1][1], icon:'clock'},
      {t:WHY[s.cat][2][0], p:WHY[s.cat][2][1], icon:'search'}, {t:WHY[s.cat][3][0], p:WHY[s.cat][3][1], icon:'shield'},
      {t:'Built by one connected team', p:'Strategy, design, development and marketing work from the same plan — so channels support each other.', icon:'users'}])}),
    ...(['seo','geo','local-seo','web-design'].includes(slug) ? [sec({light:true, html:gscSection(true, {eyebrow:'Proof, in context', h2:'Search Console results from client websites.', p:'Real, anonymised Google Search Console screenshots with the reporting period shown.'}, GSC.slice(0,8))})] : []),
    ...(['social-media','facebook','meta-ads','advertising'].includes(slug) ? [sec({light:true, html:metaSection(true, {eyebrow:'Proof, in context', h2:'Facebook insights from client pages.', p:'Real Meta Business Suite screenshots — last 30 days versus the 30 days before.'})})] : []),
    sec({light:true, html:carousel({eyebrow:'Where it fits', h2:'Industries we often support.', p:'Every sector has its own buyer journey. Explore how this service adapts.'}, s.ind.map(indCard), true)}),
    sec({field:'halo', head:{eyebrow:'Connected services', h2:'Works better together.', p:'A stronger digital presence brings the right channels together.'}, html:rel(s.rel.map(r=>[svcName(r), CATS[SV[r].cat].title, `/services/${r}/`]))}),
    sec({light:true, html:faq([...s.faq, ...SHARED_FAQ.slice(0,2)])}),
  ].join('\n');
  page({path:p, title:T(`${s.name} for international growth`), desc:l.desc, main, schema:[{'@type':'Service','name':s.name,'serviceType':s.name,'description':l.desc,'provider':{'@id':SITE+'/#org'},'areaServed':ORG.areaServed,'url':SITE+p,'hasOfferCatalog':{'@type':'OfferCatalog','name':`${s.name} workstreams`,'itemListElement':s.tabs.map(t=>({'@type':'Offer','itemOffered':{'@type':'Service','name':t[0],'description':t[2].join('; ')}}))}}]});
}

/* ================= INDUSTRY DETAIL ================= */
const WHO = {manufacturing:'manufacturers', construction:'construction companies', ecommerce:'e-commerce brands', automotive:'automotive businesses', education:'education providers', healthcare:'healthcare providers', 'law-firms':'law firms', accounting:'accounting firms', 'financial-services':'financial services firms', immigration:'immigration advisers', 'local-business':'local businesses', 'real-estate':'real estate businesses'};
for (const [slug, d] of Object.entries(IND)){
  const p = `/industries/${slug}/`, l = L(p);
  const w = WORK.find(x=>x.ind===slug);
  const main = [
    banner({crumbs:[['Home','/'],['Industries','/industries/'],[d.name]], eyebrow:`${d.name} · Industry`, h1:l.h1, lead:l.desc, field:'flowerR', chips:d.chips,
      visual:V.journey('How buyers decide', `${d.name} buyer journey`, d.journey, d.icon)}),
    marquee(d.chips.concat(d.help.map(h=>h.split(' ').slice(0,4).join(' ')))),
    sec({light:true, pre:answer(`How can ${WHO[slug]} win more customers online?`, `Make the buyer’s decision easier. For ${WHO[slug]}, that usually means ${list(d.help.slice(0,3).map(lc))}. Pair a clear website with ${list(d.svc.slice(1,3).map(k=>svcName(k)))}, then measure enquiries rather than traffic alone.`, d.journey.map(j=>`${j[0]}: ${j[1]}`).slice(0,4)), head:{eyebrow:'The challenge', h2:'Where good businesses lose buyers.', p:'Most lost enquiries are not about price — they come from missing information, unclear paths and low trust.'},
      html:compare(['Common challenges','What gets in the way',d.chal], ['How we help','What we build instead',d.help])}),
    hscroll({eyebrow:'Buyer journey', h2:`How ${d.name.toLowerCase()} customers decide.`, p:'We map every stage, then make sure your website and channels answer the questions that come up along the way.'}, d.journey),
    sec({light:true, head:{eyebrow:'Our approach', h2:l.head?.h2||'Built around the way your customers decide.', p:l.head?.p}, html:cards(l.pillars, 3)}),
    sec({field:'orb', html:statement(l.insight?.h2||'Clarity wins enquiries.', l.insight?.ps||[], w?`<a class="xlink" href="/work/${w.slug}/">See related work: ${esc(w.name)} ${NE}</a>`:'')}),
    sec({light:true, html:carousel({eyebrow:'Recommended services', h2:'The right mix for your sector.', p:'Choose the channels that fit your audience, then connect them into one plan.'}, d.svc.map(svcCard), true)}),
    sec({field:'halo', head:{eyebrow:'Target markets', h2:'Reach buyers across borders.', p:'Market-specific language, search and contact paths for the regions you serve.', center:true}, html:`<div class="xflags" data-stagger>${Object.keys(MK).map(k=>flagTile(k)).join('')}</div>`}),
    sec({light:true, html:faq([...d.faq, ...SHARED_FAQ.slice(0,2)])}),
  ].join('\n');
  page({path:p, title:T(`${d.name} websites & digital marketing`), desc:l.desc, main, schema:[{'@type':'Service','name':`Digital growth for ${d.name.toLowerCase()}`,'audience':{'@type':'BusinessAudience','name':d.name},'provider':{'@id':SITE+'/#org'},'serviceType':d.svc.map(svcName),'url':SITE+p}]});
}

/* ================= MARKET DETAIL ================= */
for (const [slug, m] of Object.entries(MK)){
  const p = `/markets/${slug}/`, l = L(p);
  const main = [
    banner({crumbs:[['Home','/'],['Markets','/markets/'],[m.name]], eyebrow:`Target market · ${m.name}`, h1:l.h1, lead:l.desc, field:'rise', chips:m.cities,
      stats:[[m.short,'Target market'],[m.cur.split(' (')[1]?.replace(')','')||m.cur,'Currency'],[m.tz.split(' (')[0],'Time zone'],['Remote','Delivery from China']],
      visual:V.market(m, TZ[slug])}),
    sec({tight:true, head:{eyebrow:'Market at a glance', h2:`${m.name}, in context.`, p:'General context to plan language, timing and channels. This page describes a target market, not an office location.'},
      html:cards([['Language',m.lang,'globe'],['Currency',m.cur,'chart'],['Time zone',m.tz,'clock'],['Key cities',m.cities.join(', '),'pin']], 4, false)}),
    sec({light:true, pre:answer(`How do you reach customers in ${m.name}?`, `Start with native-quality content in ${m.lang.split(' (')[0].replace(/ and /,' or ')}, pricing in ${m.cur.split(' (')[1]?.replace(')','')||m.cur} and contact options that suit the local time zone (${m.tz.split(' (')[0]}). Then build visibility on Google and the social platforms your buyers use, and track enquiries by market.`, m.expect.map(e=>e[0])), head:{eyebrow:'What buyers expect', h2:'Meet local expectations first.', p:'Small details signal that you understand the market — and they shape whether visitors trust you enough to enquire.'}, html:cards(m.expect, 2)}),
    sec({field:'flowerL', head:{eyebrow:'Channel mix', h2:'Where your customers spend attention.', p:'A starting point for planning; the right mix depends on your audience and offer.'},
      html:tabs(m.channels.map(c=>({label:c[0], h:`${c[0]} in ${m.name}`, p:c[1], items:null, mock:c[0], mockSub:m.name})))}),
    sec({light:true, head:{eyebrow:'Localisation checklist', h2:'Six things to get right.', p:'Translation is only the start. These are the details we review before launch.'}, html:check(LOCAL)}),
    sec({field:'orb', html:statement(l.insight?.h2||'Global perspective. Local context.', l.insight?.ps||[])}),
    sec({light:true, head:{eyebrow:'Our approach', h2:l.head?.h2||'Global perspective. Local context.', p:l.head?.p}, html:cards(l.pillars, 3)}),
    sec({field:'halo', html:carousel({eyebrow:'Ways we can help', h2:`Services for ${m.name}.`, p:'Select services to suit your market and customer journey.'}, ['web-design','seo','local-seo','advertising','social-media','geo'].map(svcCard))}),
    sec({light:true, html:faq([[`Do you have an office in ${m.name}?`,'No. This page describes a target market. Our team is based in China and works with clients remotely, planning communication around time zones.'],[`Can you create content in ${m.lang.split(' (')[0].split(',')[0]}?`,'Yes. We plan native-quality content for each market and agree review steps with your team before publishing.'], ...SHARED_FAQ.slice(0,2)])}),
    sec({field:'flowerR', head:{eyebrow:'Other markets', h2:'Explore more markets.', center:true}, html:`<div class="xflags" data-stagger>${Object.keys(MK).map(k=>flagTile(k, k===slug?' on':'')).join('')}</div>`}),
  ].join('\n');
  page({path:p, title:T(`Websites & digital marketing for ${m.name}`), desc:l.desc, main, schema:[{'@type':'Service','name':`Digital growth in ${m.name}`,'areaServed':{'@type':'Country','name':m.name},'provider':{'@id':SITE+'/#org'},'url':SITE+p}]});
}

/* ================= WORK DETAIL ================= */
WORK.forEach((w, i) => {
  const p = `/work/${w.slug}/`, l = L(p), next = WORK[(i+1)%WORK.length];
  const main = [
    banner({crumbs:[['Home','/'],['Work','/work/'],[w.name]], eyebrow:`Case study · ${w.sector}`, h1:w.name, lead:`A ${w.type.toLowerCase()} for the ${w.sector.toLowerCase()} sector, featured in the HUXENTECH portfolio.`, field:'flowerR', chips:w.focus,
      ctas:[['Start a similar project','/free-website-audit/'],['Talk to our team','/contact/','ghost']], preview:w.website,
      stats:[[w.type,'Project'],[w.focus.join(' + '),'Focus'],[w.sector,'Sector'],['On request','Verified results']],
      visual:`<div class="xshot"><img src="/media/${w.img}.webp" srcset="/media/${w.img}-480.webp 480w, /media/${w.img}-720.webp 720w, /media/${w.img}.webp 880w" sizes="(max-width: 700px) calc(100vw - 40px), 50vw" alt="${esc(w.name)} website preview" width="880" height="587" data-parallax></div><div class="xfloat f1"><i>✦</i>${esc(w.type)}</div>`}),
    sec({light:true, pre:answer(`What did HUXENTECH build for ${w.name}?`, `A ${w.type.toLowerCase()} for the ${w.sector.toLowerCase()} sector, focused on ${list(w.pri.map(x=>x[0].toLowerCase()))}. Verified performance figures are only published with client approval.`, w.focus.map(f=>`${f} delivered`)), html:`<div class="xsplit"><figure class="xframe xclip" style="margin:0"><img src="/media/${w.img}.webp" srcset="/media/${w.img}-480.webp 480w, /media/${w.img}-720.webp 720w, /media/${w.img}.webp 880w" sizes="(max-width: 700px) calc(100vw - 40px), 50vw" alt="${esc(w.name)} website" loading="lazy" data-parallax><figcaption>${esc(w.name)}</figcaption></figure>
      <div><span class="eyebrow" data-fade>Project overview</span><h2 data-split>A digital presence for ${esc(w.sector.toLowerCase())}.</h2><p class="xmute" style="margin-top:18px;line-height:1.75" data-fade>${esc((l.head?.p)||'This project is presented in the HUXENTECH website portfolio.')}</p>
      <div class="xchips" data-fade>${[w.sector, w.type, ...w.focus].map(c=>`<span class="xchip" style="color:#4a3fb0;background:#8364ff12;border-color:#8364ff33">${esc(c)}</span>`).join('')}</div>
      <a class="xlink" href="/work/">See all case studies ${NE}</a></div></div>`}),
    sec({field:'flowerL', head:{eyebrow:'Design priorities', h2:`What a ${w.sector.toLowerCase()} website has to do.`, p:'The priorities that typically shape projects in this sector — the considerations behind the work.'}, html:stack(w.pri.map(x=>[x[0],x[1],null,'A priority for buyers in this sector.']))}),
    sec({light:true, head:{eyebrow:'Gallery', h2:'Inside the experience.', center:true}, html:`<figure class="xframe xclip" style="aspect-ratio:16/8;margin:0"><img src="/media/${w.img}.webp" srcset="/media/${w.img}-480.webp 480w, /media/${w.img}-720.webp 720w, /media/${w.img}.webp 880w" sizes="(max-width: 700px) calc(100vw - 40px), 50vw" alt="${esc(w.name)} website" loading="lazy" data-parallax></figure>
      <div class="xg c2" style="margin-top:16px"><figure class="xframe" style="margin:0"><img src="/media/${w.img}.webp" srcset="/media/${w.img}-480.webp 480w, /media/${w.img}-720.webp 720w, /media/${w.img}.webp 880w" sizes="(max-width: 700px) calc(100vw - 40px), 50vw" alt="" loading="lazy" style="transform:scale(1.6);transform-origin:20% 30%"></figure><figure class="xframe" style="margin:0"><img src="/media/${w.img}.webp" srcset="/media/${w.img}-480.webp 480w, /media/${w.img}-720.webp 720w, /media/${w.img}.webp 880w" sizes="(max-width: 700px) calc(100vw - 40px), 50vw" alt="" loading="lazy" style="transform:scale(1.6);transform-origin:80% 60%"></figure></div>`}),
    sec({field:'orb', html:statement('Results are shared only when they are verified and approved.', ['No authorised, verified performance figures are published on this page. Growth results, reporting periods and sources can be added after the relevant approvals are in place.', 'Want to see how similar work could support your goals? We’re happy to walk you through our approach.'], `<a class="xlink" href="/results/">See anonymised search results ${NE}</a>`)}),
    sec({field:'halo', head:{eyebrow:'Services involved', h2:'The capabilities behind it.'}, html:rel([['Website Development','Build','/services/web-design/'],['Google SEO','Search','/services/seo/'],[indName(w.ind)+' industry','Industry','/industries/'+w.ind+'/']])}),
    sec({light:true, html:carousel({eyebrow:'More work', h2:'Explore other projects.', p:'Selected websites built for a wider world.'}, WORK.filter(x=>x!==w).map(x=>`<a class="xcard xspot" href="/work/${x.slug}/" style="padding:0;display:block"><div class="xframe" style="border-radius:0;aspect-ratio:16/10;box-shadow:none"><img src="/media/${x.img}.webp" srcset="/media/${x.img}-480.webp 480w, /media/${x.img}-720.webp 720w, /media/${x.img}.webp 880w" sizes="(max-width: 700px) calc(100vw - 40px), 50vw" alt="" loading="lazy"></div><div style="padding:22px"><span class="xtag">${esc(x.sector)}</span><h3>${esc(x.name)}</h3></div></a>`), true)}),
    sec({tight:true, field:'flowerR', html:`<a class="xrel" style="display:block" href="/work/${next.slug}/"><span style="display:flex;justify-content:space-between;align-items:center;gap:20px;padding:30px;border-radius:24px;border:1px solid var(--line);background:#111119aa"><span><span class="eyebrow">Next project</span><b style="font-size:clamp(1.8rem,4vw,3rem);font-weight:500;letter-spacing:-.04em">${esc(next.name)}</b></span><span class="btn btn-grad">View ${BI}</span></span></a>`}),
  ].join('\n');
  page({path:p, preload:`/media/${w.img}.webp`, image:`/media/${w.img}.webp`, schema:[{'@type':'CreativeWork','name':`${w.name} website`,'about':w.sector,'creator':{'@id':SITE+'/#org'},'image':SITE+`/media/${w.img}.webp`,'url':SITE+p}], title:T(`${w.name} — case study`), desc:`${w.name}: a ${w.type.toLowerCase()} for ${w.sector.toLowerCase()}, featured in the HUXENTECH portfolio.`, main});
});

/* ================= ARTICLES ================= */
for (const [slug, a] of Object.entries(ARTICLES)){
  const p = `/insights/${slug}/`;
  const id = t => t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const body = a.body.map(([h, ps, list, note]) => `<h2 id="${id(h)}">${esc(h)}</h2>${ps.map(x=>`<p>${esc(x)}</p>`).join('')}${list?ul(list):''}${note?`<div class="xnote"><b>Worth knowing</b><p>${esc(note)}</p></div>`:''}`).join('');
  const others = Object.entries(ARTICLES).filter(([k])=>k!==slug);
  const main = [
    banner({crumbs:[['Home','/'],['Insights','/insights/'],[a.cat]], eyebrow:`${a.cat} · ${a.read} min read`, h1:a.title, lead:a.lead, center:true, field:'top', stats:false,
      ctas:[['Get a free website audit','/free-website-audit/'],['Explore the service',`/services/${a.svc}/`,'ghost']]}),
    sec({light:true, pre:answer('Key takeaways', a.lead, a.body.map(b=>b[0])), html:`<div class="xart"><nav class="xtoc" aria-label="On this page"><small>On this page</small>${a.body.map(b=>`<a href="#${id(b[0])}">${esc(b[0])}</a>`).join('')}</nav><article class="xart-body">${body}
      <div class="xnote" style="background:linear-gradient(150deg,#241f5c,#121032);color:#fff;border:0"><b>Put the idea into practice</b><p style="color:#dcd6f2!important">Start with your customer’s needs and review the relevant information on your website before deciding what to change.</p><a class="btn btn-light" style="margin-top:18px" href="/free-website-audit/">Discuss your goals ${BI}</a></div></article></div>`}),
    sec({field:'halo', html:carousel({eyebrow:'Keep reading', h2:'More insights.', p:'Practical guidance for growing across borders.'}, others.map(([k,o])=>ccard(o.title, o.lead, `/insights/${k}/`, 'doc', `${o.cat} · ${o.read} min`)))}),
  ].join('\n');
  page({path:p, title:T(a.title), desc:a.lead, main, read:true, schema:[{'@type':'Article','headline':a.title,'description':a.lead,'author':{'@id':SITE+'/#org'},'publisher':{'@id':SITE+'/#org'},'mainEntityOfPage':SITE+p,'inLanguage':'en','articleSection':a.cat,'timeRequired':`PT${a.read}M`}]});
}

/* ================= HUBS ================= */
const allSvc = Object.keys(SV);
// services hub
page({path:'/services/', title:T('Digital services for sustainable growth'), desc:L('/services/').desc, main:[
  banner({crumbs:[['Home','/'],['Services']], eyebrow:'Services', h1:'Digital services for sustainable growth', lead:L('/services/').desc||'Websites, search, advertising, social and AI — planned together around your markets.', center:true, field:'top', chips:Object.values(CATS).map(c=>c.title)}),
  marquee(allSvc.map(svcName)),
  sec({light:true, head:{eyebrow:'Find the right support', h2:'Five capabilities. One connected plan.', p:'Browse by capability — every service can stand alone or work as part of a wider growth plan.'},
    html:tabs(Object.entries(CATS).map(([k,c])=>({label:c.title, h:c.title, p:`${allSvc.filter(x=>SV[x].cat===k).length} services in this area.`, items:allSvc.filter(x=>SV[x].cat===k).map(svcName), href:`/services/${allSvc.find(x=>SV[x].cat===k)}/`, link:'Start here', mock:c.title, mockSub:'Capability'})))}),
  sec({field:'flowerL', head:{eyebrow:'All services', h2:'Every service, at a glance.'}, html:`<div class="xg c3" data-stagger>${allSvc.map(svcCard).join('')}</div>`}),
  sec({light:true, head:{eyebrow:'How we engage', h2:'From first call to measurable progress.', p:'The same disciplined process applies whether you start with one service or several.'}, html:stack([['Understand','We learn about your business, customers, markets and current digital presence.'],['Recommend','You receive a practical recommendation with priorities, scope and responsibilities.'],['Deliver','Work is delivered in agreed stages with regular check-ins and visible progress.'],['Review','Agreed reporting shows what is working and what to improve next.']].map(x=>[x[0],x[1],null,'Agreed together at each stage.']))}),
  sec({light:true, html:gscSection(true, {eyebrow:'Proof, in context', h2:'Search performance from client websites.', p:'Anonymised Google Search Console examples with the reporting period shown.'})}),
  sec({light:true, html:faq([['Where should we start?','Most clients start with a website review or SEO audit, because the website supports every other channel. We’ll recommend a starting point after a short conversation.'],...SHARED_FAQ])}),
].join('\n')});

// industries hub
page({path:'/industries/', title:T('Industries'), desc:L('/industries/').desc, main:[
  banner({crumbs:[['Home','/'],['Industries']], eyebrow:'Industries', h1:L('/industries/').h1||'Industry expertise for international growth', lead:L('/industries/').desc, field:'flowerR', chips:Object.values(IND).slice(0,6).map(d=>d.name),
    visual:V.sectors(Object.entries(IND).slice(0,6).map(([k,d])=>[d.name,d.icon,`/industries/${k}/`]), Object.keys(IND).length)}),
  marquee(Object.values(IND).map(d=>d.name)),
  sec({light:true, id:'sectors', head:{eyebrow:'Sectors', h2:'Find your industry.', p:'Every sector has its own buyers, questions and decision path. Choose yours to see how we approach it.'}, html:`<div class="xg c3" data-stagger>${Object.keys(IND).map(indCard).join('')}</div>`}),
  hscroll({eyebrow:'Our method', h2:'The same discipline, tailored to your sector.', p:'Whatever the industry, we follow the buyer — then build the experience around them.'}, [['Learn the buyer','Who decides, what they compare and what they need to see.'],['Map the questions','Every stage of the journey has questions your site should answer.'],['Build the proof','Credentials, case studies and specifics that build trust.'],['Open the path','Clear calls to action and enquiry forms for each audience.'],['Measure & refine','Track enquiries and improve what matters most.']]),
  sec({light:true, head:{eyebrow:'Audiences', h2:'Who we help.', p:'We work with overseas Chinese businesses and Chinese companies expanding internationally.'}, html:cards([['Overseas Chinese businesses','Build local visibility, a professional website and reliable customer acquisition where you operate.','home','/solutions/overseas-chinese-business/','See the solution'],['Chinese brands going global','Reach international buyers with a digital presence designed for each market.','globe','/solutions/chinese-business-global-expansion/','See the solution']], 2, false)}),
  sec({field:'orb', html:statement('Industry knowledge turns visitors into conversations.', ['Buyers trust suppliers who speak their language — literally and professionally. We combine sector understanding with search, content and design.'])}),
  sec({light:true, html:faq([['Do you only work with these industries?','No. These are sectors we often support; the same approach adapts to most B2B and consumer businesses.'],...SHARED_FAQ])}),
].join('\n')});

// markets hub
page({path:'/markets/', title:T('Markets'), desc:L('/markets/').desc, main:[
  banner({crumbs:[['Home','/'],['Markets']], eyebrow:'Markets we focus on', h1:'Local expertise. Global ambition.', lead:L('/markets/').desc, center:true, field:'tunnel', chips:Object.values(MK).map(m=>m.name)}),
  sec({head:{eyebrow:'Target markets', h2:'Choose a market.', p:'Target markets, not office locations. We work remotely and tailor the approach to each audience.'}, html:`<div class="xflags" data-stagger>${Object.keys(MK).map(k=>flagTile(k)).join('')}</div>`}),
  sec({light:true, head:{eyebrow:'At a glance', h2:'Plan for language, timing and currency.', p:'General context for each market — a useful starting point for planning.'}, html:`<div style="overflow-x:auto;border-radius:24px;border:1px solid #0d121814;background:#fff" data-fade><table style="width:100%;border-collapse:collapse;min-width:720px;font-size:14.5px"><thead><tr style="text-align:left;background:#f1eff8">${['Market','Language','Currency','Time zone'].map(h=>`<th style="padding:16px 20px;font-weight:600">${h}</th>`).join('')}</tr></thead><tbody>${Object.entries(MK).map(([k,m])=>`<tr style="border-top:1px solid #0d121812"><td style="padding:16px 20px"><a href="/markets/${k}/" style="display:flex;gap:10px;align-items:center;font-weight:500"><img src="/media/flags/${m.flag}.svg" alt="" width="28" height="19" style="border-radius:3px">${esc(m.name)}</a></td><td style="padding:16px 20px;color:#49505a">${esc(m.lang)}</td><td style="padding:16px 20px;color:#49505a">${esc(m.cur)}</td><td style="padding:16px 20px;color:#49505a">${esc(m.tz)}</td></tr>`).join('')}</tbody></table></div>`}),
  sec({field:'flowerL', head:{eyebrow:'Localisation', h2:'What changes from market to market.'}, html:cards(LOCAL, 3)}),
  sec({light:true, head:{eyebrow:'How we work remotely', h2:'Distance is a planning problem, not a barrier.'}, html:stack([['Agree the rhythm','Meeting times, channels and response expectations are set around both time zones.'],['Share one plan','A shared roadmap keeps priorities, owners and deadlines visible.'],['Report clearly','Progress and results are reviewed in plain language on an agreed cadence.']].map(x=>[x[0],x[1],null,'Agreed at kick-off.']))}),
  sec({light:true, html:faq([['Do you have offices in these markets?','No. Our team is based in China and works remotely; these pages describe target markets.'],['Can you support a market not listed?','Often, yes. Get in touch and we’ll discuss the language, channels and context involved.'],...SHARED_FAQ.slice(0,2)])}),
].join('\n')});

// work hub
const cats = [['all','All'],['construction','Construction'],['manufacturing','Manufacturing'],['ecommerce','E-commerce'],['automotive','Automotive'],['platform','Platforms']];
page({path:'/work/', title:T('Selected work'), desc:L('/work/').desc, main:[
  banner({crumbs:[['Home','/'],['Work']], eyebrow:'Featured work', h1:'Selected work, built for a wider world.', lead:L('/work/').desc, center:true, field:'top', chips:['Construction','Manufacturing','E-commerce','Automotive','Platforms']}),
  sec({head:{eyebrow:'Projects', h2:'Real businesses. Global websites.', p:'Filter by sector. View our case studies and website showcases.'}, html:`<div data-filter><div class="xfilter">${cats.map((c,i)=>`<button type="button" data-f="${c[0]}"${i?'':' class="on"'}>${c[1]}</button>`).join('')}</div><div class="xwork">${WORK.map(workCard).join('')}${LEGACY_WORK.map(legacyWorkCard).join('')}</div><div data-more-wrap style="text-align:center;margin-top:28px"><button class="btn btn-ghost" type="button" data-show-more>Show all websites</button></div><noscript><style>.xwork a.hide{display:block}[data-more-wrap]{display:none}</style></noscript></div>`}),
  sec({light:true, html:gscSection(true, {eyebrow:'Search results', h2:'Search Console results from client websites.', p:'Real, anonymised Google Search Console screenshots with the reporting period shown.'}, GSC.slice(0,8))}),
  sec({field:'orb', html:metaSection(false, {eyebrow:'Social media results', h2:'Facebook insights from client pages.', p:'Real Meta Business Suite screenshots — last 30 days versus the 30 days before.'})}),
  sec({light:true, head:{eyebrow:'What we focus on', h2:'What every project gets right.', center:true}, html:bento([{t:'Clear positioning',p:'Visitors understand what you do and who it is for within seconds.',icon:'compass',cls:'w3 feature'},{t:'Fast, accessible builds',p:'Performance and accessibility treated as requirements.',icon:'clock',cls:'w3'},{t:'Search-ready',p:'Technical SEO foundations are part of every build.',icon:'search'},{t:'Multilingual',p:'Content and URLs planned for each market.',icon:'globe'},{t:'Easy to manage',p:'A CMS and handover that keep you in control.',icon:'layers'}])}),
  sec({field:'orb', head:{eyebrow:'At a glance', h2:'Where we focus.', center:true}, html:stats([[8,'','Target markets'],[12,'','Industries supported'],[6,'','Published case studies'],[2,'','Working languages']])}),
  sec({light:true, html:statement('Results are published only when verified and approved.', ['Project pages describe the work and its priorities. Performance figures appear only with client approval and verifiable sources.'], `<a class="xlink" href="/results/">See anonymised search results ${NE}</a>`)}),
].join('\n')});

// insights hub
const arts = Object.entries(ARTICLES);
page({path:'/insights/', title:T('Insights'), desc:L('/insights/').desc, main:[
  banner({crumbs:[['Home','/'],['Insights']], eyebrow:'Insights', h1:'Ideas for growing across borders.', lead:L('/insights/').desc, center:true, field:'orb', stats:false, chips:['Search','GEO','Industries','Websites']}),
  sec({light:true, html:`<a class="xsplit" href="/insights/${arts[0][0]}/" style="align-items:stretch"><div class="xt-art" style="aspect-ratio:auto;min-height:340px"><div class="xmock"><small>Featured guide</small><b>${esc(arts[0][1].title)}</b><div class="xbars" style="margin-top:14px"><i style="--w:86%"></i><i style="--w:64%"></i><i style="--w:72%"></i></div></div></div>
    <div style="align-self:center"><span class="xtag">${esc(arts[0][1].cat)} · ${arts[0][1].read} min read</span><h2 data-split>${esc(arts[0][1].title)}</h2><p style="color:var(--dark-mute);margin-top:16px;line-height:1.75" data-fade>${esc(arts[0][1].lead)}</p><span class="xlink">Read the guide ${NE}</span></div></a>`}),
  sec({field:'flowerL', head:{eyebrow:'All guides', h2:'Explore the guides.', p:'Practical guidance for planning your next digital improvement.'}, html:`<div class="xg c3" data-stagger>${arts.map(([k,o])=>ccard(o.title,o.lead,`/insights/${k}/`,'doc',`${o.cat} · ${o.read} min`)).join('')}</div>`}),
  sec({field:'halo', html:gscSection(false, {eyebrow:'SEO results', h2:'Search Console highlights.', p:'Real performance screenshots from client websites — anonymised and shown with their reporting period.'}, GSC.slice(0,8))}),
  sec({light:true, id:'social-results', html:metaSection(true, {eyebrow:'Social media results', h2:'Facebook insights from client pages.', p:'Views, reach, follows and interactions from Meta Business Suite — last 30 days versus the 30 days before.'})}),
  sec({field:'halo', id:'social', head:{eyebrow:'Social insights', h2:'Bite-sized insights.', p:'Short, practical ideas in social-ready formats — each linked to the full guide.'}, html:`<div class="xsoc-grid" data-stagger>${SOCIAL.map(V.socialCard).join('')}</div>`}),
  sec({light:true, head:{eyebrow:'Topics', h2:'Browse by topic.'}, html:rel([['Google SEO','Search visibility','/services/seo/'],['GEO','AI-assisted discovery','/services/geo/'],['Websites','Build & UX','/services/web-design/'],['Manufacturing','Industry','/industries/manufacturing/'],['Law firms','Industry','/industries/law-firms/'],['Markets','Global reach','/markets/']])}),
].join('\n')});

// about — a distinct, editorial layout
const la = L('/about/');
const teamCarousel = (light, head) => carousel(head || {eyebrow:'The team', h2:'The people behind the work.', p:'Specialists across strategy, design, development, search, media and AI — working as one team from China for clients worldwide.'}, TEAM.map(V.team), light);
const quoteCarousel = (light, head) => carousel(head || {eyebrow:'Client voices', h2:'What working together feels like.', p:'Sample testimonials shown for layout — they will be replaced with client-approved quotes before launch.'}, TESTIMONIALS.map(V.quote), light);
const marketsList = Object.values(MK);
page({path:'/about/', title:T('About us'), desc:la.desc, body:'is-about-page', main:[
  banner({cls:'is-about', crumbs:[['Home','/'],['About']], eyebrow:'About HUXENTECH', h1:'We help businesses be found across borders.', lead:'Websites, search, marketing and AI-powered tools for overseas Chinese businesses and companies expanding internationally — delivered by one connected team.', field:'rise', stats:false,
    ctas:[['Meet the team','#team'],['Our story','#story','ghost']],
    visual:`<div class="xabout-card"><span class="xtag">At a glance</span><div class="big"><span data-count="8">8</span></div><p>Target markets served through remote collaboration.</p><hr><div class="big" style="font-size:clamp(2.6rem,4vw,3.6rem)"><span data-count="12">12</span></div><p>Industries with dedicated solutions.</p><hr><div class="xchips" style="margin-top:0">${marketsList.map(m=>`<span class="xchip">${esc(m.short)}</span>`).join('')}</div></div>`}),
  marquee(['Strategy','UX & UI','Web development','Google SEO','GEO','Paid media','Social content','AI automation','Multilingual']),
  sec({light:true, id:'story', html:`<span class="eyebrow" data-fade>Our story</span><p class="xmanifesto">We believe every business with something valuable to offer deserves to be found — in every market, every language and every way people now search.</p>
    <div class="xg c2" style="margin-top:56px" data-stagger><p style="color:var(--dark-mute);font-size:17px;line-height:1.8">HUXENTECH works with overseas Chinese businesses and Chinese companies expanding into international markets. We bring website development, search, GEO, advertising and social media together into one connected growth plan.</p><p style="color:var(--dark-mute);font-size:17px;line-height:1.8">Our team in China delivers remotely for clients across markets. We plan communication around time zones, explain our recommendations clearly and report progress in plain language — without promising rankings or results we cannot control.</p></div>`}),
  sec({field:'dim', html:`<div class="xsplit"><div><span class="eyebrow" data-fade>Where we work</span><h2 data-split>One team in China. Clients around the world.</h2><p class="xmute" style="margin-top:18px;line-height:1.75" data-fade>We focus on a set of international target markets and work remotely with every client, agreeing meeting rhythms, channels and reporting at kick-off.</p>${ul(['Shared roadmap with clear owners','Meetings planned around both time zones','Reporting in plain language, on an agreed cadence'])}<a class="xlink" href="/markets/">Explore our markets ${NE}</a></div>${V.orbit(marketsList)}</div>`}),
  sec({light:true, head:{eyebrow:'What we value', h2:'Four principles in every project.', p:'They shape how we plan, build and communicate — whatever the size of the engagement.'}, html:`<div class="xvals" data-stagger>${[['Clarity over hype','We explain what we will do, why, and how progress will be reviewed.'],['Quality you can maintain','Work your team can understand, update and own.'],['One connected team','Strategy, design, development and marketing share one plan.'],['Long-term partnership','Continuous improvement instead of hand-over-and-leave.']].map((v,i)=>`<div><div class="xnum">${pad2(i+1)}</div><h3>${esc(v[0])}</h3><p>${esc(v[1])}</p></div>`).join('')}</div>`}),
  sec({id:'team', field:'orb', html:teamCarousel(false)}),
  hscroll({eyebrow:'How we work', h2:'A simple, repeatable process.', p:'From first conversation to ongoing improvement.'}, [['Conversation','We learn about your business, customers and markets.'],['Recommendation','You receive priorities, scope and responsibilities.'],['Delivery','Work is delivered in agreed stages.'],['Launch','Quality checks, tracking and a clean handover.'],['Improve','Reporting guides the next priorities.']]),
  sec({light:true, head:{eyebrow:'Services', h2:'Digital services that work together.'}, html:bento([{t:'Website development',p:'Fast, accessible, multilingual websites.',icon:'browser',cls:'w4 feature',href:'/services/web-design/'},{t:'Google SEO',p:'Sustainable search visibility.',icon:'search',href:'/services/seo/'},{t:'GEO optimization',p:'Clarity for AI-assisted search.',icon:'spark',href:'/services/geo/'},{t:'Advertising',p:'Google and Meta campaigns.',icon:'target',href:'/services/advertising/'},{t:'Social media',p:'Content and community.',icon:'chat',href:'/services/social-media/'}])}),
  sec({light:true, html:gscSection(true, {eyebrow:'Proof, in context', h2:'Search performance from client websites.', p:'Anonymised Google Search Console examples with the reporting period shown.'})}),
  sec({field:'orb', html:metaSection(false, {eyebrow:'Social media results', h2:'Facebook insights from client pages.', p:'Views, reach and interactions from Meta Business Suite — last 30 days versus the 30 days before.'})}),
  sec({light:true, html:faq([['Where is your team based?','Our team is based in China and delivers remotely for clients across international markets.'],['What is Willdou AI?','Willdou AI is our AI workspace for SEO research, website auditing, social content and AI assistance.'],...SHARED_FAQ.slice(0,2)])}),
].join('\n')});

// contact — clean, product-style layout: form first, everything else supports it
const pick = (name, items) => `<fieldset class="xpick"><legend>${name==='services'?'Services needed (required, choose one or more)':'Which markets?'}</legend>${items.map(i=>`<label><input type="checkbox" name="${name}" value="${esc(i)}"><span>${esc(i)}</span></label>`).join('')}</fieldset>`;
const contactForm = `<div class="xcform"><div class="xcform-h"><b>Send us a message</b><span>Your email app opens with a draft — nothing is sent until you press send.</span></div>
  <form class="xform" data-mailto data-subject="Website enquiry" data-form="contact" data-services-required><label>Full name (required)<input name="name" required autocomplete="name" placeholder="Jane Chen"></label><label>Company (optional)<input name="company" autocomplete="organization" placeholder="Company name"></label><label>Work email (required)<input name="email" type="email" required autocomplete="email" placeholder="jane@company.com"></label><label>Phone (optional)<input name="phone" type="tel" autocomplete="tel"></label><label>Target market (optional)<select name="market"><option value="">Select a market</option>${Object.values(MK).map(m=>`<option>${esc(m.name)}</option>`).join('')}<option>Several markets</option><option>Other</option></select></label>
  ${pick('services',['Website','SEO','GEO','Advertising','Social media','E-commerce','AI'])}
  <label class="wide">Project details (optional)<textarea name="message" rows="4" placeholder="Tell us about your goals, target markets and timeline."></textarea></label><input type="hidden" name="subject" value="Website enquiry"><label aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden">Leave this field empty<input name="hp" tabindex="-1" autocomplete="off"></label>
  <button class="btn btn-grad" type="submit">Submit enquiry ${BI}</button><p class="xform-note xform-status" role="status" aria-live="polite"></p><p class="xform-note">By submitting, you agree to be contacted about your enquiry. See our <a href="/privacy-policy/" style="text-decoration:underline">privacy policy</a>.</p></form></div>`;
page({path:'/contact/', title:T('Contact us'), desc:'Contact HUXENTECH — share your goals and markets and we’ll discuss the right next step.', main:[
  banner({cls:'is-contact', crumbs:[['Home','/'],['Contact']], eyebrow:'Contact', h1:'Talk to our team.', lead:'Tell us about your business, your audience and the markets you want to reach. We’ll come back with practical next steps — no hard sell.', field:'rise', stats:false, ctas:[],
    after:`<ul class="xcl">${[['mailto:info@huxentech.com','mail','Email','info@huxentech.com'],['tel:+8615867849392','phone','Phone','+86 158 6784 9392'],['/media/wechat-qr.webp','chat','WeChat','Scan our WeChat QR code']].map(c=>`<li${c[2]==='WeChat'?' id="wechat"':''}><a href="${c[0]}"${c[2]==='WeChat'?' data-lightbox':''}${c[0].startsWith('http')?' target="_blank" rel="noopener"':''}>${icb(c[1])}<span><small>${c[2]}</small><b>${esc(c[3])}</b></span></a></li>`).join('')}</ul>
      <p class="xcl-time"><span class="xclock"><i></i>China time <span data-clock="Asia/Shanghai">--:--</span></span><span>Remote delivery worldwide</span></p>`,
    visual:contactForm}),
  sec({light:true, head:{eyebrow:'What happens next', h2:'Three simple steps.', center:true}, html:`<ol class="xsteps" data-stagger>${[['We read your message','A member of our team reviews your goals, markets and current website.','mail'],['We talk it through','A short call to clarify priorities, scope and responsibilities.','phone'],['You get a clear plan','A practical recommendation with next steps — you decide what happens next.','doc']].map((x,i)=>`<li><span class="xsteps-n">${pad2(i+1)}</span>${icb(x[2])}<h3>${esc(x[0])}</h3><p>${esc(x[1])}</p></li>`).join('')}</ol><div class="xh" style="margin-top:clamp(80px,9vw,120px)"><div><span class="eyebrow" data-fade>Other ways to start</span><h2 data-split>Prefer a different route?</h2></div><p data-fade>Not ready to write yet? Explore what we do, see our work or request a free review of your website.</p></div><div class="xways" data-stagger>${[['/free-website-audit/','search','Free website audit','Request an initial review of your website.'],['/services/','layers','Explore services','See every service and how they connect.'],['/work/','browser','See our work','Websites built for international buyers.'],['/insights/','doc','Read our guides','Practical advice for growing across borders.']].map(w=>`<a href="${w[0]}">${icb(w[1])}<b>${esc(w[2])}</b><span>${esc(w[3])}</span><i>${NE}</i></a>`).join('')}</div>`}),
  sec({id:'team', field:'orb', html:teamCarousel(false, {eyebrow:'Who you’ll work with', h2:'A specialist for every channel.', p:'Your project is led by one point of contact, supported by specialists across design, development, search, media and AI.'})}),
  sec({light:true, html:faq([['When will you reply?','We reply during China business hours (UTC+8). If you are in a different time zone, let us know the best time to reach you.'],['Can we talk in Chinese?','Yes. We work in Chinese and English; let us know your preference.'],...SHARED_FAQ])}),
].join('\n')});

// free website audit — conversion landing page: form first, proof, process, objections, final CTA
const auditForm = `<div class="xcform xaudit-form" id="audit-form"><div class="xcform-h"><span class="xaudit-badge">${ic('spark')}Free · No obligation</span><b>Get your free website audit</b><span>Tell us where to look — a specialist reviews your site personally.</span></div>
  <form class="xform" data-mailto data-subject="Free website audit request" data-form="audit"><label class="wide">Website URL<input name="website" type="url" required placeholder="https://yourwebsite.com" autocomplete="url"></label>
  <label>Full name<input name="name" required autocomplete="name" placeholder="Jane Chen"></label><label>Work email<input name="email" type="email" required autocomplete="email" placeholder="jane@company.com"></label>
  <label>Target market<select name="market"><option value="">Select a market</option>${Object.values(MK).map(m=>`<option>${esc(m.name)}</option>`).join('')}<option>Several markets</option><option>Other</option></select></label>
  <label>Main goal<select name="goal"><option>More qualified enquiries</option><option>Better Google visibility</option><option>Visibility in AI search (GEO)</option><option>A website redesign</option><option>Entering a new market</option></select></label>
  <label class="wide">Anything we should know? (optional)<textarea name="message" rows="3" placeholder="Competitors, problem pages, recent changes…"></textarea></label><input type="hidden" name="subject" value="Free website audit request">
  <label aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden">Leave this field empty<input name="hp" tabindex="-1" autocomplete="off"></label><button class="btn btn-grad" type="submit">Get my free audit ${BI}</button>
  <p class="xform-note xform-status" role="status" aria-live="polite"></p><p class="xform-note xaudit-trust">${ic('shield')}Your email app opens with a draft — nothing is sent until you press send. No spam, no automated scans.</p></form></div>`;
const auditAreas = [
  ['Search visibility','search','Indexing, crawl issues, site structure and the pages that should rank for your buyers.'],
  ['AI search readiness (GEO)','spark','How clearly your business, services and expertise can be understood and cited by AI assistants.'],
  ['Website experience','browser','Speed, mobile usability and accessibility on the pages that matter most.'],
  ['Content & messaging','doc','Whether your pages answer the questions international buyers actually ask.'],
  ['Conversion paths','target','Calls to action, forms and contact options — is the next step obvious?'],
  ['Market fit','globe','Language, local signals and trust details for each market you want to reach.'],
];
page({path:'/free-website-audit/', title:T('Free website audit — a human review of your site'), desc:'Request a free, no-obligation website audit. A HUXENTECH specialist reviews your search visibility, AI readiness, user experience and conversion paths, then walks you through practical next steps.', main:[
  banner({cls:'is-contact is-audit', crumbs:[['Home','/'],['Free website audit']], eyebrow:'Free initial website audit', h1:'Find out what’s holding your website back.', lead:'A specialist reviews your site against what international buyers, Google and AI assistants look for — then walks you through the fixes that matter most. Free, personal and without obligation.', field:'rise', stats:false, ctas:[],
    after:`<ul class="xaudit-get">${['Prioritised issues across search, UX and conversion','GEO check: how AI assistants see your business','Market-specific recommendations for your targets','A short call to walk through the findings'].map(t=>`<li>${ic('check')}<span>${esc(t)}</span></li>`).join('')}</ul>
      <div class="xaudit-proof"><div><b><span data-count="8">8</span></b><span>target markets</span></div><div><b><span data-count="12">12</span></b><span>industries supported</span></div><div><b><span data-count="2">2</span></b><span>working languages</span></div></div>`,
    visual:auditForm}),
  sec({light:true, head:{eyebrow:'What we review', h2:'Six areas. One clear picture.', p:'Every audit is reviewed by a person, not generated by a tool — so you get context, priorities and plain-language advice.'}, html:`<div class="xareas" data-stagger>${auditAreas.map((a,i)=>`<article><span class="xareas-n">${pad2(i+1)}</span>${icb(a[1])}<h3>${esc(a[0])}</h3><p>${esc(a[2])}</p></article>`).join('')}</div>`}),
  sec({field:'orb', html:gscSection(false, {eyebrow:'Proof, in context', h2:'What fixing the right things can look like.', p:'Real, anonymised Google Search Console screenshots from client websites, with the reporting period shown.'}, GSC.slice(0,8))}),
  sec({light:true, head:{eyebrow:'How it works', h2:'From request to recommendations in three steps.', center:true}, html:`<ol class="xsteps" data-stagger>${[['Send your website','Share your URL, target market and main goal — it takes about a minute.','mail'],['We review it personally','A specialist checks the six areas most relevant to your goals.','search'],['Walk through the findings','A short call to explain priorities and practical next steps. No hard sell.','phone']].map((x,i)=>`<li><span class="xsteps-n">${pad2(i+1)}</span>${icb(x[2])}<h3>${esc(x[0])}</h3><p>${esc(x[1])}</p></li>`).join('')}</ol>`}),
  sec({light:true, head:{eyebrow:'Why a human review', h2:'More useful than an automated score.'}, html:compare(['Automated audit tools','A generic score',['Hundreds of warnings without priorities','No understanding of your market or buyers','Ignores messaging, trust and conversion','No one to ask what to do next']], ['HUXENTECH audit','A clear plan',['A short list of what matters most, in order','Reviewed against your target markets and goals','Covers search, GEO, UX, content and conversion','A conversation with a specialist about next steps']])}),
  sec({field:'halo', html:metaSection(false, {eyebrow:'Social proof', h2:'Growth we help clients achieve.', p:'Real Meta Business Suite screenshots from client pages — last 30 days versus the 30 days before.'})}),
  sec({light:true, head:{eyebrow:'Who it’s for', h2:'Built for businesses growing across borders.'}, html:cards([['Exporters & manufacturers','Turn your website into a reliable source of qualified international enquiries.','factory'],['Overseas Chinese businesses','Get found by local customers searching in English, Chinese or both.','home'],['Service firms & brands','Make your expertise easier to find, understand and trust in every market.','briefcase']], 3, false)}),
  sec({light:true, html:faq([['Is the audit really free?','Yes. The initial review and the follow-up conversation are free and come with no obligation to work with us.'],['Is this an automated report?','No. A specialist reviews your website personally, so the findings reflect your market, buyers and goals.'],['What do I need to provide?','Just your website address, target market and main goal. Extra context — competitors or pages you are worried about — helps us focus.'],['What happens after the audit?','We walk you through the findings in a short call. If you want help implementing them, we can discuss scope — the choice is yours.'],...SHARED_FAQ.slice(1,2)], true, 'Before you request.')}),
  sec({tight:true, field:'flowerR', html:`<div class="xaudit-cta"><div><span class="eyebrow">Free · Personal · No obligation</span><h2 data-split>Ready to see what’s holding your website back?</h2><p class="xmute">Send your website today and get clear, prioritised next steps from a specialist.</p></div><a class="btn btn-grad" href="#audit-form">Get my free audit ${BI}</a></div>`}),
].join('\n')});

// results
page({path:'/results/', title:T('Search results'), desc:L('/results/').desc, main:[
  banner({crumbs:[['Home','/'],['Results']], eyebrow:'Growth results', h1:'Search performance, in context.', lead:L('/results/').desc||'Anonymised search performance examples, shared with context.', center:true, field:'top', stats:false}),
  sec({light:true, head:{eyebrow:'Search Console evidence', h2:'Every example, with its context.', p:'Anonymised client examples from supplied Google Search Console screenshots. Select a screenshot to view it full size.'}, html:`<div class="xgsc-grid" data-stagger>${GSC.map(V.gsc).join('')}</div>`}),
  sec({light:true, head:{eyebrow:'Social media evidence', h2:'Facebook insights, side by side.', p:'Anonymised client pages. Figures from Meta Business Suite, last 30 days versus the previous 30 days.'}, html:`<div class="xfb-grid" data-stagger>${(FB_SHOTS.length?FB_SHOTS.map(x=>V.shotCard(x, META_PERIOD)):META.map(c=>V.metaCard(c, META_PERIOD, metaShot(c)))).join('')}</div>`}),
  sec({field:'orb', html:statement('Context matters as much as the chart.', ['Every example is anonymised and shown with its context. Results vary by market, competition, website and resources, and past performance does not guarantee future outcomes.'])}),
].join('\n')});

// testimonials
page({path:'/testimonials/', title:T('Testimonials'), desc:L('/testimonials/').desc, main:[
  banner({crumbs:[['Home','/'],['Testimonials']], eyebrow:'Client voices', h1:'Real experiences, shared with permission.', lead:L('/testimonials/').desc, center:true, field:'halo', stats:false}),
  sec({light:true, head:{eyebrow:'Coming soon', h2:'Client stories are being prepared.', p:'Authorised testimonials will appear here once the relevant clients have approved their words and attribution.', center:true}, html:cards([['Authentic','Every testimonial comes from a real client relationship.','check'],['Approved','Words and attribution are approved by the client before publishing.','shield'],['In context','We describe the project so the feedback is meaningful.','doc']], 3, false)}),
  sec({field:'flowerL', head:{eyebrow:'In the meantime', h2:'See the work for yourself.', center:true}, html:`<div class="xwork">${WORK.slice(0,4).map(workCard).join('')}</div>`}),
].join('\n')});

// solutions
const SOL = {
  'overseas-chinese-business':{eyebrow:'Solution · Overseas Chinese businesses', chips:['Local SEO','Google Maps','Bilingual websites','Reviews'],
    chal:['Customers nearby cannot find you in English searches','Listings and hours are inconsistent','The website does not explain services clearly','Reviews are not requested consistently'],
    help:['Bilingual service pages that match how people search','An optimised Google Business Profile','A clear, mobile-first website','A simple, respectful review process'],
    svc:['local-seo','google-business-profile','web-design','facebook'], ind:['local-business','accounting','law-firms','healthcare']},
  'chinese-business-global-expansion':{eyebrow:'Solution · Global expansion', chips:['Export websites','B2B SEO','LinkedIn','Google Ads'],
    chal:['The website was built for the domestic market','Products are translated, not localised','International buyers cannot verify capability','Enquiries are slow to route and answer'],
    help:['A website structured for international buyers','Market-specific content and search priorities','Proof pages: certifications, capacity, process','RFQ paths and fast routing'],
    svc:['web-design','seo','linkedin','google-ads'], ind:['manufacturing','automotive','ecommerce','construction']},
};
for (const [slug, s] of Object.entries(SOL)){
  const p = `/solutions/${slug}/`, l = L(p);
  page({path:p, title:T(l.h1), desc:l.desc, main:[
    banner({crumbs:[['Home','/'],['Solutions'],[s.eyebrow.split('· ')[1]]], eyebrow:s.eyebrow, h1:l.h1, lead:l.desc, field:'flowerR', chips:s.chips,
      visual:V.journey('Your first 90 days', 'An example sequence, agreed with you', [['Discover','Audit, goals and priorities'],['Fix the foundations','Website and profile improvements'],['Build visibility','Content and search in planned sprints'],['Review','Reporting and next priorities']], 'compass')}),
    marquee(s.chips.concat(s.svc.map(svcName))),
    sec({light:true, head:{eyebrow:'The challenge', h2:'What holds growth back.'}, html:compare(['Common challenges','What gets in the way',s.chal], ['How we help','What we build instead',s.help])}),
    sec({field:'flowerL', head:{eyebrow:'Recommended services', h2:'The right mix to start.', p:l.head?.p}, html:tabs(s.svc.map(k=>({label:svcName(k), h:svcName(k), p:L(`/services/${k}/`).desc, items:SV[k].tabs[0][2], href:`/services/${k}/`, link:'Explore the service', mock:svcName(k), mockSub:'Service'})))}),
    sec({light:true, head:{eyebrow:'Our approach', h2:l.head?.h2||'Built around your customers.'}, html:cards(l.pillars.length?l.pillars:PROCESS.build.slice(0,3), 3)}),
    hscroll({eyebrow:'Roadmap', h2:'A practical first 90 days.', p:'An example sequence — the real plan is agreed with you.'}, [['Weeks 1–2','Discovery, audit and priorities.'],['Weeks 3–6','Website and profile improvements.'],['Weeks 7–10','Content and search work in planned sprints.'],['Weeks 11–12','Review, reporting and next priorities.']]),
    sec({light:true, html:carousel({eyebrow:'Industries', h2:'Sectors we often support.'}, s.ind.map(indCard), true)}),
    sec({field:'halo', head:{eyebrow:'Markets', h2:'Where we help you grow.', center:true}, html:`<div class="xflags" data-stagger>${Object.keys(MK).map(k=>flagTile(k)).join('')}</div>`}),
    sec({light:true, html:faq(SHARED_FAQ)}),
  ].join('\n')});
}

// legal
for (const [slug, name, topics] of [['privacy-policy','Privacy policy',['What information may be collected through this website','How information is used and stored','Cookies and analytics','Your choices and rights','How to contact us']],['terms-of-service','Terms of service',['Use of this website','Intellectual property','Service enquiries and agreements','Limitations','Contact']],['cookie-policy','Cookie policy',['What cookies are','Which cookies this website may use','Analytics and preferences','How to manage cookies','Contact']]]){
  page({path:`/${slug}/`, title:T(name), desc:`${name} for the HUXENTECH website.`, main:[
    banner({crumbs:[['Home','/'],[name]], eyebrow:'Legal', h1:name, lead:'Information about this website and how to contact us.', center:true, field:'halo', stats:false, ctas:[['Contact our team','/contact/']]}),
    sec({light:true, html:`<div class="xdoc"><div class="xdoc-flag">${ic('doc')}<div><b>Draft pending review</b>This page is not a final policy. The applicable terms and the relevant business and technical details are still being confirmed.</div></div>
      <h2>What this page will cover</h2><p>Once finalised, this ${name.toLowerCase()} is expected to address the following topics:</p>${ul(topics)}
      <h2>Need more information?</h2><p>For questions about this website, your information or service terms, email <a href="mailto:info@huxentech.com" style="text-decoration:underline">info@huxentech.com</a>. Until the policy is finalised, please contact us for information relevant to your circumstances.</p></div>`}),
  ].join('\n')});
}

/* ---------- finalize: purge + minify CSS, version assets, write pages ---------- */
{
  const crypto = await import('node:crypto');
  const hash = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
  // every class/id used by the generated pages, plus class names the scripts add at runtime
  const used = new Set(['lenis','lenis-smooth','lenis-stopped','lenis-scrolling','pin-spacer']);
  for (const {html} of OUT){
    for (const m of html.matchAll(/class="([^"]*)"/g)) m[1].split(/\s+/).forEach(c => c && used.add(c));
    for (const m of html.matchAll(/id="([^"]*)"/g)) used.add(m[1]);
  }
  for (const f of ['build/runtime.js','assets/navigation.js']) for (const m of rd(f).matchAll(/['"`]([\w\s-]+)['"`]/g)) m[1].split(/\s+/).forEach(c => c && used.add(c));
  const splitTop = sel => { const out=[]; let d=0, cur=''; for (const ch of sel){ if(ch==='('||ch==='[')d++; if(ch===')'||ch===']')d--; if(ch===','&&!d){out.push(cur);cur='';} else cur+=ch; } out.push(cur); return out; };
  const keepSel = s => { const clean = s.replace(/\[[^\]]*\]/g,''); for (const m of clean.matchAll(/[.#](-?[A-Za-z_][\w-]*)/g)) if (!used.has(m[1])) return false; return true; };
  function purge(css){
    let out = '', i = 0;
    while (i < css.length){
      const open = css.indexOf('{', i); if (open < 0) break;
      const prelude = css.slice(i, open).trim();
      let depth = 1, j = open + 1; while (j < css.length && depth){ if (css[j]==='{') depth++; else if (css[j]==='}') depth--; j++; }
      const body = css.slice(open + 1, j - 1);
      if (/^@(media|supports|container)/.test(prelude)){ const inner = purge(body); if (inner.trim()) out += `${prelude}{${inner}}`; }
      else if (prelude.startsWith('@')) out += `${prelude}{${body}}`;
      else { const sels = splitTop(prelude).map(s=>s.trim()).filter(Boolean).filter(keepSel); if (sels.length) out += `${sels.join(',')}{${body}}`; }
      i = j;
    }
    return out;
  }
  const minify = css => css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s+/g,' ').replace(/\s*([{};,])\s*/g,'$1').replace(/;}/g,'}').trim();
  const raw = CSS_SOURCES.map(c => c.replace(/\/\*[\s\S]*?\*\//g,'')).join('\n');
  const css = minify(purge(raw));
  wr('assets/v2/site.css', css);
  const js = rd('build/runtime.js').replace('/*@@FIELD@@*/', fieldJs).replace('/*@@LEADFORM@@*/', rd('build/lead-form.js'));
  wr('assets/v2/pages.js', js);
  const v = {CSSV:hash(css), JSV:hash(js), NAVV:hash(rd('assets/navigation.js'))};
  for (const {file, html} of OUT) wr(file, html.replace(/@@(CSSV|JSV|NAVV)@@/g, (_, k) => v[k]));
  // crawler + AI discovery files
  const today = new Date().toISOString().slice(0,10);
  const ZH_PATHS = (function walk(d){ return fs.readdirSync(path.join(ROOT,d),{withFileTypes:true}).flatMap(e => e.isDirectory() ? walk(d+'/'+e.name) : e.name==='index.html' ? ['/'+d+'/'] : []); })('zh').sort((a,b)=>a.split('/').length-b.split('/').length||a.localeCompare(b));
  wr('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...OUT.map(x=>x.path), ...ZH_PATHS].map(u=>`  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  wr('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  const grp = (pre, name) => `## ${name}\n\n` + OUT.filter(x=>x.path.startsWith(pre) && x.path!==pre).map(x=>`- [${x.title.replace(' | HUXENTECH','')}](${SITE}${x.path}): ${x.desc}`).join('\n') + '\n';
  wr('llms.txt', `# HUXENTECH\n\n> HUXENTECH helps overseas Chinese businesses and Chinese companies expanding internationally with website development, Google SEO, GEO (generative engine optimisation), digital advertising, social media marketing and AI automation. The team is based in China and works remotely with clients in the United States, Canada, the United Kingdom, Europe, Australia, Singapore and Malaysia.\n\nContact: info@huxentech.com · +86 158 6784 9392. Results and rankings are never guaranteed; scope and reporting are agreed with each client.\n\n## Key pages\n\n- [Services](${SITE}/services/): all services\n- [Industries](${SITE}/industries/): sectors we support\n- [Markets](${SITE}/markets/): target markets\n- [Work](${SITE}/work/): case studies\n- [About](${SITE}/about/): team and approach\n- [Contact](${SITE}/contact/): get in touch\n- [Free website audit](${SITE}/free-website-audit/): request an initial review\n\n` + grp('/services/','Services') + '\n' + grp('/industries/','Industries') + '\n' + grp('/markets/','Markets') + '\n' + grp('/work/','Case studies') + '\n' + grp('/insights/','Guides'));
  console.log(`CSS: ${(raw.length/1024).toFixed(0)}KB source -> ${(css.length/1024).toFixed(0)}KB purged+minified`);
}
console.log(`Built ${BUILT.length} pages`);
const legacyEn = Object.keys(LEG);
const missing = legacyEn.filter(p => !BUILT.includes(p));
if (missing.length) console.log('Not rebuilt (kept as-is):', missing.join(', '));
