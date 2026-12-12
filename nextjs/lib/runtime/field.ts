/**
 * WebGL concentric-dash field (with Canvas 2D fallback).
 * Ported 1:1 from the original homepage inline script / assets/v2/pages.js ("field engine").
 * Shaders, geometry, constants and maths are unchanged.
 */
import type { Scope } from "./scope";

export type FieldState = {
  cx: number; cy: number; scale: number; rx: number; ry: number; spin: number; hole: number; horn: number;
  flare: number; funnel: number; wave: number; lobe: number; alpha: number; hue: number; dash: number;
  gx: number; gy: number; gr: number; gi: number;
};

export interface Field {
  fit(): number;
  /** screen position (px) of field centre */
  centre(): [number, number];
  glow(): [number, number, number, number];
  draw(t: number): void;
}

const VS = `
  attribute vec3 aP; // r, theta, seed
  uniform vec2 uRes; uniform float uTime,uDpr;
  uniform float uCx,uCy,uScale,uRx,uRy,uSpin,uHole,uHorn,uFlare,uFunnel,uWave,uLobe,uAlpha,uDash,uFit;
  varying vec2 vT; varying float vB, vS, vSeed;
  vec3 shape(float r,float th){
    float t=uTime;
    float rd = uHole + r*(1.0-uHole);
    rd *= 1.0 + uLobe*sin(th*12.0 + t*.5 + r*3.0)*(.4+r);
    float ad = -uFunnel*pow(1.0-r,2.2) + uWave*.028*sin(r*24.0 - t*1.4 + sin(th*2.0+t*.2)*.35);
    float ah = (r-.5)*3.4;
    float rh = .34 + uFlare*.95*pow(1.0-r,2.6) + .05*sin(ah*3.0 - t*1.2);
    rh *= 1.0 + uWave*.05*sin(th*2.0 + ah*5.0 - t*1.8);
    float rad = mix(rd, rh, uHorn);
    float ax  = mix(ad, ah, uHorn);
    float a = th + uSpin + t*.04;
    return vec3(cos(a)*rad, sin(a)*rad, ax);
  }
  vec3 world(vec3 p){
    float cx=cos(uRx), sx=sin(uRx), cy=cos(uRy), sy=sin(uRy);
    p = vec3(p.x, p.y*cx - p.z*sx, p.y*sx + p.z*cx);
    p = vec3(p.x*cy + p.z*sy, p.y, -p.x*sy + p.z*cy);
    return p*uScale*uFit;
  }
  vec2 proj(vec3 w, out float persp){
    float D=3.6; persp = D/max(D - w.z, .6);
    vec2 q = w.xy*persp + vec2(uCx*uFit, uCy);
    return q / vec2(uRes.x/uRes.y, 1.0);
  }
  void main(){
    float r=aP.x, th=aP.y; vSeed=aP.z;
    vec3 w0 = world(shape(r,th));
    vec3 w1 = world(shape(r,th+.012));
    float p0,p1; vec2 s0=proj(w0,p0), s1=proj(w1,p1);
    vec2 d = (s1-s0)*uRes; float L=length(d);
    vT = L>1e-5 ? d/L : vec2(1.,0.);
    gl_Position = vec4(s0,0.,1.);
    float sz = uDash*uDpr*(6.0+3.0*aP.z)*clamp(p0,.5,2.2)*mix(1.0,1.15,uHorn);
    gl_PointSize = sz; vS = sz;
    float depth = clamp(.7 + w0.z*.3, .3, 1.25);
    float edge = smoothstep(1.0,.82,r)*mix(smoothstep(.0,.12,r),1.0,uHorn);
    vB = min(1.0,1.3*depth*edge*uAlpha*(.78+.22*sin(uTime*1.7+aP.z*40.0)));
  }`;
