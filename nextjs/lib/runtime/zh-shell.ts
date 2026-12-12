/** Chinese inner pages: ports of /assets/inner-shell.js and /assets/site.js. */
import { Scope } from "./scope";
import { initLeadForms } from "./lead-form";

export function initZhShell(): () => void {
  const scope = new Scope();
  const zh = () => document.documentElement.lang.startsWith("zh");

  /* inner-shell.js: mobile menu */
  (() => {
    const header = document.querySelector(".inner-header"), button = document.querySelector(".inner-menu");
    if (!header || !button) return;
    const close = () => { header.classList.remove("open"); button.setAttribute("aria-expanded", "false"); button.setAttribute("aria-label", zh() ? "打开菜单" : "Open menu"); };
    scope.on(button, "click", () => {
      const open = header.classList.toggle("open");
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", zh() ? (open ? "关闭菜单" : "打开菜单") : open ? "Close menu" : "Open menu");
    });
    header.querySelectorAll(".navbar a").forEach((a) => scope.on(a, "click", close));
    scope.on(document, "keydown", (e) => { if (e.key === "Escape") close(); });
  })();

  /* inner-shell.js: keep the homepage's compact navigation behaviour across the site */
  (() => {
    const header = document.querySelector(".inner-header"); if (!header) return;
    const update = () => { const y = window.scrollY; header.classList.toggle("scrolled", y > 30); document.body.classList.toggle("hidebar", y > 80); };
    scope.on(window, "scroll", update, { passive: true }); update();
    scope.add(() => document.body.classList.remove("hidebar"));
  })();

  /* inner-shell.js: content remains visible if JavaScript or motion is unavailable */
  (() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const targets = document.querySelectorAll(".inner-page main .section h2, .inner-page main .service-card, .inner-page main .project-grid article, .inner-page main .insight-aside");
    const observer = scope.observe(new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.animate([{ opacity: 0.65, transform: "translateY(18px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 650, easing: "cubic-bezier(.16,1,.3,1)" });
      observer.unobserve(entry.target);
    }), { threshold: 0.12 }));
    targets.forEach((el) => observer.observe(el));
  })();

  /* site.js */
  (() => {
    const head = document.querySelector(".site-head"), toggle = document.querySelector(".mobile-toggle");
    if (toggle) scope.on(toggle, "click", () => {
      const open = head!.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? (zh() ? "关闭" : "Close") : zh() ? "菜单" : "Menu";
    });
    const items = [...document.querySelectorAll<HTMLDetailsElement>(".site-nav details")];
    items.forEach((item) => scope.on(item, "toggle", () => { if (item.open) items.forEach((other) => { if (other !== item) other.open = false; }); }));
    scope.on(document, "keydown", (event) => {
      if (event.key === "Escape") {
        items.forEach((item) => (item.open = false));
        if (head) head.classList.remove("open");
        if (toggle) { toggle.setAttribute("aria-expanded", "false"); toggle.textContent = zh() ? "菜单" : "Menu"; }
      }
    });
  })();
  return () => scope.dispose();
}

/** Port of /assets/results.js (results carousels + metric count-up). */
export function initResults(): () => void {
  const scope = new Scope();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  document.querySelectorAll(".results-carousel").forEach((carousel) => {
    const track = carousel.querySelector(".results-grid")!;
    carousel.querySelectorAll("[data-results-prev],[data-results-next]").forEach((button) => scope.on(button, "click", () => {
      const card = track.querySelector(".result-card")!;
      track.scrollBy({ left: (card.getBoundingClientRect().width + 14) * (button.hasAttribute("data-results-next") ? 1 : -1), behavior: reduced.matches ? "auto" : "smooth" });
    }));
  });
  if (reduced.matches || !("IntersectionObserver" in window)) return () => scope.dispose();
  const observer = scope.observe(new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const el = entry.target, original = el.textContent || "", match = original.match(/^(~?)([\d,.]+)(k?)$/i);
    observer.unobserve(el);
    if (!match) return;
    scope.add(() => { el.textContent = original; });
    const number = Number(match[2].replace(/,/g, "")), decimals = (match[2].split(".")[1] || "").length, start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 850, 1), value = number * (1 - Math.pow(1 - progress, 3));
      el.textContent = progress === 1 ? original : match[1] + value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + match[3];
      if (progress < 1) scope.raf(tick);
    };
    scope.raf(tick);
  }), { threshold: 0.6 }));
  document.querySelectorAll(".result-metric strong").forEach((el) => observer.observe(el));
  return () => scope.dispose();
}

/** Port of /assets/contact-form.js: lead forms (contact + free audit) with real submission. */
export function initContactForm(): () => void {
  const scope = new Scope();
  initLeadForms(scope, [...document.querySelectorAll<HTMLFormElement>(".contact-form")]);
  return () => scope.dispose();
}
