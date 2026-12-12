import type { FieldState } from "./field";
import { gsap, ScrollTrigger, onScrollTrigger } from "./gsap";
import { onLoad, type Scope } from "./scope";

export type Keyframe = { el: Element; at: number; off: number; s: Partial<FieldState> };

/**
 * Scroll-linked field choreography (shared by the homepage and inner pages).
 * Keyframe K[i] is reached when its anchor (element top + at*height + off*vh) reaches the viewport top.
 * `firstAtZero` reproduces the inner-page variant (pts[0]=0).
 */
export function buildChoreography(scope: Scope, S: FieldState, K: Keyframe[], scrub: number, firstAtZero: boolean) {
  if (!K.length) return;
  let tl: gsap.core.Timeline | null = null;
  let st: ScrollTrigger | null = null;
  const make = () => {
    if (st && tl) { st.kill(); tl.kill(); }
    const vh = innerHeight, max = Math.max(1, document.documentElement.scrollHeight - vh);
    const pts = K.map((k) => {
      const top = k.el.getBoundingClientRect().top + scrollY;
      return Math.min(max, Math.max(0, top + k.at * (k.el as HTMLElement).offsetHeight + k.off * vh));
    });
    if (firstAtZero) pts[0] = 0;
    for (let i = 1; i < pts.length; i++) if (pts[i] <= pts[i - 1]) pts[i] = Math.min(max, pts[i - 1] + 1);
    tl = gsap.timeline({ paused: true });
    tl.set(S, K[0].s, 0);
    for (let i = 1; i < K.length; i++) tl.to(S, { ...K[i].s, duration: Math.max(0.001, pts[i] - pts[i - 1]), ease: "sine.inOut" }, pts[i - 1]);
    if (tl.duration() < max) tl.to({}, { duration: max - tl.duration() });
    st = ScrollTrigger.create({ start: 0, end: max, animation: tl, scrub: scrub || true });
  };
  make();
  scope.add(() => { st?.kill(); tl?.kill(); });
  let rt: ReturnType<typeof setTimeout> | undefined;
  scope.on(window, "resize", () => {
    scope.clearTimeout(rt);
    rt = scope.timeout(() => { make(); ScrollTrigger.refresh(); }, 250);
  });
  let busy = false;
  onScrollTrigger(scope, "refresh", () => { if (busy) return; busy = true; make(); busy = false; });
  onLoad(scope, () => ScrollTrigger.refresh());
}
