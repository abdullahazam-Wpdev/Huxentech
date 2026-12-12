/**
 * Homepage runtime. Port of the original index.html / zh/index.html inline script.
 * The two locales differed only in five UI strings (see STRINGS); everything else is shared.
 */
import { buildChoreography, type Keyframe } from "./choreography";
import { createDust, createField, initialState, type FieldState } from "./field";
import { gsap, ScrollTrigger, onScrollTrigger, setupGsap, setupLenis } from "./gsap";
import { $, $$, Scope, splitWords } from "./scope";

export type Locale = "en" | "zh";
const STRINGS = {
  en: {
    names: { ov: "Your workspace", chat: "Chat", seo: "SEO Studio", social: "Social Studio" } as Record<string, string>,
    visibility: "Visibility ",
    auditDemo: "Illustrative demo only — no website has been scanned.",
    approved: "Approved",
    demoOnly: "Demo only",
    fallback: "This is an illustrative interface demo. No live research, audit, content generation or account action has been performed. Contact HUXENTECH or visit Willdou AI to learn more.",
  },
  zh: {
    names: { ov: "您的工作台", chat: "AI对话", seo: "SEO工作台", social: "社媒工作台" } as Record<string, string>,
    visibility: "搜索可见度 ",
    auditDemo: "此界面仅供演示，未扫描任何网站。",
    approved: "已批准",
    demoOnly: "仅供演示",
    fallback: "此界面仅供演示，未进行实际研究、网站审核、内容生成或账户操作。请联系 HUXENTECH 或访问 Willdou AI 了解更多。",
  },
};

