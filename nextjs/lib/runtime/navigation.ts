/** Mega-menu behaviour. Port of /assets/navigation.js (used on every page). */
import { Scope } from "./scope";

export function initNavigation(): () => void {
  const scope = new Scope();
  const drops = [...document.querySelectorAll<HTMLDetailsElement>(".mega-drop")];
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  let timer: ReturnType<typeof setTimeout> | undefined;
  const setPanelTop = () => {
    if (!drops.some((drop) => drop.open)) return;
    const header = document.querySelector(".inner-header,header.nav");
    if (header) document.documentElement.style.setProperty("--mega-top", `${header.getBoundingClientRect().bottom}px`);
  };
  scope.on(window, "resize", setPanelTop, { passive: true });
  scope.on(window, "scroll", setPanelTop, { passive: true });
  setPanelTop();
  scope.add(() => document.documentElement.style.removeProperty("--mega-top"));
  const close = (except?: HTMLDetailsElement) => drops.forEach((d) => { if (d !== except) d.open = false; });
  drops.forEach((drop) => {
    const trigger = drop.querySelector("summary")!;
    scope.on(drop, "toggle", () => { if (drop.open) { setPanelTop(); close(drop); } });
    scope.on(drop, "pointerenter", () => { if (!fine.matches) return; scope.clearTimeout(timer); close(drop); drop.open = true; });
    scope.on(drop, "pointerleave", () => { if (!fine.matches) return; timer = scope.timeout(() => { if (!drop.contains(document.activeElement)) drop.open = false; }, 160); });
    scope.on(trigger, "focus", () => scope.clearTimeout(timer));
    scope.on(drop, "focusout", (e) => { if (!drop.contains(e.relatedTarget as Node | null) && !drop.matches(":hover")) drop.open = false; });
  });
  scope.on(document, "keydown", (e) => {
    if (e.key === "Escape") { const active = drops.find((d) => d.open); if (active) { active.open = false; active.querySelector("summary")!.focus(); } }
  });
  scope.on(document, "click", (e) => { if (!(e.target as Element).closest(".mega-drop")) close(); });
  return () => scope.dispose();
}

/** Homepage-only snippet (original trailing inline <script>): one .nav-dropdown open at a time. */
export function initNavDropdowns(): () => void {
  const scope = new Scope();
  const items = [...document.querySelectorAll<HTMLDetailsElement>(".nav-dropdown")];
  items.forEach((item) => scope.on(item, "toggle", () => { if (item.open) items.forEach((other) => { if (other !== item) other.open = false; }); }));
  scope.on(document, "keydown", (e) => { if (e.key === "Escape") items.forEach((item) => (item.open = false)); });
  return () => scope.dispose();
}