const FS = `
  precision mediump float;
  varying vec2 vT; varying float vB,vS,vSeed; uniform float uHue;
  void main(){
    vec2 c = gl_PointCoord-.5; c.y=-c.y;
    vec2 n = vec2(-vT.y,vT.x);
    float al = dot(c,vT), ac = dot(c,n);
    float w = max(.1, 1.3/vS); float l=.44;
    float d = length(vec2(max(abs(al)-(l-w),0.), ac)) - w;
    float a = 1.0 - smoothstep(-.6/vS, .6/vS, d);
    if(a<.01) discard;
    vec3 base = mix(vec3(.18,.32,1.0), vec3(.52,.34,1.0), uHue);
    vec3 hi = mix(vec3(.72,.82,1.0), vec3(.86,.78,1.0), uHue);
    vec3 col = mix(base, hi, clamp(vB*.9 + vSeed*.25 - .25,0.,1.));
    gl_FragColor = vec4(col*1.15, a*clamp(vB,0.,1.));
  }`;
const GVS = `attribute vec2 p; varying vec2 v; void main(){v=p; gl_Position=vec4(p,0.,1.);}`;
const GFS = `precision mediump float; varying vec2 v; uniform vec2 uRes; uniform vec3 uG; uniform float uGi,uHue,uT;
  void main(){ vec2 q=v*vec2(uRes.x/uRes.y,1.); vec2 g=uG.xy;
    float d=length(q-g)/uG.z; float a=exp(-d*d*2.2)*uGi;
    float core=exp(-d*d*40.)*uGi*.55;
    vec3 c=mix(vec3(.22,.33,1.),vec3(.5,.32,1.),uHue);
    gl_FragColor=vec4(c*a*.9 + vec3(.8,.85,1.)*core, 1.);}`;

/** Initial live state, tweened by scroll. */
export const initialState = (): FieldState => ({
  cx: 0, cy: 1.05, scale: 1.55, rx: -1.05, ry: 0, spin: 0, hole: 0.03, horn: 0, flare: 1, funnel: 0.55, wave: 1, lobe: 0.015,
  alpha: 1, hue: 0.45, dash: 1, gx: 0, gy: 0.95, gr: 1.1, gi: 0.55,
});

