// KIT · PAINTED WOOD (3D-skill-shorts procedural wood & stone materials).
// Stylized, non-photorealistic wood: each plank uses a clean, nearly flat base color with subtle plank-to-plank variation,
// a few long soft grain lines, crisp dark seams, a lighter painted top bevel, dot nails, and occasional simple knots.
// No dirt overlays or fine photographic noise. Everything is drawn deterministically on a canvas from `semilla`.
//   const m = maderaPintada({ base: "#d9a768", ancho: 0.22, metros: 1.8 });               // honey deck (box projection)
//   const m = maderaPintada({ base: "#a8703c", ancho: 0.1, vertical: true, caja: false }); // barrel staves (UV repeat)
//   const h = metalPintado("#6b7686");                                                     // smooth blue-grey iron, soft sheen
// Relief: seam-only bumpMap derived from the same canvas drawing (no photo normal maps). Shares box projection with materialPBR.
import * as THREE from "three";

export type OpcMadera = {
  /** base plank color (sRGB) */ base: string;
  /** plank width in meters */ ancho?: number;
  /** plank length between end joints in meters (0 = no end joints) */ largo?: number;
  /** tile size in meters (snapped to fit a whole number of planks) */ metros?: number;
  /** grain strokes per plank (0 = smooth; 1 ≈ 3 strokes) */ veta?: number;
  /** hue/value variation between planks (0–0.2) */ variacion?: number;
  /** seam color (default: heavily darkened base) */ junta?: string;
  /** seam thickness in meters */ juntaAncho?: number;
  /** painted top-edge highlight intensity (0–0.4) */ canto?: number;
  /** draw nails at end joints */ clavos?: boolean;
  /** wood knots per tile */ nudos?: number;
  /** orient planks along V instead of U */ vertical?: boolean;
  /** false: use mesh UVs in repeat space instead of box projection */ caja?: boolean;
  rugo?: number; /** seam bump intensity */ relieve?: number; semilla?: number; px?: number;
};

const rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const hex = (c: THREE.Color) => `#${c.getHexString()}`;
const cache = new Map<string, { col: THREE.CanvasTexture; bump: THREE.CanvasTexture; metros: number }>();

