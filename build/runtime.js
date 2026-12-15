/* HUXENTECH inner pages runtime — generated into /assets/v2/pages.js by build/build.mjs */
addEventListener('DOMContentLoaded',()=>{
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE = innerWidth < 760;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];

/* ===================== field engine (shared with the homepage) ===================== */
/*@@FIELD@@*/

/* ===================== banner dust ===================== */
const dc=$('#dust');let drawDust=()=>{};
if(dc){const dx=dc.getContext('2d');let parts=[];
  const dres=()=>{const r=dc.getBoundingClientRect();dc.width=r.width;dc.height=r.height;parts=Array.from({length:MOBILE?30:60},()=>({x:Math.random()*dc.width,y:Math.random()*dc.height,z:Math.random(),vx:(Math.random()-.5)*.12,vy:-.05-Math.random()*.22}))};
  dres();addEventListener('resize',dres);
  drawDust=()=>{dx.clearRect(0,0,dc.width,dc.height);const L=parts.length;
    for(const p of parts){p.x+=p.vx;p.y+=p.vy*(0.5+p.z);if(p.y<-5){p.y=dc.height+5;p.x=Math.random()*dc.width}if(p.x<-5)p.x=dc.width+5;if(p.x>dc.width+5)p.x=-5}
    dx.lineWidth=.7;const LB=[[],[],[]];for(let i=0;i<L;i++){const a=parts[i];if(a.z<.45)continue;for(let j=i+1;j<L;j++){const b=parts[j];if(b.z<.45)continue;const ddx=a.x-b.x,ddy=a.y-b.y,d=ddx*ddx+ddy*ddy;if(d<15000)LB[Math.min(2,(1-d/15000)*3|0)].push(a.x,a.y,b.x,b.y)}}
    LB.forEach((l,k)=>{if(!l.length)return;dx.strokeStyle=`rgba(171,150,255,${(k+.5)/3*.28})`;dx.beginPath();for(let n=0;n<l.length;n+=4){dx.moveTo(l[n],l[n+1]);dx.lineTo(l[n+2],l[n+3])}dx.stroke()});
    for(const p of parts){const a=.15+.6*p.z*(1-p.y/dc.height*.6);dx.fillStyle=`rgba(${190+p.z*60|0},${180+p.z*60|0},255,${a})`;dx.beginPath();dx.arc(p.x,p.y,.5+p.z*1.5,0,7);dx.fill()}}}

/* ===================== render loop ===================== */
const banner=$('.xb');const coverEls=$$('.light');const onScreen=new Set();
const io=new IntersectionObserver(es=>es.forEach(e=>{e.isIntersecting?onScreen.add(e.target):onScreen.delete(e.target)}),{rootMargin:'80px 0px'});
[banner,...coverEls].forEach(el=>el&&io.observe(el));
let paused=false,t0=performance.now();
document.addEventListener('visibilitychange',()=>{const p=paused;paused=document.hidden;if(p&&!paused)requestAnimationFrame(frame)});
const spots=$$('.xglow'),visibleSpots=new Set();
const spotObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{entry.isIntersecting?visibleSpots.add(entry.target):visibleSpots.delete(entry.target)}),{rootMargin:'160px 0px'});
spots.forEach(el=>spotObserver.observe(el));
function frame(now){
  if(paused)return;
  const t=RM?2:(now-t0)/1000;
  let covered=false;for(const c of coverEls){if(!onScreen.has(c))continue;const b=c.getBoundingClientRect();if(b.top<=0&&b.bottom>=innerHeight){covered=true;break}}
  if(field&&!covered)field.draw(t);
  if(banner&&onScreen.has(banner)&&!RM)drawDust();
  /* cards lit by the field glow */
  if(field&&visibleSpots.size){const[gx,gy,gr,gi]=field.glow();for(const el of visibleSpots){const b=el.getBoundingClientRect();if(b.bottom<0||b.top>innerHeight)continue;
    const d=Math.hypot(gx-(b.left+b.width/2),gy-(b.top+b.height/2))/(gr*1.6+1);el.style.setProperty('--li',(gi*Math.max(0,1-d*.6)).toFixed(3))}}
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ===================== header (same behaviour as the homepage) ===================== */
const nav=$('#nav'),mb=$('#menuBtn'),ptop=$('#ptop');
if(mb){mb.addEventListener('click',()=>{const o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o)});
  $$('.navbar a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');mb.setAttribute('aria-expanded',false)}))}