export function initHome(locale: Locale): () => void {
  const T = STRINGS[locale];
  const scope = new Scope();
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MOBILE = innerWidth < 760;
  setupGsap();

  /* ===================== WebGL concentric dash field ===================== */
  const S: FieldState = initialState();
  const field = createField(scope, document.getElementById("field") as HTMLCanvasElement, S, MOBILE);

  /* ===================== hero dust particles ===================== */
  const drawDust = createDust(scope, document.getElementById("dust") as HTMLCanvasElement, { count: MOBILE ? 36 : 72, vy: 0.25, halo: true });

  /* ===================== render loop + DOM lighting ===================== */
  const tiles = $$(".tile"), lits = $$(".lit");
  const marketsEl = document.getElementById("markets"), heroEl = document.getElementById("hero")!;
  const t0 = performance.now();
  const coverEls = $$(".light,.process");
  const onScreen = new Set<Element>();
  const io = scope.observe(new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target);
    if (e.target === heroEl) heroEl.classList.toggle("off", !e.isIntersecting);
  }), { rootMargin: "80px 0px" }));
  [heroEl, marketsEl, document.getElementById("who"), ...coverEls].forEach((el) => el && io.observe(el));
  scope.add(() => heroEl.classList.remove("off"));
  const whoEl = document.getElementById("who");
  let paused = false;
  scope.on(document, "visibilitychange", () => { const p = paused; paused = document.hidden; if (p && !paused) scope.raf(frame); });
  function frame(now: number) {
    if (paused) return;
    const t = RM ? 2 : (now - t0) / 1000;
    let covered = false;
    for (const c of coverEls) { if (!onScreen.has(c)) continue; const b = c.getBoundingClientRect(); if (b.top <= 0 && b.bottom >= innerHeight) { covered = true; break; } }
    if (field && !covered) field.draw(t);
    if (onScreen.has(heroEl) && !RM) drawDust();
    if (field) {
      // tiles lit by the tunnel as it sweeps across
      if (marketsEl && onScreen.has(marketsEl)) {
        const [cx] = field.centre(); const span = Math.max(120, innerWidth * 0.16);
        for (const el of tiles) { const b = el.getBoundingClientRect(); const d = (b.left + b.width / 2 - cx) / span; el.style.setProperty("--lit", (Math.exp(-d * d) * S.horn * S.alpha).toFixed(3)); }
      }
      // cards lit by the glow orb
      const [gx, gy, gr, gi] = field.glow();
      if (whoEl && onScreen.has(whoEl)) for (const el of lits) {
        const b = el.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) continue;
        el.style.setProperty("--lx", gx - b.left + "px"); el.style.setProperty("--ly", gy - b.top + "px");
        const d = Math.hypot(gx - (b.left + b.width / 2), gy - (b.top + b.height / 2)) / (gr * 1.6 + 1);
        el.style.setProperty("--li", (gi * Math.max(0, 1 - d * 0.6)).toFixed(3));
      }
    }
    scope.raf(frame);
  }
  scope.raf(frame);

  /* ===================== nav ===================== */
  const nav = document.getElementById("nav")!, mb = document.getElementById("menuBtn")!;
  scope.on(mb, "click", () => { const o = nav.classList.toggle("open"); mb.setAttribute("aria-expanded", String(o)); });
  $$(".navbar a").forEach((a) => scope.on(a, "click", () => { nav.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); }));

  /* header: glass on scroll, colour change over light sections, scroll-spy, progress */
  const covers = $$(".light,.process"), ptop = document.getElementById("ptop")!;
  const nlinks = $$<HTMLAnchorElement>('.navbar a.l[href^="#"]'), ntargets = nlinks.map((a) => $(a.getAttribute("href") || ""));
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle("scrolled", y > 30);
    document.body.classList.toggle("hidebar", y > 120);
    const max = document.documentElement.scrollHeight - innerHeight;
    ptop.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    let light = false;
    for (const c of covers) { const b = c.getBoundingClientRect(); if (b.top <= 60 && b.bottom >= 60) { light = true; break; } }
    nav.classList.toggle("on-light", light);
    let act = -1; const m = innerHeight * 0.4;
    ntargets.forEach((t, i) => { if (!t) return; const b = t.getBoundingClientRect(); if (b.top <= m && b.bottom > m) act = i; });
    nlinks.forEach((a, i) => a.classList.toggle("act", i === act));
  };
  scope.on(window, "scroll", onScroll, { passive: true });
  onScroll();
  scope.add(() => document.body.classList.remove("hidebar"));

  /* ===================== interactive Willdou workspace demo ===================== */
  let score: (v: number) => void = () => {};
  (() => {
    const app = document.getElementById("dash"); if (!app) return;
    const views = $$(".wd-view", app), navs = $$(".wd-nav button", app), title = document.getElementById("wdTitle")!;
    let seoDone = false;
    const go = (v: string) => {
      views.forEach((x) => x.classList.toggle("on", x.dataset.v === v));
      navs.forEach((n) => n.classList.toggle("on", n.dataset.go === v));
      title.textContent = T.names[v];
      const el = app.querySelector(`.wd-view[data-v="${v}"]`);
      if (el && !RM) gsap.fromTo(el.children, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power3.out", stagger: 0.04 });
      if (v === "seo" && !seoDone) { seoDone = true; score(79); }
    };
    scope.on(app, "click", (e) => { const b = (e.target as Element).closest<HTMLElement>("[data-go]"); if (b && b.tagName !== "FORM") go(b.dataset.go || ""); });
    /* chart with range + hover */
    const series = [[60, 64, 58, 70, 66, 74, 72], [40, 46, 44, 52, 50, 58, 62, 60, 68, 72, 70, 78], [20, 26, 24, 34, 30, 42, 40, 52, 48, 60, 58, 70, 66, 78, 82], [10, 14, 18, 16, 24, 30, 28, 38, 44, 42, 52, 58, 56, 66, 72, 70, 80, 86]];
    const line = document.getElementById("wdLine") as unknown as SVGPathElement, area = document.getElementById("wdArea")!, cur = document.getElementById("wdCur") as unknown as SVGLineElement, dot = document.getElementById("wdDot") as unknown as SVGCircleElement, tip = document.getElementById("wdTip")!;
    let pts: number[][] = [];
    const draw = (i: number) => {
      const d = series[i], n = d.length; pts = d.map((v, k) => [(k / (n - 1)) * 600, 140 - v * 1.3]);
      const p = "M" + pts.map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join(" L");
      line.setAttribute("d", p); area.setAttribute("d", p + " V150 H0Z");
      if (!RM) { const L = line.getTotalLength(); gsap.fromTo(line, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.2, ease: "power2.out" }); }
    };
    draw(2);
    const ranges = $$("#wdRange span");
    ranges.forEach((s) => scope.on(s, "click", () => { ranges.forEach((x) => x.classList.toggle("on", x === s)); draw(+(s.dataset.r || 0)); }));
    const svg = line.ownerSVGElement!;
    scope.on(svg, "pointermove", (e: PointerEvent) => {
      const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 600;
      let best = pts[0];
      pts.forEach((q) => { if (Math.abs(q[0] - x) < Math.abs(best[0] - x)) best = q; });
      cur.setAttribute("x1", String(best[0])); cur.setAttribute("x2", String(best[0])); dot.setAttribute("cx", String(best[0])); dot.setAttribute("cy", String(best[1]));
      cur.style.opacity = dot.style.opacity = "1";
      tip.style.opacity = "1"; tip.style.left = (best[0] / 600) * 100 + "%"; tip.style.top = (best[1] / 150) * 100 + "%";
      tip.textContent = T.visibility + Math.round((140 - best[1]) / 1.3);
    });
    scope.on(svg, "pointerleave", () => { cur.style.opacity = dot.style.opacity = tip.style.opacity = "0"; });
    /* SEO tabs, score ring, audit */
    const tabBtns = $$(".wd-tabs button", app), tabs = $$(".wd-tab", app);
    tabBtns.forEach((b) => scope.on(b, "click", () => { tabBtns.forEach((x) => x.classList.toggle("on", x === b)); tabs.forEach((t) => t.classList.toggle("on", t.dataset.t === b.dataset.t)); }));
    const ring = document.getElementById("wdRing")!, sv = document.getElementById("wdScore")!;
    score = (v: number) => {
      const o = { v: +(sv.textContent || 0) || 0 };
      gsap.to(o, { v, duration: 1.6, ease: "power3.out", onUpdate: () => { sv.textContent = String(Math.round(o.v)); ring.style.strokeDashoffset = String(251.3 * (1 - o.v / 100)); } });
      $$(".wd-bars .bar span", app).forEach((b, i) => gsap.fromTo(b, { scaleX: 0 }, { scaleX: 1, duration: 1.2, delay: i * 0.08, ease: "power3.out" }));
    };
    const run = document.getElementById("wdRun")!, atxt = document.getElementById("wdAuditTxt")!;
    scope.on(run, "click", () => { atxt.textContent = T.auditDemo; });
    /* issues */
    const ic = document.getElementById("wdIssueCount")!, rv = document.getElementById("wdReview")!;
    $$(".wd-issues li", app).forEach((li) => {
      const b = li.querySelector("button")!;
      scope.on(b, "click", (e) => {
        if ((e.target as Element).classList.contains("chk")) { li.classList.toggle("done"); ic.textContent = String(app.querySelectorAll(".wd-issues li:not(.done)").length); }
        else li.classList.toggle("open");
      });
    });
    /* keyword sort */
    $$<HTMLTableCellElement>(".wd-kw th[data-k]", app).forEach((th) => {
      let asc = false;
      scope.on(th, "click", () => {
        asc = !asc;
        const tb = th.closest("table")!.tBodies[0], k = +(th.dataset.k || 0);
        [...tb.rows].sort((a, b) => {
          const x = a.cells[k].textContent || "", y = b.cells[k].textContent || "";
          const r = isNaN(x as unknown as number) ? x.localeCompare(y) : (x as unknown as number) - (y as unknown as number);
          return asc ? r : -r;
        }).forEach((r) => tb.appendChild(r));
        $$(".wd-kw th", app).forEach((t) => t.classList.toggle("sorted", t === th));
      });
    });
    /* social */
    const plat = $$("#wdPlat button", app), posts = $$(".wd-posts article", app);
    plat.forEach((b) => scope.on(b, "click", () => { plat.forEach((x) => x.classList.toggle("on", x === b)); posts.forEach((a) => (a.style.display = b.dataset.p === "all" || a.dataset.p === b.dataset.p ? "" : "none")); }));
    $$<HTMLButtonElement>(".wd-appr", app).forEach((b) => scope.on(b, "click", () => {
      if (b.disabled) return;
      b.disabled = true; b.textContent = T.approved;
      const st = b.parentNode!.querySelector(".st")!; st.className = "st sc"; st.textContent = T.demoOnly;
      rv.textContent = String(Math.max(0, +(rv.textContent || 0) - 1));
      gsap.fromTo(b.closest("article"), { scale: 0.97 }, { scale: 1, duration: 0.5, ease: "back.out(3)" });
    }));
    /* chat */
    const msgs = document.getElementById("wdMsgs")!;
    const replies: [RegExp, string][] = [];
    const add = (cls: string, txt: string) => {
      const d = document.createElement("div"); d.className = "msg " + cls;
      if (cls === "ai") { const av = document.createElement("span"); av.className = "av"; av.textContent = "W"; d.appendChild(av); }
      const p = document.createElement("p"); d.appendChild(p); msgs.appendChild(d);
      if (cls === "ai") {
        let i = 0;
        const iv = scope.interval(() => { i += 3; p.textContent = txt.slice(0, i); msgs.scrollTop = msgs.scrollHeight; if (i >= txt.length) scope.clearInterval(iv); }, 16);
      } else p.textContent = txt;
      msgs.scrollTop = msgs.scrollHeight;
    };
    const ask = (q: string) => {
      if (!q.trim()) return;
      go("chat"); add("me", q);
      const t = document.createElement("div"); t.className = "msg ai typing";
      const av = document.createElement("span"); av.className = "av"; av.textContent = "W";
      const p = document.createElement("p"); p.append(document.createElement("i"), document.createElement("i"), document.createElement("i"));
      t.append(av, p); msgs.appendChild(t); msgs.scrollTop = msgs.scrollHeight;
      const r = (replies.find((x) => x[0].test(q)) || [0, T.fallback])[1];
      scope.timeout(() => { t.remove(); add("ai", r); }, 900);
    };
    $$("[data-ask]", app).forEach((b) => scope.on(b, "click", () => ask(b.dataset.ask || "")));
    $$<HTMLFormElement>("form.wd-ask", app).forEach((f) => scope.on(f, "submit", (e) => { e.preventDefault(); const i = f.querySelector("input")!; ask(i.value); i.value = ""; }));
  })();

  /* mobile: scale the Willdou demo to the available width */
  (() => {
    const st = $(".wd-stage"); if (!st) return;
    const fit = () => { if (innerWidth > 760) { st.style.removeProperty("--s"); return; } st.style.setProperty("--s", Math.min(1, st.clientWidth / 680).toFixed(4)); };
    fit(); scope.on(window, "resize", fit);
  })();

  /* mobile carousels: pagination dots */
  const carousels = $$(".mc").map((el) => {
    const dots = document.createElement("div"); dots.className = "dots"; dots.setAttribute("aria-hidden", "true"); el.after(dots);
    scope.add(() => dots.remove());
    const items = () => [...el.children].filter((c) => getComputedStyle(c).display !== "none") as HTMLElement[];
    const sync = () => {
      const it = items(); if (!it.length) return;
      const x = el.scrollLeft; let best = 0, bd = 1e9;
      it.forEach((c, i) => { const d = Math.abs(c.offsetLeft - (el.children[0] as HTMLElement).offsetLeft - x); if (d < bd) { bd = d; best = i; } });
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) best = it.length - 1;
      [...dots.children].forEach((d, i) => d.classList.toggle("on", i === best));
    };
    const build = () => {
      dots.replaceChildren();
      items().forEach((c) => {
        const b = document.createElement("button"); b.tabIndex = -1;
        b.addEventListener("click", () => el.scrollTo({ left: c.offsetLeft - el.offsetLeft - 16 + el.scrollLeft - el.scrollLeft, behavior: "smooth" }));
        dots.appendChild(b);
      });
      sync();
    };
    scope.on(el, "scroll", sync, { passive: true }); build();
    return { el, build };
  });
  scope.on(window, "resize", () => carousels.forEach((c) => c.build()));

  /* stats hover */
  const stats = $$(".stat");
  stats.forEach((s) => scope.on(s, "mouseenter", () => { stats.forEach((x) => x.classList.remove("on")); s.classList.add("on"); }));

  const ctx = gsap.context(() => {});
  scope.add(() => ctx.revert());
  ctx.add(() => {
    /* ===================== smooth scroll ===================== */
    if (!RM) {
      const lenis = setupLenis(scope, { lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
      $$<HTMLAnchorElement>('a[href^="#"]').forEach((a) => scope.on(a, "click", (e) => {
        const id = a.getAttribute("href") || "";
        const el = id === "#top" ? 0 : $(id);
        if (el !== null) { e.preventDefault(); lenis.scrollTo(el, { offset: -20, duration: 1.4 }); }
      }));
    }

    /* ===================== split headings into masked words ===================== */
    $$("[data-split]").forEach((h) => splitWords(scope, h));

    if (RM) { // static final states, field follows scroll without inertia
      choreography(0);
      onScrollTrigger(scope, "refreshInit", () => {});
      return;
    }

    /* hero intro */
    gsap.from($$("#h1 .w>span"), { yPercent: 115, duration: 1.3, ease: "expo.out", stagger: 0.07, delay: 0.15 });
    gsap.from(".hero [data-fade], .hero .eyebrow", { y: 24, opacity: 0, duration: 1.1, ease: "power3.out", stagger: 0.12, delay: 0.55 });
    gsap.from(".hero-tech", { opacity: 0, y: 60, duration: 2, ease: "expo.out", delay: 0.2 });
    gsap.from(S, { alpha: 0, scale: S.scale * 0.6, duration: 2.2, ease: "expo.out" });
    // hero on scroll: pillars rise & spread, content lifts slower
    gsap.to(".hero-grid", { yPercent: 25, opacity: 0.15, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero-inner", { y: -90, opacity: 0.0, ease: "none", scrollTrigger: { trigger: "#hero", start: "30% top", end: "bottom top", scrub: true } });
    gsap.to(".trust", { y: -40, opacity: 0, ease: "none", scrollTrigger: { trigger: "#hero", start: "45% top", end: "bottom top", scrub: true } });

    /* masked heading reveals (not hero) */
    $$("[data-split]:not(#h1)").forEach((h) => gsap.from(h.querySelectorAll(".w>span"), { yPercent: 115, duration: 1.1, ease: "expo.out", stagger: 0.05, scrollTrigger: { trigger: h, start: "top 85%" } }));
    $$("section:not(.hero) [data-fade], footer [data-fade]").forEach((el) => gsap.from(el, { y: 30, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } }));

    /* product panel: tilted 3D → flat, dashboard rises */
    gsap.fromTo("#panel", { rotateX: 24, scale: 0.86, y: 80, opacity: 0.4 }, { rotateX: 0, scale: 1, y: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: "#product", start: "top bottom", end: "top 15%", scrub: 1 } });
    gsap.fromTo("#dash", { y: 120, scale: 0.94 }, { y: 0, scale: 1, ease: "none", scrollTrigger: { trigger: "#dash", start: "top bottom", end: "top 40%", scrub: 1 } });

    /* markets tiles stagger */
    gsap.from(".tile", { y: 40, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.06, scrollTrigger: { trigger: "#tiles", start: "top 85%" } });

    /* light section: lift-in, rings drift */
    gsap.from("#services", { yPercent: 6, ease: "none", scrollTrigger: { trigger: "#services", start: "top bottom", end: "top 30%", scrub: true } });
    gsap.to("#ringsA", { rotate: 40, y: 300, ease: "none", scrollTrigger: { trigger: "#services", start: "top bottom", end: "bottom top", scrub: true } });
    gsap.to("#ringsB", { rotate: -30, x: 200, ease: "none", scrollTrigger: { trigger: "#process", start: "top bottom", end: "bottom top", scrub: true } });
    gsap.from(".svc", { y: 80, opacity: 0, duration: 1.2, ease: "power3.out", stagger: 0.1, scrollTrigger: { trigger: ".svc-top", start: "top 85%" } });
    gsap.utils.toArray<Element>(".svc .art").forEach((a) => gsap.fromTo(a, { clipPath: "inset(14% 14% 14% 14% round 10px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: a, start: "top 95%", end: "top 50%", scrub: true } }));

    /* sticky stacking rows */
    const rows = gsap.utils.toArray<Element>(".row");
    rows.forEach((r, i) => {
      const art = r.querySelector(".art");
      gsap.fromTo(art, { clipPath: "inset(10% 10% 10% 10% round 12px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: r, start: "top 90%", end: "top 30%", scrub: true } });
      if (i < rows.length - 1) gsap.to(r, { scale: 0.92, opacity: 0.45, ease: "none", scrollTrigger: { trigger: rows[i + 1], start: "top bottom", end: "top 120px", scrub: true } });
    });

    /* audiences + plans + steps */
    gsap.from(".acard", { y: 70, opacity: 0, duration: 1.2, ease: "power3.out", stagger: 0.1, scrollTrigger: { trigger: ".aud-grid", start: "top 85%" } });
    gsap.from(".stat", { y: 50, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: "#stats", start: "top 88%" } });
    gsap.from(".step", { y: 60, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.09, scrollTrigger: { trigger: "#steps", start: "top 85%" } });
    gsap.to("#prog", { scaleX: 1, ease: "none", scrollTrigger: { trigger: "#steps", start: "top 80%", end: "bottom 50%", scrub: true } });
    gsap.from(".plan", { y: 90, opacity: 0, duration: 1.2, ease: "power3.out", stagger: 0.12, scrollTrigger: { trigger: "#planGrid", start: "top 88%" } });
    gsap.from(".faq details", { y: 20, opacity: 0, duration: 0.8, ease: "power2.out", stagger: 0.06, scrollTrigger: { trigger: ".faq-grid", start: "top 80%" } });

    /* featured work: pinned horizontal track — cards travel right to left while scrolling */
    const mm = gsap.matchMedia();
    scope.add(() => mm.revert());
    mm.add("(min-width:761px)", () => {
      const track = document.getElementById("track")!;
      const dist = () => track.scrollWidth - innerWidth + Math.max(28, (innerWidth - 1384) / 2);
      gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: "#showcase", start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
      gsap.to("#scprog", { scaleX: 1, ease: "none", scrollTrigger: { trigger: "#showcase", start: "top top", end: () => "+=" + dist(), scrub: true } });
      gsap.utils.toArray<Element>(".scard .shot img").forEach((img) => gsap.fromTo(img, { xPercent: -5 }, { xPercent: 5, ease: "none", scrollTrigger: { trigger: "#showcase", start: "top top", end: () => "+=" + dist(), scrub: true } }));
    });
    gsap.from(".scard", { x: 160, opacity: 0, duration: 1.2, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: "#showcase", start: "top 70%" } });
    gsap.from(".cc", { y: 40, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: "#crow", start: "top 92%" } });
    gsap.fromTo(".giant", { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: ".giant", start: "top bottom", end: "bottom bottom", scrub: true } });

    choreography(1.1);
  });

  /* ===================== scroll-linked field choreography ===================== */
  // keyframes: state reached when anchor (section top + at*height + off*vh) reaches the top of viewport
  function choreography(scrub: number) {
    const K0: { el: string; at: number; off: number; s: Partial<FieldState> }[] = [
      { el: "#hero", at: 0, off: 0, s: { cx: 0, cy: 1.08, scale: 1.6, rx: -0.95, ry: 0, spin: 0, hole: 0.03, horn: 0, flare: 1, funnel: 0.55, wave: 1, lobe: 0.015, alpha: 1, hue: 0.45, gx: 0, gy: 0.95, gr: 1.1, gi: 0.55 } },
      { el: "#product", at: 0, off: -0.55, s: { cx: 0, cy: 1.2, scale: 1.55, rx: -0.62, ry: 0, spin: 0.6, funnel: 1.1, hole: 0.06, wave: 1.3, alpha: 0.95, hue: 0.25, gy: 1.1, gi: 0.4 } },
      { el: "#product", at: 0.6, off: -0.4, s: { cx: 0.9, cy: 0.2, scale: 1.5, rx: -0.2, ry: 0.9, spin: 1, horn: 0.55, funnel: 0.4, alpha: 0.85, hue: 0.15, gx: 1.2, gy: 0.1, gi: 0.25 } },
      { el: "#markets", at: 0, off: -0.35, s: { cx: 2.7, cy: -0.02, scale: 1.05, rx: 0.12, ry: 1.5, spin: 1.4, horn: 1, flare: 1, wave: 1.2, alpha: 1, hue: 0.08, gx: 2.2, gy: 0, gr: 0.9, gi: 0.35 } },
      { el: "#markets", at: 0.55, off: -0.5, s: { cx: 0.15, cy: -0.05, scale: 1.1, rx: 0.16, ry: 1.38, spin: 2.2, horn: 1, flare: 1.2, wave: 1.4, hue: 0.12, gx: 0.1, gy: -0.05, gi: 0.45 } },
      { el: "#markets", at: 1, off: -0.45, s: { cx: -2.6, cy: 0, scale: 1.1, ry: 1.25, spin: 3, horn: 1, alpha: 0.8, gx: -2, gi: 0.2 } },
      { el: "#who", at: 0, off: -0.6, s: { cx: 0, cy: 1.25, scale: 1.6, rx: -1.0, ry: 0, spin: 3.6, horn: 0, funnel: 0.6, wave: 1.1, hole: 0.03, lobe: 0.02, alpha: 1, hue: 0.3, gx: 0, gy: 1.05, gr: 1, gi: 0.5 } },
      { el: "#who", at: 0, off: 0.15, s: { cy: 0.95, scale: 1.4, rx: -0.95, spin: 4 } },
      { el: "#who", at: 0.55, off: -0.1, s: { cx: 0, cy: -0.15, scale: 0.2, rx: 0, spin: 5.5, hole: 0.15, wave: 0.6, lobe: 0.04, alpha: 1, hue: 0.35, gx: 0, gy: -0.15, gr: 0.75, gi: 1.05 } },
      { el: "#diff", at: 0, off: -0.15, s: { cy: 0.62, scale: 0.075, hole: 0.2, alpha: 1, gx: 0, gy: 0.62, gr: 0.3, gi: 0.55, hue: 0.4 } },
      { el: "#diff", at: 0.75, off: -0.3, s: { cy: 0.95, scale: 0.28, rx: -0.4, hole: 0.4, alpha: 0.45, gy: 0.95, gr: 0.5, gi: 0.3 } },
      { el: "#plans", at: 0, off: -0.25, s: { cx: 0, cy: 0.45, scale: 1.05, rx: 0.08, ry: 0, spin: 7, hole: 0.6, funnel: 0, wave: 0.25, lobe: 0.025, alpha: 1, hue: 0.22, gx: 0, gy: 0.45, gr: 0.8, gi: 0.45 } },
      { el: "#plans", at: 0.6, off: -0.4, s: { cy: 0.25, scale: 1.2, rx: 0.3, spin: 7.8, hole: 0.64, alpha: 0.85 } },
      { el: "#faq", at: 0.1, off: -0.3, s: { cx: -2.1, cy: 0.2, scale: 0.9, rx: 0.1, ry: 0.5, spin: 9, hole: 0.3, alpha: 0.45, hue: 0.5, gx: -2.2, gy: 0.2, gi: 0.25 } },
      { el: "#contact", at: 0, off: -0.35, s: { cx: 1.45, cy: 0.25, scale: 1.35, rx: 0, ry: -0.12, spin: 10, hole: 0.015, funnel: 0.15, wave: 1.3, lobe: 0.07, alpha: 1, hue: 0.55, gx: 1.45, gy: 0.25, gr: 1.1, gi: 0.6 } },
      { el: "#crow", at: 0, off: -0.6, s: { cx: 1.95, cy: 0.35, scale: 1.25, ry: -0.3, spin: 11.5, alpha: 0.9, gx: 2, gi: 0.45 } },
      { el: "#contact", at: 1, off: -1, s: { cx: 0, cy: -1.55, scale: 1.6, rx: 1.05, ry: 0, spin: 13, alpha: 0.5, hue: 0.5, gx: 0, gy: -1.2, gr: 1.2, gi: 0.4 } },
    ];
    const K: Keyframe[] = K0.map((k) => ({ ...k, el: document.querySelector(k.el)! }));
    buildChoreography(scope, S, K, scrub, false);
  }

  return () => scope.dispose();
}

export { ScrollTrigger };