/** Draws one tile with planks along X. Returns color and bump textures (white = plank, black = seam). */
export const texMadera = (o: OpcMadera) => {
  const clave = JSON.stringify({ ...o, caja: 0, rugo: 0, relieve: 0 }); const ya = cache.get(clave); if (ya) return ya;
  const W = o.px ?? 1024, M0 = o.metros ?? 2, n = Math.max(1, Math.round(M0 / (o.ancho ?? 0.2))), M = M0, a = W / n, ppm = W / M;
  const R = rnd(((o.semilla ?? 7) * 7919) % 2147483646 || 1);
  const c = document.createElement("canvas"); c.width = c.height = W; const g = c.getContext("2d")!;
  const b = document.createElement("canvas"); b.width = b.height = W; const gb = b.getContext("2d")!;
  gb.fillStyle = "#fff"; gb.fillRect(0, 0, W, W);
  const base = new THREE.Color(o.base), jun = o.junta ? new THREE.Color(o.junta) : base.clone().multiplyScalar(0.26);
  const var_ = o.variacion ?? 0.07, jA = Math.max(2, (o.juntaAncho ?? 0.012) * ppm), canto = o.canto ?? 0.18, veta = o.veta ?? 1;
  const hsl = { h: 0, s: 0, l: 0 }; base.getHSL(hsl);
  // Planks span across Y; end joints span across X and are staggered per row. Everything wraps cleanly (drawn at x, x±W).
  const largo = (o.largo ?? 2.4) * ppm;
  const tramo = (x0: number, x1: number, y0: number, f: (x0: number, x1: number) => void) => { void y0; f(x0, x1); f(x0 - W, x1 - W); f(x0 + W, x1 + W); };
  for (let i = 0; i < n; i++) {
    const y0 = i * a, cortes: number[] = [];
    // End joints: integer count per tile for seamless wrapping, with slight jitter
    const m = largo > 0 ? Math.max(1, Math.round(W / largo)) : 0, off = R() * (W / Math.max(1, m));
    if (m) { for (let j = 0; j < m; j++) cortes.push(off + (j + (R() - 0.5) * 0.3) * (W / m)); cortes.push(cortes[0] + W); }
    else cortes.push(0, W);
    for (let k = 0; k < cortes.length - 1; k++) {
      const x0 = cortes[k], x1 = cortes[k + 1];
      const cl = base.clone().setHSL(hsl.h + (R() - 0.5) * 0.015, hsl.s * (0.92 + 0.12 * R()), Math.min(0.92, hsl.l * (1 + (R() - 0.5) * 2 * var_)));
      tramo(x0, x1, y0, (u0, u1) => {
        // Nearly flat plank body with a very subtle painted gradient along its length
        const gr = g.createLinearGradient(u0, 0, u1, 0); gr.addColorStop(0, hex(cl.clone().multiplyScalar(0.97))); gr.addColorStop(0.5, hex(cl)); gr.addColorStop(1, hex(cl.clone().multiplyScalar(1.02)));
        g.fillStyle = gr; g.fillRect(u0, y0, u1 - u0, a);
        // Lighter painted highlight along the top edge and thin shadow along the bottom
        g.fillStyle = `rgba(255,240,215,${canto})`; g.fillRect(u0, y0 + jA * 0.5, u1 - u0, Math.max(2, a * 0.07));
        g.fillStyle = `rgba(60,30,10,${canto * 0.45})`; g.fillRect(u0, y0 + a - jA * 0.5 - Math.max(2, a * 0.06), u1 - u0, Math.max(2, a * 0.06));
      });
      // Grain: a few long, soft, dark strokes following the plank with a gentle sine wave
      const nv = Math.round(veta * (2 + R() * 2.5));
      for (let v = 0; v < nv; v++) {
        const yv = y0 + a * (0.18 + 0.64 * R()), amp = a * (0.04 + 0.08 * R()), fase = R() * 6.28, lam = (0.4 + 0.6 * R()) * W;
        const s0 = x0 + (x1 - x0) * R() * 0.4, s1 = x1 - (x1 - x0) * R() * 0.3, al = 0.26 + 0.2 * R();
        tramo(s0, s1, y0, (u0, u1) => {
          g.strokeStyle = `rgba(${Math.round(jun.r * 255 * 0.9)},${Math.round(jun.g * 255 * 0.9)},${Math.round(jun.b * 255 * 0.9)},${al})`;
          g.lineWidth = Math.max(1.5, W / 400) * (0.8 + 0.6 * R()); g.lineCap = "round"; g.beginPath();
          for (let x = u0; x <= u1; x += 8) { const y = yv + amp * Math.sin(((x - u0) / lam) * 6.28 + fase); if (x === u0) g.moveTo(x, y); else g.lineTo(x, y); }
          g.stroke();
        });
      }
      // End joint seam + nails (two per side)
      if (m) tramo(x0, x1, y0, (u0) => {
        g.fillStyle = hex(jun); g.fillRect(u0 - jA * 0.5, y0, jA, a); gb.fillStyle = "#000"; gb.fillRect(u0 - jA * 0.5, y0, jA, a);
        g.fillStyle = `rgba(255,240,215,${canto * 0.8})`; g.fillRect(u0 + jA * 0.5, y0, Math.max(2, jA * 0.6), a);
        if (o.clavos !== false) for (const f of [0.28, 0.72]) for (const dx of [-1, 1]) {
          const cx = u0 + dx * Math.max(jA * 2.2, a * 0.14), cy = y0 + a * f, r = Math.max(2, a * 0.035);
          g.fillStyle = hex(jun.clone().multiplyScalar(0.8)); g.beginPath(); g.arc(cx, cy, r, 0, 6.29); g.fill();
          g.fillStyle = "rgba(255,245,225,0.35)"; g.beginPath(); g.arc(cx - r * 0.3, cy - r * 0.3, r * 0.35, 0, 6.29); g.fill();
        }
      });
    }
    // Long seam between plank rows (y = W is closed by the wrapping tile)
    g.fillStyle = hex(jun); g.fillRect(0, y0 - jA * 0.5, W, jA); if (i === 0) g.fillRect(0, W - jA * 0.5, W, jA);
    gb.fillStyle = "#000"; gb.fillRect(0, y0 - jA * 0.5, W, jA); if (i === 0) gb.fillRect(0, W - jA * 0.5, W, jA);
  }
  // Knots: simple elongated rings with a dark center
  for (let k = 0; k < (o.nudos ?? Math.round(n * 0.25)); k++) {
    const i = Math.floor(R() * n), cx = R() * W, cy = i * a + a * (0.3 + 0.4 * R()), rx = a * (0.25 + 0.2 * R()), ry = a * (0.12 + 0.06 * R());
    for (const dx of [0, -W, W]) {
      g.fillStyle = hex(jun.clone().lerp(base, 0.35)); g.beginPath(); g.ellipse(cx + dx, cy, ry * 0.45, ry * 0.35, 0, 0, 6.29); g.fill();
      for (let r = 1; r <= 2; r++) { g.strokeStyle = `rgba(${Math.round(jun.r * 230)},${Math.round(jun.g * 230)},${Math.round(jun.b * 230)},${0.3 - r * 0.07})`; g.lineWidth = Math.max(1.5, W / 600);
        g.beginPath(); g.ellipse(cx + dx, cy, rx * r * 0.7, ry * r * 0.7, 0, 0, 6.29); g.stroke(); }
    }
  }
  // Soften the seam bump map slightly to create a subtle bevel
  const bb = document.createElement("canvas"); bb.width = bb.height = W; const gbb = bb.getContext("2d")!; gbb.filter = `blur(${Math.max(1, jA * 0.6)}px)`; gbb.drawImage(b, 0, 0);
  const mk = (cv: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  let col = mk(c, true), bump = mk(bb, false);
  if (o.vertical) { for (const t of [col, bump]) { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; t.matrixAutoUpdate = true; } }
  const r = { col, bump, metros: M }; cache.set(clave, r); return r;
};

/** Painted wood material; uses the same conventions as materialPBR (metros, caja, or repeat UVs with caja: false). */
export const maderaPintada = (o: OpcMadera) => {
  const T = texMadera(o);
  const m = new THREE.MeshStandardMaterial({ map: T.col, bumpMap: T.bump, bumpScale: o.relieve ?? 1.2, roughness: o.rugo ?? 0.78, metalness: 0 });
  const caja = o.caja !== false, U = { uEsc: { value: 1 / T.metros } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    if (caja) sh.vertexShader = "uniform float uEsc;\n" + sh.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
      { vec3 an = abs(normal); vec2 q = an.x > an.y && an.x > an.z ? position.zy : (an.y > an.z ? position.xz : position.xy);
        q *= uEsc; vMapUv = (mapTransform * vec3(q, 1.0)).xy; vBumpMapUv = (bumpMapTransform * vec3(q, 1.0)).xy; }`);
  };
  m.customProgramCacheKey = () => "madp" + (caja ? "c" : "u");
  return m;
};

/** Painted iron: smooth blue-grey finish with a soft sheen (cannons, barrel hoops, hardware). */
export const metalPintado = (color = "#6b7686", o: { rugo?: number; metal?: number } = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: o.rugo ?? 0.42, metalness: o.metal ?? 0.1 });

/** Flat painted color (striped smooth hulls in stylized 3D): untextured, medium roughness. */
export const lisoPintado = (color: string, rugo = 0.7) => new THREE.MeshStandardMaterial({ color, roughness: rugo, metalness: 0 });

/** PAINTED STONE (stylized columns/pillars): clean, nearly flat color with long vertical cracks, soft horizontal strata,
 *  and subtle bright rim accents; no photographic noise. Uses box projection (metros = tile side length in meters). */
export const piedraPintada = (o: { base: string; metros?: number; grietas?: number; semilla?: number; px?: number; rugo?: number }) => {
  const W = o.px ?? 1024, R = rnd(((o.semilla ?? 3) * 7919) % 2147483646 || 1), base = new THREE.Color(o.base), osc = base.clone().multiplyScalar(0.62), cla = base.clone().lerp(new THREE.Color("#fff1dc"), 0.35);
  const c = document.createElement("canvas"); c.width = c.height = W; const g = c.getContext("2d")!;
  g.fillStyle = hex(base); g.fillRect(0, 0, W, W);
  // Strata: soft horizontal tone bands wrapped across tile edges
  for (let i = 0; i < 9; i++) { const y = R() * W, h = W * (0.03 + 0.08 * R()), k = R() < 0.5 ? osc : cla; g.fillStyle = `rgba(${Math.round(k.r * 255)},${Math.round(k.g * 255)},${Math.round(k.b * 255)},${0.12 + 0.1 * R()})`;
    for (const dy of [0, -W, W]) g.fillRect(0, y + dy, W, h); }
  // Cracks: long meandering vertical strokes paired with a bright painted edge highlight
  const ng = o.grietas ?? 14;
  for (let i = 0; i < ng; i++) { const x0 = R() * W, y0 = R() * W, L = W * (0.3 + 0.6 * R()), amp = W * 0.015 * (0.5 + R()), w = Math.max(2, W / 300) * (0.7 + 1.3 * R());
    for (const dx of [0, -W, W]) for (const dy of [0, -W, W]) {
      g.lineCap = "round"; g.lineWidth = w; g.strokeStyle = `rgba(${Math.round(osc.r * 230)},${Math.round(osc.g * 230)},${Math.round(osc.b * 230)},0.55)`; g.beginPath();
      for (let y = 0; y <= L; y += 10) { const x = x0 + dx + amp * Math.sin(y / (W * 0.07) + i); if (y === 0) g.moveTo(x, y0 + dy + y); else g.lineTo(x, y0 + dy + y); } g.stroke();
      g.lineWidth = w * 0.6; g.strokeStyle = `rgba(${Math.round(cla.r * 255)},${Math.round(cla.g * 255)},${Math.round(cla.b * 255)},0.35)`; g.beginPath();
      for (let y = 0; y <= L; y += 10) { const x = x0 + dx + w * 1.4 + amp * Math.sin(y / (W * 0.07) + i); if (y === 0) g.moveTo(x, y0 + dy + y); else g.lineTo(x, y0 + dy + y); } g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: o.rugo ?? 0.9 }), U = { uEsc: { value: 1 / (o.metros ?? 8) } };
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = "uniform float uEsc;\n" + sh.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
      { vec3 an = abs(normal); vec2 q = an.x > an.y && an.x > an.z ? position.zy : (an.y > an.z ? position.xz : position.xy); vMapUv = q * uEsc; }`); };
  m.customProgramCacheKey = () => "piedp";
  return m;
};