const onScroll=()=>{const y=scrollY;nav&&nav.classList.toggle('scrolled',y>30);document.body.classList.toggle('hidebar',y>120);
  const max=document.documentElement.scrollHeight-innerHeight;if(ptop)ptop.style.transform=`scaleX(${max>0?y/max:0})`;
  let light=false;for(const c of coverEls){const b=c.getBoundingClientRect();if(b.top<=60&&b.bottom>=60){light=true;break}}
  nav&&nav.classList.toggle('on-light',light)};
addEventListener('scroll',onScroll,{passive:true});onScroll();

/* ===================== components ===================== */
/* tabs */
$$('[data-tabs]').forEach(box=>{const btns=$$('[data-tab]',box),panels=$$('[data-panel]',box),ink=$('.xt-ink',box);
  const go=(i,focus)=>{btns.forEach(b=>{const on=b.dataset.tab===i;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;if(on&&ink){ink.style.width=b.offsetWidth+'px';ink.style.transform=`translateX(${b.offsetLeft}px)`}if(on&&focus)b.focus()});
    panels.forEach(p=>{const on=p.dataset.panel===i;p.hidden=!on;if(on&&window.gsap&&!RM)gsap.fromTo(p.children,{y:18,opacity:0},{y:0,opacity:1,duration:.6,ease:'power3.out',stagger:.05})})};
  btns.forEach((b,k)=>{b.addEventListener('click',()=>go(b.dataset.tab));b.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();go(btns[(k+d+btns.length)%btns.length].dataset.tab,true)})});
  const first=btns.find(b=>b.classList.contains('on'))||btns[0];if(first)go(first.dataset.tab);addEventListener('resize',()=>{const a=btns.find(b=>b.classList.contains('on'));if(a&&ink){ink.style.width=a.offsetWidth+'px';ink.style.transform=`translateX(${a.offsetLeft}px)`}})});

/* carousels: snap track + arrows + progress + mouse drag */
$$('[data-carousel]').forEach(box=>{const tr=$('.xcar-track',box),prev=$('.xcar-prev',box),next=$('.xcar-next',box),bar=$('.xcar-bar i',box);if(!tr)return;
  const step=()=>{const c=tr.children[0];return c?c.getBoundingClientRect().width+parseFloat(getComputedStyle(tr).columnGap||16):tr.clientWidth*.8};
  prev&&prev.addEventListener('click',()=>tr.scrollBy({left:-step(),behavior:'smooth'}));
  next&&next.addEventListener('click',()=>tr.scrollBy({left:step(),behavior:'smooth'}));
  const sync=()=>{const m=tr.scrollWidth-tr.clientWidth;const p=m>0?tr.scrollLeft/m:1;if(bar)bar.style.transform=`scaleX(${Math.max(.08,p)})`;if(prev)prev.disabled=tr.scrollLeft<4;if(next)next.disabled=tr.scrollLeft>m-4};
  tr.addEventListener('scroll',sync,{passive:true});addEventListener('resize',sync);sync();
  let down=false,sx=0,sl=0,moved=false;
  tr.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;down=true;moved=false;sx=e.clientX;sl=tr.scrollLeft;tr.classList.add('drag')});
  addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-sx;if(Math.abs(dx)>4)moved=true;tr.scrollLeft=sl-dx});
  addEventListener('pointerup',()=>{if(!down)return;down=false;tr.classList.remove('drag')});
  tr.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false}},true)});

/* spotlight cards */
$$('.xspot').forEach(c=>c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px')}));

/* work filter */
$$('[data-filter]').forEach(box=>{const btns=$$('[data-f]',box),cards=$$('[data-cat]',box),more=$('[data-show-more]',box),moreWrap=$('[data-more-wrap]',box);let filter='all',limit=12;
  const render=()=>{let matched=0;cards.forEach(c=>{const matches=filter==='all'||c.dataset.cat.split(' ').includes(filter);if(matches)matched++;c.classList.toggle('hide',!matches||!!more&&matched>limit)});if(moreWrap)moreWrap.hidden=matched<=limit;window.ScrollTrigger&&ScrollTrigger.refresh()};
  btns.forEach(b=>b.addEventListener('click',()=>{btns.forEach(x=>x.classList.toggle('on',x===b));filter=b.dataset.f;limit=12;render()}));
  if(more)more.addEventListener('click',()=>{limit=cards.length;render()})});

/* lead forms: real submission (/api/contact/) with success / error states */
/*@@LEADFORM@@*/
initLeadForms($$('form[data-mailto]'));

/* article table of contents */
const toc=$$('.xtoc a');if(toc.length){const heads=toc.map(a=>$(a.getAttribute('href'))).filter(Boolean);
  const spy=()=>{let cur=heads[0];for(const h of heads){if(h.getBoundingClientRect().top<innerHeight*.35)cur=h}toc.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+cur.id))};addEventListener('scroll',spy,{passive:true});spy();
  const rp=$('.xread i');if(rp){const art=$('.xart-body');addEventListener('scroll',()=>{const b=art.getBoundingClientRect();const p=Math.min(1,Math.max(0,-b.top/(b.height-innerHeight*.6)));rp.style.transform=`scaleX(${p})`},{passive:true})}}