export function createField(scope: Scope, cv: HTMLCanvasElement, S: FieldState, MOBILE: boolean): Field {
  const gl = cv.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: false });
  // geometry: concentric rings of dashes (shared by WebGL + 2D fallback)
  const DATA: number[] = [];
  {
    const RINGS = MOBILE ? 40 : gl ? 62 : 52;
    for (let k = 0; k < RINGS; k++) {
      const r = (k + 0.5) / RINGS,
        n = Math.floor(54 + r * (MOBILE ? 230 : gl ? 340 : 280)),
        off = Math.random() * 6.283;
      for (let i = 0; i < n; i++) DATA.push(r, off + (i / n) * 6.2832 + (Math.random() - 0.5) * 0.012, Math.random());
    }
  }
  let mx = 0, my = 0, smx = 0, smy = 0;
  scope.on(window, "pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

  if (gl) {
    const sh = (t: number, s: string) => {
      const o = gl.createShader(t)!;
      gl.shaderSource(o, s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o));
      return o;
    };
    const prog = (v: string, f: string) => {
      const p = gl.createProgram()!;
      gl.attachShader(p, sh(gl.VERTEX_SHADER, v));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f));
      gl.linkProgram(p);
      return p;
    };
    const P = prog(VS, FS), G = prog(GVS, GFS);
    const COUNT = DATA.length / 3;
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(DATA), gl.STATIC_DRAW);
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const U: Record<string, WebGLUniformLocation | null> = {};
    ["uRes", "uTime", "uDpr", "uCx", "uCy", "uScale", "uRx", "uRy", "uSpin", "uHole", "uHorn", "uFlare", "uFunnel", "uWave", "uLobe", "uAlpha", "uDash", "uFit", "uHue"].forEach((n) => (U[n] = gl.getUniformLocation(P, n)));
    const GU: Record<string, WebGLUniformLocation | null> = {};
    ["uRes", "uG", "uGi", "uHue", "uT"].forEach((n) => (GU[n] = gl.getUniformLocation(G, n)));
    const aP = gl.getAttribLocation(P, "aP"), ap = gl.getAttribLocation(G, "p");
    let W = 0, H = 0, dpr = 1;
    const resize = () => { dpr = Math.min(devicePixelRatio || 1, MOBILE ? 1.25 : 1.5); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height); };
    resize();
    scope.on(window, "resize", resize);
    scope.add(() => {
      gl.deleteBuffer(vb); gl.deleteBuffer(qb); gl.deleteProgram(P); gl.deleteProgram(G);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    });
    return {
      fit() { const a = W / H; return a >= 1.45 ? 1 : Math.max(0.5, a / 1.45); },
      centre() { const f = this.fit(); return [W / 2 + S.cx * f * (H / 2), H / 2 - S.cy * (H / 2)]; },
      glow() { return [W / 2 + S.gx * (H / 2), H / 2 - S.gy * (H / 2), S.gr * (H / 2), S.gi]; },
      draw(t) {
        smx += (mx - smx) * 0.04; smy += (my - smy) * 0.04;
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        // glow pass
        if (S.gi > 0.01) {
          gl.useProgram(G); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
          gl.uniform2f(GU.uRes, W, H); gl.uniform3f(GU.uG, S.gx, S.gy, S.gr); gl.uniform1f(GU.uGi, S.gi); gl.uniform1f(GU.uHue, S.hue); gl.uniform1f(GU.uT, t);
          gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(ap);
        }
        if (S.alpha < 0.01) return;
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
        gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uTime, t); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uFit, this.fit());
        gl.uniform1f(U.uCx, S.cx + smx * 0.12); gl.uniform1f(U.uCy, S.cy - smy * 0.08); gl.uniform1f(U.uScale, S.scale);
        gl.uniform1f(U.uRx, S.rx + smy * 0.08); gl.uniform1f(U.uRy, S.ry + smx * 0.1); gl.uniform1f(U.uSpin, S.spin);
        gl.uniform1f(U.uHole, S.hole); gl.uniform1f(U.uHorn, S.horn); gl.uniform1f(U.uFlare, S.flare); gl.uniform1f(U.uFunnel, S.funnel);
        gl.uniform1f(U.uWave, S.wave); gl.uniform1f(U.uLobe, S.lobe); gl.uniform1f(U.uAlpha, S.alpha); gl.uniform1f(U.uDash, S.dash * (MOBILE ? 0.8 : 1)); gl.uniform1f(U.uHue, S.hue);
        gl.drawArrays(gl.POINTS, 0, COUNT);
      },
    };
  }

  /* ---- Canvas 2D fallback: same geometry & choreography, CPU-projected ---- */
  const c2 = cv.getContext("2d")!;
  let W = 0, H = 0;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const resize = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; };
  resize();
  scope.on(window, "resize", resize);
  const N = DATA.length / 3, B = 6, paths: number[][] = Array.from({ length: B }, () => []);
  const sin = Math.sin, cos = Math.cos, pow = Math.pow;
  const shape = (r: number, th: number, t: number, o: number[]) => {
    let rd = S.hole + r * (1 - S.hole); rd *= 1 + S.lobe * sin(th * 12 + t * 0.5 + r * 3) * (0.4 + r);
    const ad = -S.funnel * pow(1 - r, 2.2) + S.wave * 0.028 * sin(r * 24 - t * 1.4 + sin(th * 2 + t * 0.2) * 0.35);
    const ah = (r - 0.5) * 3.4; let rh = 0.34 + S.flare * 0.95 * pow(1 - r, 2.6) + 0.05 * sin(ah * 3 - t * 1.2);
    rh *= 1 + S.wave * 0.05 * sin(th * 2 + ah * 5 - t * 1.8);
    const h = S.horn, rad = rd + (rh - rd) * h, ax = ad + (ah - ad) * h, a = th + S.spin + t * 0.04;
    o[0] = cos(a) * rad; o[1] = sin(a) * rad; o[2] = ax;
  };
  const A = [0, 0, 0], Bv = [0, 0, 0];
  return {
    fit() { const a = W / H; return a >= 1.45 ? 1 : Math.max(0.5, a / 1.45); },
    centre() { const f = this.fit(); return [W / 2 + S.cx * f * (H / 2), H / 2 - S.cy * (H / 2)]; },
    glow() { return [W / 2 + S.gx * (H / 2), H / 2 - S.gy * (H / 2), S.gr * (H / 2), S.gi]; },
    draw(t) {
      smx += (mx - smx) * 0.04; smy += (my - smy) * 0.04;
      c2.setTransform(dpr, 0, 0, dpr, 0, 0); c2.clearRect(0, 0, W, H); c2.globalCompositeOperation = "lighter";
      const hue = S.hue, base = [(46 + 87 * hue) | 0, (82 - 5 * hue) | 0, 255], hi = [(184 + 35 * hue) | 0, (209 - 10 * hue) | 0, 255];
      if (S.gi > 0.01) {
        const [gx, gy, gr] = this.glow(); const g = c2.createRadialGradient(gx, gy, 0, gx, gy, gr * 1.3);
        g.addColorStop(0, `rgba(${hi},${0.55 * S.gi})`); g.addColorStop(0.08, `rgba(${base},${0.6 * S.gi})`); g.addColorStop(0.5, `rgba(${base},${0.16 * S.gi})`); g.addColorStop(1, "rgba(0,0,0,0)");
        c2.fillStyle = g; c2.fillRect(0, 0, W, H);
      }
      if (S.alpha < 0.01) return;
      const f = this.fit(), sc = S.scale * f, rx = S.rx + smy * 0.08, ry = S.ry + smx * 0.1, cX = cos(rx), sX = sin(rx), cY = cos(ry), sY = sin(ry);
      const ox = (S.cx + smx * 0.12) * f, oy = S.cy - smy * 0.08, hh = H / 2, D = 3.6;
      const P = (p: number[], o: number[]) => {
        let y = p[1] * cX - p[2] * sX, z = p[1] * sX + p[2] * cX; let x = p[0] * cY + z * sY; z = (-p[0] * sY + z * cY) * sc; x *= sc; y *= sc;
        const ps = D / Math.max(D - z, 0.6); o[0] = W / 2 + (x * ps + ox) * hh; o[1] = hh - (y * ps + oy) * hh; o[2] = z; o[3] = ps;
      };
      const q0 = [0, 0, 0, 0], q1 = [0, 0, 0, 0];
      for (const p of paths) p.length = 0;
      for (let i = 0; i < N; i++) {
        const r = DATA[i * 3], th = DATA[i * 3 + 1], sd = DATA[i * 3 + 2];
        shape(r, th, t, A); P(A, q0);
        if (q0[0] < -20 || q0[0] > W + 20 || q0[1] < -20 || q0[1] > H + 20) continue;
        shape(r, th + 0.012, t, Bv); P(Bv, q1);
        let dx = q1[0] - q0[0], dy = q1[1] - q0[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
        const depth = Math.min(1.25, Math.max(0.3, 0.7 + q0[2] * 0.3));
        const e1 = Math.min(1, Math.max(0, (1 - r) / 0.18)), e0 = Math.min(1, r / 0.12), edge = e1 * (e0 + (1 - e0) * S.horn);
        const b = Math.min(1, 1.3 * depth * edge * S.alpha * (0.78 + 0.22 * sin(t * 1.7 + sd * 40)));
        if (b < 0.04) continue;
        const len = (2.3 + 1.4 * sd) * Math.min(2.2, Math.max(0.5, q0[3])) * (1 + 0.15 * S.horn) * S.dash * (MOBILE ? 0.8 : 1);
        const k = Math.min(B - 1, (b * B) | 0);
        paths[k].push(q0[0] - dx * len, q0[1] - dy * len, q0[0] + dx * len, q0[1] + dy * len);
      }
      c2.lineCap = "round"; c2.lineWidth = MOBILE ? 1.6 : 2.3;
      for (let k = 0; k < B; k++) {
        const a = paths[k]; if (!a.length) continue; const m = (k + 0.5) / B;
        c2.strokeStyle = `rgba(${base.map((v, j) => (v + (hi[j] - v) * Math.min(1, m * 0.9)) | 0)},${Math.min(1, m * 1.05)})`;
        c2.beginPath(); for (let j = 0; j < a.length; j += 4) { c2.moveTo(a[j], a[j + 1]); c2.lineTo(a[j + 2], a[j + 3]); } c2.stroke();
      }
    },
  };
}

