import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import type { Scope } from "./scope";

declare global {
  interface Window {
    gsap?: typeof gsap;
    ScrollTrigger?: typeof ScrollTrigger;
  }
}

let registered = false;
/** Same versions the original loaded from the CDN (gsap 3.12.5, lenis 1.1.13), now bundled. */
export function setupGsap() {
  if (!registered) {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
  // The original exposed these as globals (UMD builds); keep that for parity with existing tooling.
  window.gsap = gsap;
  window.ScrollTrigger = ScrollTrigger;
  return { gsap, ScrollTrigger };
}

/** Lenis smooth scroll wired to ScrollTrigger exactly like the original; fully undone on dispose. */
export function setupLenis(scope: Scope, opts: ConstructorParameters<typeof Lenis>[0]) {
  const lenis = new Lenis(opts);
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (t: number) => lenis.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  scope.add(() => {
    gsap.ticker.remove(tick);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
  });
  return lenis;
}

/** ScrollTrigger global listener removed on dispose. */
export function onScrollTrigger(scope: Scope, type: "refresh" | "refreshInit" | "scrollStart" | "scrollEnd", fn: () => void) {
  ScrollTrigger.addEventListener(type, fn);
  scope.add(() => ScrollTrigger.removeEventListener(type, fn));
}

export { gsap, ScrollTrigger };