/* live local clocks */
const clocks=$$('[data-clock]');if(clocks.length){const tick=()=>clocks.forEach(el=>{try{el.textContent=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:el.dataset.clock}).format(new Date())}catch(e){}});tick();setInterval(tick,15000)}

/* manifesto words */
const mans=$$('.xmanifesto');mans.forEach(m=>{m.innerHTML=m.textContent.trim().split(/\s+/).map(w=>`<span class="mw">${w}</span>`).join(' ')});

/* count-up numbers */
const counters=$$('[data-count]');
const runCount=el=>{const to=parseFloat(el.dataset.count),suf=el.dataset.suffix||'',pre=el.dataset.prefix||'',dec=+(el.dataset.dec||0),comma=el.dataset.comma;const final=el.textContent;
  if(RM||!window.gsap)return;
  const fmt=v=>{const n=dec?v.toFixed(dec):String(Math.round(v));return pre+(comma?Number(n).toLocaleString('en-US'):n)+suf};
  const o={v:0};el.textContent=fmt(0);gsap.to(o,{v:to,duration:2,ease:'power3.out',onUpdate:()=>{el.textContent=fmt(o.v)},onComplete:()=>{el.textContent=final}})};

/* screenshot lightbox (smooth fade + zoom) */
const lbLinks=$$('[data-lightbox]');if(lbLinks.length){const dlg=document.createElement('dialog');dlg.className='xlb';dlg.innerHTML='<button type="button" class="xlb-x" aria-label="Close">✕</button><img alt="">';document.body.appendChild(dlg);
  const im=dlg.querySelector('img');const close=()=>{dlg.classList.remove('on');setTimeout(()=>dlg.close(),320)};
  lbLinks.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();im.src=a.getAttribute('href');im.alt=(a.querySelector('img')||{}).alt||'';dlg.showModal();requestAnimationFrame(()=>dlg.classList.add('on'))}));
  dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.classList.contains('xlb-x'))close()});dlg.addEventListener('cancel',e=>{e.preventDefault();close()})}

/* smooth accordions */
$$('.xfaq details').forEach(d=>{const sm=d.querySelector('summary'),body=d.querySelector('p');if(!sm||!body)return;
  sm.addEventListener('click',e=>{if(RM)return;e.preventDefault();
    if(d.open){const h=body.offsetHeight;body.animate([{height:h+'px',opacity:1},{height:'0px',opacity:0}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'}).onfinish=()=>{d.open=false}}
    else{d.open=true;const h=body.offsetHeight;body.animate([{height:'0px',opacity:0},{height:h+'px',opacity:1}],{duration:520,easing:'cubic-bezier(.16,1,.3,1)'})}})});

if(!window.gsap){mans.forEach(m=>m.querySelectorAll('.mw').forEach(w=>w.style.opacity=1));return}
gsap.registerPlugin(ScrollTrigger);

/* smooth scroll */
let lenis=null;
if(!RM&&window.Lenis){lenis=new Lenis({lerp:.085,smoothWheel:true});lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const id=a.getAttribute('href');if(id.length<2)return;const el=$(id);if(el){e.preventDefault();lenis.scrollTo(el,{offset:-110,duration:1.3})}}))}

/* split headings into masked words */
$$('[data-split]').forEach(h=>{const wrap=node=>{[...node.childNodes].forEach(n=>{if(n.nodeType===3){const f=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w))f.appendChild(document.createTextNode(w));else{const o=document.createElement('span');o.className='w';const i=document.createElement('span');i.textContent=w;o.appendChild(i);f.appendChild(o)}});n.replaceWith(f)}else if(n.nodeType===1&&n.tagName!=='BR')wrap(n)})};wrap(h)});