/** Banner/hero dust particles (2D canvas). `count` and `vyRange`/`halo` match each original variant. */
export function createDust(scope: Scope, dc: HTMLCanvasElement, opts: { count: number; vy: number; halo: boolean }): () => void {
  const dx = dc.getContext("2d")!;
  type P = { x: number; y: number; z: number; vx: number; vy: number };
  let parts: P[] = [];
  const dres = () => {
    const r = dc.getBoundingClientRect(); dc.width = r.width; dc.height = r.height;
    parts = Array.from({ length: opts.count }, () => ({ x: Math.random() * dc.width, y: Math.random() * dc.height, z: Math.random(), vx: (Math.random() - 0.5) * 0.12, vy: -0.05 - Math.random() * opts.vy }));
  };
  dres();
  scope.on(window, "resize", dres);
  return () => {
    dx.clearRect(0, 0, dc.width, dc.height); const L = parts.length;
    for (const p of parts) { p.x += p.vx; p.y += p.vy * (0.5 + p.z); if (p.y < -5) { p.y = dc.height + 5; p.x = Math.random() * dc.width; } if (p.x < -5) p.x = dc.width + 5; if (p.x > dc.width + 5) p.x = -5; }
    dx.lineWidth = 0.7; const LB: number[][] = [[], [], []];
    for (let i = 0; i < L; i++) { const a = parts[i]; if (a.z < 0.45) continue; for (let j = i + 1; j < L; j++) { const b = parts[j]; if (b.z < 0.45) continue; const ddx = a.x - b.x, ddy = a.y - b.y, d = ddx * ddx + ddy * ddy; if (d < 15000) LB[Math.min(2, ((1 - d / 15000) * 3) | 0)].push(a.x, a.y, b.x, b.y); } }
    LB.forEach((l, k) => { if (!l.length) return; dx.strokeStyle = `rgba(171,150,255,${((k + 0.5) / 3) * 0.28})`; dx.beginPath(); for (let n = 0; n < l.length; n += 4) { dx.moveTo(l[n], l[n + 1]); dx.lineTo(l[n + 2], l[n + 3]); } dx.stroke(); });
    for (const p of parts) {
      const a = 0.15 + 0.6 * p.z * (1 - (p.y / dc.height) * 0.6);
      dx.fillStyle = `rgba(${(190 + p.z * 60) | 0},${(180 + p.z * 60) | 0},255,${a})`; dx.beginPath(); dx.arc(p.x, p.y, 0.5 + p.z * 1.5, 0, 7); dx.fill();
      if (opts.halo && p.z > 0.9) { dx.fillStyle = `rgba(171,150,255,${a * 0.25})`; dx.beginPath(); dx.arc(p.x, p.y, 5, 0, 7); dx.fill(); }
    }
  };
}
