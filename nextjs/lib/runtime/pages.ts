/**
 * English inner-page runtime. Port of build/runtime.js (served as /assets/v2/pages.js).
 * Behaviour, timings and easings are unchanged; side effects are registered on the Scope.
 */
import { buildChoreography, type Keyframe } from "./choreography";
import { createDust, createField, initialState, type FieldState } from "./field";
import { gsap, ScrollTrigger, setupGsap, setupLenis } from "./gsap";
import { $, $$, Scope, splitWords } from "./scope";
import { initLeadForms } from "./lead-form";

export function initPages(): () => void {
  const scope = new Scope();
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MOBILE = innerWidth < 760;
  setupGsap();

  /* ===================== field engine (shared with the homepage) ===================== */
  const cv = document.getElementById("field") as HTMLCanvasElement;
  const S = initialState();
  const field = createField(scope, cv, S, MOBILE);

  /* ===================== banner dust ===================== */
  const dc = $<HTMLCanvasElement>("#dust");
  const drawDust = dc ? createDust(scope, dc, { count: MOBILE ? 30 : 60, vy: 0.22, halo: false }) : () => {};

  /* ===================== render loop ===================== */
  const banner = $(".xb");
  const coverEls = $$(".light");
  const onScreen = new Set<Element>();
  const io = scope.observe(new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target); }), { rootMargin: "80px 0px" }));
  [banner, ...coverEls].forEach((el) => el && io.observe(el));
  let paused = false;
  const t0 = performance.now();
  scope.on(document, "visibilitychange", () => { const p = paused; paused = document.hidden; if (p && !paused) scope.raf(frame); });
  const spots = $$(".xglow"), visibleSpots = new Set<Element>();
  const spotObserver = scope.observe(new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) visibleSpots.add(entry.target); else visibleSpots.delete(entry.target); }), { rootMargin: "160px 0px" }));
  spots.forEach((el) => spotObserver.observe(el));
  function frame(now: number) {
    if (paused) return;
    const t = RM ? 2 : (now - t0) / 1000;
    let covered = false;
    for (const c of coverEls) { if (!onScreen.has(c)) continue; const b = c.getBoundingClientRect(); if (b.top <= 0 && b.bottom >= innerHeight) { covered = true; break; } }
    if (field && !covered) field.draw(t);
    if (banner && onScreen.has(banner) && !RM) drawDust();
    /* cards lit by the field glow */
    if (field && visibleSpots.size) {
      const [gx, gy, gr, gi] = field.glow();
      for (const el of visibleSpots) {
        const b = el.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) continue;
        const d = Math.hypot(gx - (b.left + b.width / 2), gy - (b.top + b.height / 2)) / (gr * 1.6 + 1);
        (el as HTMLElement).style.setProperty("--li", (gi * Math.max(0, 1 - d * 0.6)).toFixed(3));
      }
    }
    scope.raf(frame);
  }
  scope.raf(frame);

  /* ===================== header (same behaviour as the homepage) ===================== */
  const nav = $("#nav"), mb = $("#menuBtn"), ptop = $("#ptop");
  if (mb && nav) {
    scope.on(mb, "click", () => { const o = nav.classList.toggle("open"); mb.setAttribute("aria-expanded", String(o)); });
    $$(".navbar a").forEach((a) => scope.on(a, "click", () => { nav.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); }));
  }
  const onScroll = () => {
    const y = scrollY;
    nav?.classList.toggle("scrolled", y > 30);
    document.body.classList.toggle("hidebar", y > 120);
    const max = document.documentElement.scrollHeight - innerHeight;
    if (ptop) ptop.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    let light = false;
    for (const c of coverEls) { const b = c.getBoundingClientRect(); if (b.top <= 60 && b.bottom >= 60) { light = true; break; } }
    nav?.classList.toggle("on-light", light);
  };
  scope.on(window, "scroll", onScroll, { passive: true });
  onScroll();
  scope.add(() => document.body.classList.remove("hidebar"));

  /* ===================== components ===================== */
  /* tabs */
  $$("[data-tabs]").forEach((box) => {
    const btns = $$("[data-tab]", box), panels = $$("[data-panel]", box), ink = $(".xt-ink", box);
    const go = (i: string | undefined, focus?: boolean) => {
      btns.forEach((b) => {
        const on = b.dataset.tab === i;
        b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
        if (on && ink) { ink.style.width = b.offsetWidth + "px"; ink.style.transform = `translateX(${b.offsetLeft}px)`; }
        if (on && focus) b.focus();
      });
      panels.forEach((p) => {
        const on = p.dataset.panel === i; p.hidden = !on;
        if (on && !RM) gsap.fromTo(p.children, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "power3.out", stagger: 0.05 });
      });
    };
    btns.forEach((b, k) => {
      scope.on(b, "click", () => go(b.dataset.tab));
      scope.on(b, "keydown", (e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
        e.preventDefault(); go(btns[(k + d + btns.length) % btns.length].dataset.tab, true);
      });
    });
    const first = btns.find((b) => b.classList.contains("on")) || btns[0];
    if (first) go(first.dataset.tab);
    scope.on(window, "resize", () => { const a = btns.find((b) => b.classList.contains("on")); if (a && ink) { ink.style.width = a.offsetWidth + "px"; ink.style.transform = `translateX(${a.offsetLeft}px)`; } });
  });

  /* carousels: snap track + arrows + progress + mouse drag */
  $$("[data-carousel]").forEach((box) => {
    const tr = $(".xcar-track", box), prev = $<HTMLButtonElement>(".xcar-prev", box), next = $<HTMLButtonElement>(".xcar-next", box), bar = $(".xcar-bar i", box);
    if (!tr) return;
    const step = () => { const c = tr.children[0]; return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(tr).columnGap || "16") : tr.clientWidth * 0.8; };
    if (prev) scope.on(prev, "click", () => tr.scrollBy({ left: -step(), behavior: "smooth" }));
    if (next) scope.on(next, "click", () => tr.scrollBy({ left: step(), behavior: "smooth" }));
    const sync = () => {
      const m = tr.scrollWidth - tr.clientWidth; const p = m > 0 ? tr.scrollLeft / m : 1;
      if (bar) bar.style.transform = `scaleX(${Math.max(0.08, p)})`;
      if (prev) prev.disabled = tr.scrollLeft < 4;
      if (next) next.disabled = tr.scrollLeft > m - 4;
    };
    scope.on(tr, "scroll", sync, { passive: true }); scope.on(window, "resize", sync); sync();
    let down = false, sx = 0, sl = 0, moved = false;
    scope.on(tr, "pointerdown", (e) => { if (e.pointerType !== "mouse") return; down = true; moved = false; sx = e.clientX; sl = tr.scrollLeft; tr.classList.add("drag"); });
    scope.on(window, "pointermove", (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; tr.scrollLeft = sl - dx; });
    scope.on(window, "pointerup", () => { if (!down) return; down = false; tr.classList.remove("drag"); });
    scope.on(tr, "click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, { capture: true });
  });

  /* spotlight cards */
  $$(".xspot").forEach((c) => scope.on(c, "pointermove", (e) => { const r = c.getBoundingClientRect(); c.style.setProperty("--mx", e.clientX - r.left + "px"); c.style.setProperty("--my", e.clientY - r.top + "px"); }));

  /* work filter */
  $$("[data-filter]").forEach((box) => {
    const btns = $$("[data-f]", box), cards = $$("[data-cat]", box), more = $<HTMLButtonElement>("[data-show-more]", box), moreWrap = $<HTMLElement>("[data-more-wrap]", box);
    let filter = "all", limit = 12;
    const render = () => {
      let matched = 0;
      cards.forEach((c) => { const matches = filter === "all" || (c.dataset.cat || "").split(" ").includes(filter); if (matches) matched++; c.classList.toggle("hide", !matches || !!more && matched > limit); });
      if (moreWrap) moreWrap.hidden = matched <= limit;
      ScrollTrigger.refresh();
    };
    btns.forEach((b) => scope.on(b, "click", () => { btns.forEach((x) => x.classList.toggle("on", x === b)); filter = b.dataset.f || "all"; limit = 12; render(); }));
    if (more) scope.on(more, "click", () => { limit = cards.length; render(); });
  });

  /* lead forms: real submission (/api/contact/) with success / error states */
  initLeadForms(scope, $$<HTMLFormElement>("form[data-mailto]"));

  /* article table of contents */
  const toc = $$<HTMLAnchorElement>(".xtoc a");
  if (toc.length) {
    const heads = toc.map((a) => $(a.getAttribute("href") || "")).filter((h): h is HTMLElement => !!h);
    const spy = () => {
      let cur = heads[0];
      for (const h of heads) if (h.getBoundingClientRect().top < innerHeight * 0.35) cur = h;
      toc.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + cur.id));
    };
    scope.on(window, "scroll", spy, { passive: true }); spy();
    const rp = $(".xread i");
    if (rp) {
      const art = $(".xart-body")!;
      scope.on(window, "scroll", () => { const b = art.getBoundingClientRect(); const p = Math.min(1, Math.max(0, -b.top / (b.height - innerHeight * 0.6))); rp.style.transform = `scaleX(${p})`; }, { passive: true });
    }
  }

  /* live local clocks */
  const clocks = $$("[data-clock]");
  if (clocks.length) {
    const tick = () => clocks.forEach((el) => { try { el.textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: el.dataset.clock }).format(new Date()); } catch { /* unknown zone */ } });
    tick(); scope.interval(tick, 15000);
  }

  /* manifesto words */
  const mans = $$(".xmanifesto");
  mans.forEach((m) => {
    const original = [...m.childNodes].map((n) => n.cloneNode(true));
    const words = (m.textContent || "").trim().split(/\s+/);
    const nodes: Node[] = [];
    words.forEach((w, i) => { if (i) nodes.push(document.createTextNode(" ")); const s = document.createElement("span"); s.className = "mw"; s.textContent = w; nodes.push(s); });
    m.replaceChildren(...nodes);
    scope.add(() => m.replaceChildren(...original));
  });

  /* count-up numbers */
  const counters = $$("[data-count]");
  const runCount = (el: HTMLElement) => {
    const to = parseFloat(el.dataset.count || "0"), suf = el.dataset.suffix || "", pre = el.dataset.prefix || "", dec = +(el.dataset.dec || 0), comma = el.dataset.comma;
    const final = el.textContent;
    if (RM) return;
    const fmt = (v: number) => { const n = dec ? v.toFixed(dec) : String(Math.round(v)); return pre + (comma ? Number(n).toLocaleString("en-US") : n) + suf; };
    const o = { v: 0 }; el.textContent = fmt(0);
    gsap.to(o, { v: to, duration: 2, ease: "power3.out", onUpdate: () => { el.textContent = fmt(o.v); }, onComplete: () => { el.textContent = final; } });
    scope.add(() => { gsap.killTweensOf(o); el.textContent = final; });
  };

  /* screenshot lightbox (smooth fade + zoom) */
  const lbLinks = $$<HTMLAnchorElement>("[data-lightbox]");
  if (lbLinks.length) {
    const dlg = document.createElement("dialog"); dlg.className = "xlb";
    const x = document.createElement("button"); x.type = "button"; x.className = "xlb-x"; x.setAttribute("aria-label", "Close"); x.textContent = "✕";
    const im = document.createElement("img"); im.alt = "";
    dlg.append(x, im); document.body.appendChild(dlg);
    scope.add(() => dlg.remove());
    const close = () => { dlg.classList.remove("on"); scope.timeout(() => dlg.close(), 320); };
    lbLinks.forEach((a) => scope.on(a, "click", (e) => {
      e.preventDefault(); im.src = a.getAttribute("href") || ""; im.alt = a.querySelector("img")?.alt || "";
      dlg.showModal(); scope.raf(() => dlg.classList.add("on"));
    }));
    scope.on(dlg, "click", (e) => { const t = e.target as Element; if (t === dlg || t.classList.contains("xlb-x")) close(); });
    scope.on(dlg, "cancel", (e) => { e.preventDefault(); close(); });
  }

  /* smooth accordions */
  $$<HTMLDetailsElement>(".xfaq details").forEach((d) => {
    const sm = d.querySelector("summary"), body = d.querySelector("p"); if (!sm || !body) return;
    scope.on(sm, "click", (e) => {
      if (RM) return; e.preventDefault();
      if (d.open) { const h = body.offsetHeight; body.animate([{ height: h + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" }).onfinish = () => { d.open = false; }; }
      else { d.open = true; const h = body.offsetHeight; body.animate([{ height: "0px", opacity: 0 }, { height: h + "px", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.16,1,.3,1)" }); }
    });
  });

  const ctx = gsap.context(() => {});
  scope.add(() => ctx.revert());
  ctx.add(() => {
    /* smooth scroll */
    if (!RM) {
      const lenis = setupLenis(scope, { lerp: 0.085, smoothWheel: true });
      $$<HTMLAnchorElement>('a[href^="#"]').forEach((a) => scope.on(a, "click", (e) => {
        const id = a.getAttribute("href") || ""; if (id.length < 2) return;
        const el = $(id); if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -110, duration: 1.3 }); }
      }));
    }

    /* split headings into masked words */
    $$("[data-split]").forEach((h) => splitWords(scope, h));

    counters.forEach((el) => ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, onEnter: () => runCount(el) }));
    if (RM) { mans.forEach((m) => m.querySelectorAll<HTMLElement>(".mw").forEach((w) => (w.style.opacity = "1"))); choreography(0); return; }

    /* banner intro */
    gsap.from(".xb h1 .w>span", { yPercent: 115, duration: 1.25, ease: "expo.out", stagger: 0.06, delay: 0.1 });
    gsap.from(".xb [data-fade]", { y: 26, opacity: 0, duration: 1.1, ease: "power3.out", stagger: 0.1, delay: 0.45 });
    gsap.from(".xb-visual", { y: 50, opacity: 0, rotateX: 12, duration: 1.6, ease: "expo.out", delay: 0.35 });
    gsap.from(S, { alpha: 0, scale: S.scale * 0.6, duration: 2.2, ease: "expo.out" });
    gsap.to(".xb-inner", { y: -80, opacity: 0, ease: "none", scrollTrigger: { trigger: ".xb", start: "35% top", end: "bottom top", scrub: true } });

    /* headings + reveals */
    $$("[data-split]").forEach((h) => { if (h.closest(".xb")) return; gsap.from(h.querySelectorAll(".w>span"), { yPercent: 115, duration: 1.1, ease: "expo.out", stagger: 0.045, scrollTrigger: { trigger: h, start: "top 86%" } }); });
    $$("main [data-fade], footer [data-fade]").forEach((el) => { if (el.closest(".xb")) return; gsap.from(el, { y: 30, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" } }); });
    $$("[data-stagger]").forEach((g) => gsap.from(g.children, { y: 56, opacity: 0, duration: 1.05, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: g, start: "top 86%" } }));
    $$("[data-parallax]").forEach((el) => gsap.fromTo(el, { yPercent: -8 }, { yPercent: 8, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } }));
    $$(".xclip").forEach((el) => gsap.fromTo(el, { clipPath: "inset(12% 12% 12% 12% round 18px)" }, { clipPath: "inset(0% 0% 0% 0% round 18px)", ease: "none", scrollTrigger: { trigger: el, start: "top 92%", end: "top 40%", scrub: true } }));
    $$(".xline").forEach((el) => gsap.fromTo(el, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top 75%", end: "bottom 60%", scrub: true } }));

    /* manifesto: words light up while scrolling */
    mans.forEach((m) => gsap.to(m.querySelectorAll(".mw"), { opacity: 1, stagger: 0.08, ease: "none", scrollTrigger: { trigger: m, start: "top 80%", end: "bottom 45%", scrub: true } }));

    /* stacking cards */
    $$("[data-stack]").forEach((box) => {
      const cards = $$(".xstack-card", box);
      cards.forEach((c, i) => { if (i === cards.length - 1) return; gsap.to(c, { scale: 0.94, filter: "brightness(.82)", ease: "none", scrollTrigger: { trigger: cards[i + 1], start: "top 75%", end: "top 140px", scrub: 0.8 } }); });
    });

    /* pinned horizontal scroll (desktop) */
    const mm = gsap.matchMedia();
    scope.add(() => mm.revert());
    mm.add("(min-width:900px)", () => {
      $$("[data-hscroll]").forEach((sec) => {
        const tr = $(".xh-track", sec); if (!tr) return;
        const dist = () => Math.max(0, tr.scrollWidth - tr.parentElement!.clientWidth);
        gsap.to(tr, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: sec, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
        const pb = $(".xh-prog i", sec);
        if (pb) gsap.fromTo(pb, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: sec, start: "top top", end: () => "+=" + dist(), scrub: true } });
      });
    });

    /* footer (same as the homepage) */
    gsap.from(".cc", { y: 40, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: "#crow", start: "top 92%" } });
    gsap.fromTo(".giant", { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: ".giant", start: "top bottom", end: "bottom bottom", scrub: true } });

    choreography(1.1);
  });

  /* ===================== scroll-linked field choreography ===================== */
  function choreography(scrub: number) {
    const PRE: Record<string, Partial<FieldState>> = {
      top: { cx: 0, cy: 1.08, scale: 1.6, rx: -0.95, ry: 0, hole: 0.03, horn: 0, flare: 1, funnel: 0.55, wave: 1, lobe: 0.015, alpha: 1, hue: 0.45, gx: 0, gy: 0.95, gr: 1.1, gi: 0.55 },
      rise: { cx: 0, cy: -1.5, scale: 1.55, rx: 1.02, ry: 0, hole: 0.03, horn: 0, flare: 1, funnel: 0.55, wave: 1.1, lobe: 0.02, alpha: 1, hue: 0.4, gx: 0, gy: -1.3, gr: 1.15, gi: 0.6 },
      flowerR: { cx: 1.45, cy: 0.2, scale: 1.35, rx: 0, ry: -0.12, hole: 0.015, horn: 0, funnel: 0.15, wave: 1.3, lobe: 0.07, alpha: 1, hue: 0.55, gx: 1.45, gy: 0.2, gr: 1.1, gi: 0.6 },
      flowerL: { cx: -2.5, cy: 0.1, scale: 1.25, rx: 0, ry: 0.3, hole: 0.015, horn: 0, funnel: 0.15, wave: 1.3, lobe: 0.07, alpha: 0.6, hue: 0.5, gx: -2.5, gy: 0.1, gr: 1, gi: 0.3 },
      tunnel: { cx: 0.15, cy: -0.38, scale: 1.1, rx: 0.16, ry: 1.38, horn: 1, flare: 1.2, wave: 1.4, funnel: 0.55, alpha: 1, hue: 0.12, gx: 0.1, gy: -0.38, gr: 0.9, gi: 0.45 },
      tunnelR: { cx: 2.4, cy: -0.02, scale: 1.05, rx: 0.12, ry: 1.5, horn: 1, flare: 1, wave: 1.2, alpha: 1, hue: 0.08, gx: 2.2, gy: 0, gr: 0.9, gi: 0.35 },
      sideR: { cx: 0.95, cy: 0.15, scale: 1.5, rx: -0.2, ry: 0.9, horn: 0.55, funnel: 0.4, wave: 1.2, alpha: 0.9, hue: 0.18, gx: 1.2, gy: 0.1, gr: 1, gi: 0.3 },
      orb: { cx: 1.9, cy: -0.1, scale: 0.2, rx: 0, ry: 0, hole: 0.15, horn: 0, wave: 0.6, lobe: 0.04, alpha: 1, hue: 0.35, gx: 1.9, gy: -0.1, gr: 0.75, gi: 0.9 },
      halo: { cx: 0, cy: 0.55, scale: 1.1, rx: 0.1, ry: 0, hole: 0.68, horn: 0, funnel: 0, wave: 0.25, lobe: 0.025, alpha: 0.55, hue: 0.22, gx: 0, gy: 0.5, gr: 0.8, gi: 0.3 },
      dim: { alpha: 0.3, gi: 0.18 },
    };
    const K: Keyframe[] = [];
    $$("[data-field]").forEach((el) => {
      const p = PRE[el.dataset.field || ""];
      if (p) K.push({ el, at: +(el.dataset.at || 0), off: +(el.dataset.off || (K.length ? -0.45 : 0)), s: p });
    });
    const ct = $("#contact"), cr = $("#crow");
    if (ct) {
      K.push({ el: ct, at: 0, off: -0.35, s: PRE.flowerR });
      if (cr) K.push({ el: cr, at: 0, off: -0.6, s: { cx: 1.95, cy: 0.35, scale: 1.25, ry: -0.3, alpha: 0.9, gx: 2, gi: 0.45 } });
      K.push({ el: ct, at: 1, off: -1, s: { cx: 0, cy: -1.55, scale: 1.6, rx: 1.05, ry: 0, alpha: 0.5, hue: 0.5, gx: 0, gy: -1.2, gr: 1.2, gi: 0.4 } });
    }
    if (!K.length) return;
    K.forEach((k, i) => (k.s = { ...k.s, spin: i * 1.15 }));
    buildChoreography(scope, S, K, scrub, true);
  }

  return () => scope.dispose();
}