counters.forEach(el=>ScrollTrigger.create({trigger:el,start:'top 90%',once:true,onEnter:()=>runCount(el)}));
if(RM){mans.forEach(m=>m.querySelectorAll('.mw').forEach(w=>w.style.opacity=1));buildField(0);return}

/* banner intro */
gsap.from('.xb h1 .w>span',{yPercent:115,duration:1.25,ease:'expo.out',stagger:.06,delay:.1});
gsap.from('.xb [data-fade]',{y:26,opacity:0,duration:1.1,ease:'power3.out',stagger:.1,delay:.45});
gsap.from('.xb-visual',{y:50,opacity:0,rotateX:12,duration:1.6,ease:'expo.out',delay:.35});
gsap.from(S,{alpha:0,scale:S.scale*.6,duration:2.2,ease:'expo.out'});
gsap.to('.xb-inner',{y:-80,opacity:0,ease:'none',scrollTrigger:{trigger:'.xb',start:'35% top',end:'bottom top',scrub:true}});

/* headings + reveals */
$$('[data-split]').forEach(h=>{if(h.closest('.xb'))return;gsap.from(h.querySelectorAll('.w>span'),{yPercent:115,duration:1.1,ease:'expo.out',stagger:.045,scrollTrigger:{trigger:h,start:'top 86%'}})});
$$('main [data-fade], footer [data-fade]').forEach(el=>{if(el.closest('.xb'))return;gsap.from(el,{y:30,opacity:0,duration:1,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 90%'}})});
$$('[data-stagger]').forEach(g=>gsap.from(g.children,{y:56,opacity:0,duration:1.05,ease:'power3.out',stagger:.08,scrollTrigger:{trigger:g,start:'top 86%'}}));
$$('[data-parallax]').forEach(el=>gsap.fromTo(el,{yPercent:-8},{yPercent:8,ease:'none',scrollTrigger:{trigger:el.parentElement,start:'top bottom',end:'bottom top',scrub:true}}));
$$('.xclip').forEach(el=>gsap.fromTo(el,{clipPath:'inset(12% 12% 12% 12% round 18px)'},{clipPath:'inset(0% 0% 0% 0% round 18px)',ease:'none',scrollTrigger:{trigger:el,start:'top 92%',end:'top 40%',scrub:true}}));
$$('.xline').forEach(el=>gsap.fromTo(el,{scaleX:0},{scaleX:1,ease:'none',scrollTrigger:{trigger:el.parentElement,start:'top 75%',end:'bottom 60%',scrub:true}}));

/* manifesto: words light up while scrolling */
mans.forEach(m=>gsap.to(m.querySelectorAll('.mw'),{opacity:1,stagger:.08,ease:'none',scrollTrigger:{trigger:m,start:'top 80%',end:'bottom 45%',scrub:true}}));

/* stacking cards */
$$('[data-stack]').forEach(box=>{const cards=$$('.xstack-card',box);cards.forEach((c,i)=>{if(i===cards.length-1)return;
  gsap.to(c,{scale:.94,filter:'brightness(.82)',ease:'none',scrollTrigger:{trigger:cards[i+1],start:'top 75%',end:'top 140px',scrub:.8}})})});

/* pinned horizontal scroll (desktop) */
gsap.matchMedia().add('(min-width:900px)',()=>{
  $$('[data-hscroll]').forEach(sec=>{const tr=$('.xh-track',sec);if(!tr)return;const dist=()=>Math.max(0,tr.scrollWidth-tr.parentElement.clientWidth);
    gsap.to(tr,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:sec,start:'top top',end:()=>'+='+dist(),pin:true,scrub:1,invalidateOnRefresh:true,anticipatePin:1}});
    const pb=$('.xh-prog i',sec);if(pb)gsap.fromTo(pb,{scaleX:0},{scaleX:1,ease:'none',scrollTrigger:{trigger:sec,start:'top top',end:()=>'+='+dist(),scrub:true}})});
});

/* footer (same as the homepage) */
gsap.from('.cc',{y:40,opacity:0,duration:1,ease:'power3.out',stagger:.08,scrollTrigger:{trigger:'#crow',start:'top 92%'}});
gsap.fromTo('.giant',{yPercent:40,opacity:0},{yPercent:0,opacity:1,ease:'none',scrollTrigger:{trigger:'.giant',start:'top bottom',end:'bottom bottom',scrub:true}});

buildField(1.1);

/* ===================== scroll-linked field choreography ===================== */
function buildField(scrub){
  const PRE={
    top:   {cx:0,cy:1.08,scale:1.6,rx:-.95,ry:0,hole:.03,horn:0,flare:1,funnel:.55,wave:1,lobe:.015,alpha:1,hue:.45,gx:0,gy:.95,gr:1.1,gi:.55},
    rise:  {cx:0,cy:-1.5,scale:1.55,rx:1.02,ry:0,hole:.03,horn:0,flare:1,funnel:.55,wave:1.1,lobe:.02,alpha:1,hue:.4,gx:0,gy:-1.3,gr:1.15,gi:.6},
    flowerR:{cx:1.45,cy:.2,scale:1.35,rx:0,ry:-.12,hole:.015,horn:0,funnel:.15,wave:1.3,lobe:.07,alpha:1,hue:.55,gx:1.45,gy:.2,gr:1.1,gi:.6},
    flowerL:{cx:-2.5,cy:.1,scale:1.25,rx:0,ry:.3,hole:.015,horn:0,funnel:.15,wave:1.3,lobe:.07,alpha:.6,hue:.5,gx:-2.5,gy:.1,gr:1,gi:.3},
    tunnel:{cx:.15,cy:-.38,scale:1.1,rx:.16,ry:1.38,horn:1,flare:1.2,wave:1.4,funnel:.55,alpha:1,hue:.12,gx:.1,gy:-.38,gr:.9,gi:.45},
    tunnelR:{cx:2.4,cy:-.02,scale:1.05,rx:.12,ry:1.5,horn:1,flare:1,wave:1.2,alpha:1,hue:.08,gx:2.2,gy:0,gr:.9,gi:.35},
    sideR: {cx:.95,cy:.15,scale:1.5,rx:-.2,ry:.9,horn:.55,funnel:.4,wave:1.2,alpha:.9,hue:.18,gx:1.2,gy:.1,gr:1,gi:.3},
    orb:   {cx:1.9,cy:-.1,scale:.2,rx:0,ry:0,hole:.15,horn:0,wave:.6,lobe:.04,alpha:1,hue:.35,gx:1.9,gy:-.1,gr:.75,gi:.9},
    halo:  {cx:0,cy:.55,scale:1.1,rx:.1,ry:0,hole:.68,horn:0,funnel:0,wave:.25,lobe:.025,alpha:.55,hue:.22,gx:0,gy:.5,gr:.8,gi:.3},
    dim:   {alpha:.3,gi:.18}
  };
  const K=[];
  $$('[data-field]').forEach(el=>{const p=PRE[el.dataset.field];if(p)K.push({el,at:+(el.dataset.at||0),off:+(el.dataset.off||(K.length?-.45:0)),s:p})});
  const ct=$('#contact'),cr=$('#crow');
  if(ct){K.push({el:ct,at:0,off:-.35,s:PRE.flowerR});if(cr)K.push({el:cr,at:0,off:-.6,s:{cx:1.95,cy:.35,scale:1.25,ry:-.3,alpha:.9,gx:2,gi:.45}});K.push({el:ct,at:1,off:-1,s:{cx:0,cy:-1.55,scale:1.6,rx:1.05,ry:0,alpha:.5,hue:.5,gx:0,gy:-1.2,gr:1.2,gi:.4}})}
  if(!K.length)return;
  K.forEach((k,i)=>k.s={...k.s,spin:i*1.15});
  let tl=null,st=null;
  const make=()=>{if(st){st.kill();tl.kill()}
    const vh=innerHeight,max=Math.max(1,document.documentElement.scrollHeight-vh);
    const pts=K.map(k=>{const top=k.el.getBoundingClientRect().top+scrollY;return Math.min(max,Math.max(0,top+k.at*k.el.offsetHeight+k.off*vh))});
    pts[0]=0;for(let i=1;i<pts.length;i++)if(pts[i]<=pts[i-1])pts[i]=Math.min(max,pts[i-1]+1);
    tl=gsap.timeline({paused:true});tl.set(S,K[0].s,0);
    for(let i=1;i<K.length;i++)tl.to(S,{...K[i].s,duration:Math.max(.001,pts[i]-pts[i-1]),ease:'sine.inOut'},pts[i-1]);
    if(tl.duration()<max)tl.to({},{duration:max-tl.duration()});
    st=ScrollTrigger.create({start:0,end:max,animation:tl,scrub:scrub||true})};
  make();
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{make();ScrollTrigger.refresh()},250)});
  let busy=false;ScrollTrigger.addEventListener('refresh',()=>{if(busy)return;busy=true;make();busy=false});
  addEventListener('load',()=>ScrollTrigger.refresh());
}
});
