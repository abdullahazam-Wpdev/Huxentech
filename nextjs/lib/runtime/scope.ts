/**
 * Disposable scope for the ported vanilla-JS runtimes.
 *
 * The original site ran its scripts once per full page load. In React they run inside useEffect, which
 * must be able to undo everything (Strict Mode double-invokes effects in development, Fast Refresh
 * re-runs them). Every listener, frame loop, timer, observer, GSAP context and injected node is
 * registered here, and dispose() reverts it all.
 */
export type Dispose = () => void;

export class Scope {
  private readonly ac = new AbortController();
  private readonly disposers: Dispose[] = [];
  private readonly rafs = new Set<number>();
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private readonly intervals = new Set<ReturnType<typeof setInterval>>();
  alive = true;

  /** addEventListener that is removed on dispose. */
  on<K extends keyof WindowEventMap>(t: Window, type: K, fn: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions): void;
  on<K extends keyof DocumentEventMap>(t: Document, type: K, fn: (e: DocumentEventMap[K]) => void, opts?: AddEventListenerOptions): void;
  on<K extends keyof HTMLElementEventMap>(t: Element, type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions): void;
  on(t: EventTarget, type: string, fn: (e: Event) => void, opts?: AddEventListenerOptions): void;
  on(t: EventTarget, type: string, fn: (e: never) => void, opts: AddEventListenerOptions = {}): void {
    t.addEventListener(type, fn as EventListener, { ...opts, signal: this.ac.signal });
  }

  raf(fn: FrameRequestCallback): void {
    if (!this.alive) return;
    const id = requestAnimationFrame((t) => {
      this.rafs.delete(id);
      if (this.alive) fn(t);
    });
    this.rafs.add(id);
  }

  timeout(fn: () => void, ms?: number): ReturnType<typeof setTimeout> {
    const id = setTimeout(() => {
      this.timers.delete(id);
      if (this.alive) fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  clearTimeout(id: ReturnType<typeof setTimeout> | undefined): void {
    if (id === undefined) return;
    clearTimeout(id);
    this.timers.delete(id);
  }

  interval(fn: () => void, ms?: number): ReturnType<typeof setInterval> {
    const id = setInterval(fn, ms);
    this.intervals.add(id);
    return id;
  }

  clearInterval(id: ReturnType<typeof setInterval>): void {
    clearInterval(id);
    this.intervals.delete(id);
  }

  /** Register an observer (IntersectionObserver, ResizeObserver, ...) to disconnect on dispose. */
  observe<T extends { disconnect(): void }>(o: T): T {
    this.disposers.push(() => o.disconnect());
    return o;
  }

  /** Register any cleanup function. */
  add(fn: Dispose): void {
    this.disposers.push(fn);
  }

  dispose(): void {
    if (!this.alive) return;
    this.alive = false;
    this.ac.abort();
    this.rafs.forEach(cancelAnimationFrame);
    this.timers.forEach(clearTimeout);
    this.intervals.forEach(clearInterval);
    for (let i = this.disposers.length - 1; i >= 0; i--) {
      try {
        this.disposers[i]();
      } catch (err) {
        console.error(err);
      }
    }
    this.disposers.length = 0;
  }
}

export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/** Run fn once the window "load" event has fired (immediately if it already has). */
export function onLoad(scope: Scope, fn: () => void): void {
  if (document.readyState === "complete") scope.raf(() => fn());
  else scope.on(window, "load", fn);
}

/**
 * Split heading text nodes into masked words (<span class="w"><span>word</span></span>), exactly as the
 * original runtime did. Idempotent, and the original child nodes are restored on dispose.
 */
export function splitWords(scope: Scope, h: Element): void {
  if (h.hasAttribute("data-split-done")) return;
  const original = [...h.childNodes].map((n) => n.cloneNode(true));
  const wrap = (node: Node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        (n.textContent || "").split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) f.appendChild(document.createTextNode(w));
          else {
            const o = document.createElement("span");
            o.className = "w";
            const i = document.createElement("span");
            i.textContent = w;
            o.appendChild(i);
            f.appendChild(o);
          }
        });
        (n as ChildNode).replaceWith(f);
      } else if (n.nodeType === 1 && (n as Element).tagName !== "BR") wrap(n);
    });
  };
  wrap(h);
  h.setAttribute("data-split-done", "");
  scope.add(() => {
    h.replaceChildren(...original);
    h.removeAttribute("data-split-done");
  });
}
