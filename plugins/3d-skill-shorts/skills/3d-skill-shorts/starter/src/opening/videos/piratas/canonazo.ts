// CANNON SHOT VFX KIT — readable stylized shot lifecycle (fuse, muzzle flash, ball arc, impact splash/splinters).
// Every shot is a pure function of frame index. Register ONCE in `montar()` and call `pon()` each frame.
//   const K = new Canonazos(E.root);                                                   // once
//   const i = K.disparo(f0, origen, destino, { casco: "nav", rocioHacia: [x,y,z] })    // in montar(); origen = world pos or fn(F)
//   K.pon(F, cam, altoPx, (x, z) => mar.altura(x, z, t))                               // per frame
//   K.bala(F, i) → { pos, ve }   K.retroceso(F, i) → 0–1 (recoil)   sacudida(casco, F) → extra hull roll
// Phases (f0 = muzzle flash):
//   1. ANTICIPATION: fuse smoke & sparks starting at f0 − mecha (5 f).
//   2. MUZZLE FLASH: 4-frame yellow/white starburst, additive halo, expanding smoke ring around the barrel, and forward puff.
//      Barrel recoils and the firing hull rolls (GOLPES in marcha.ts).
//   3. CANNONBALL: dark sphere with trailing grey smoke flying on an arc from f0 to f0 + vuelo. Clamped to >= ~4 px at 1080p for readability.
//   4. IMPACT: on water — opaque white plume, droplet crown, light mist, directional spray toward `rocioHacia`, and expanding foam ring.
//      On wood — splinters and dust.
import * as THREE from "three";
import { Emisor } from "../../kit/particulas";
import { GOLPES } from "./marcha";

type V3 = [number, number, number];
export type OpcCanonazo = {
  /** Flight duration in frames (default: distance-based ~10 m/f, min 8). */ vuelo?: number;
  /** Arc apex height in meters (default: 12 % of distance). */ arco?: number;
  /** Impact and ball scale (1 = ~7 m plume). */ esc?: number;
  /** Muzzle VFX scale (default: esc). For distant shots (~100 m), 3 makes the smoke puff read clearly beside the hull. */ escBoca?: number;
  /** World-space muzzle exit direction (default: toward destination). */ salida?: V3;
  impacto?: "agua" | "madera" | "nada";
  /** Hull that rocks on firing and roll impulse (rad). */ casco?: "nav" | "bal"; golpe?: number;
  /** Target point for directional impact spray (e.g. player deck). */ rocioHacia?: V3;
  /** Fuse anticipation frames before flash. */ mecha?: number;
  seed?: number;
};
type Tiro = { f0: number; org: (F: number) => V3; dst: V3; vuelo: number; arco: number; esc: number; eb: number; sal: V3; o: OpcCanonazo; bala: THREE.Mesh; anillo: THREE.Mesh; estrella: THREE.Sprite; halo: THREE.Sprite };

const lienzo = (n: number, pinta: (g: CanvasRenderingContext2D, n: number) => void) => { const c = document.createElement("canvas"); c.width = c.height = n; pinta(c.getContext("2d")!, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
let TEX: { estrella: THREE.Texture; halo: THREE.Texture; anillo: THREE.Texture } | null = null;
const texturas = () => TEX ??= {
  // 10-point irregular starburst: white core, yellow mid, orange outer tips
  estrella: lienzo(256, (g, n) => { const c = n / 2; g.translate(c, c); g.beginPath();
    for (let j = 0; j <= 20; j++) { const a = (j / 20) * Math.PI * 2, r = j % 2 ? 0.22 : [0.98, 0.7, 0.88, 0.62, 0.94, 0.66, 0.9, 0.72, 0.96, 0.6][(j / 2) % 10] ; const x = Math.sin(a) * r * c, y = -Math.cos(a) * r * c; if (j) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.fillStyle = "#ff8a1e"; g.fill(); g.scale(0.72, 0.72); g.fillStyle = "#ffd23a"; g.fill(); g.scale(0.6, 0.6); g.fillStyle = "#fff8d8"; g.fill(); }),
  halo: lienzo(128, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, "rgba(255,240,190,1)"); r.addColorStop(0.3, "rgba(255,190,90,0.55)"); r.addColorStop(1, "rgba(255,150,60,0)"); g.fillStyle = r; g.fillRect(0, 0, n, n); }),
  // Broken white foam ring (deterministic across parallel render tabs)
  anillo: lienzo(256, (g, n) => { const c = n / 2, h = (i: number, k: number) => { const x = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return x - Math.floor(x); };   // determinista (cada pestaña del render pinta la misma)
    for (let i = 0; i < 220; i++) { const a = h(i, 1) * Math.PI * 2, r = c * (0.62 + 0.3 * h(i, 2)), s = 3 + 9 * h(i, 3);
      g.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * h(i, 4)})`; g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, s * 1.8, s, a + Math.PI / 2, 0, Math.PI * 2); g.fill(); } }),
};

export class Canonazos {
  tiros: Tiro[] = []; private g = new THREE.Group();
  humo: Emisor; mecha: Emisor; chispas: Emisor; estela: Emisor; columna: Emisor; gotas: Emisor; bruma: Emisor; astillas: Emisor;
  private mBala = new THREE.MeshStandardMaterial({ color: "#1d1d24", roughness: 0.35, metalness: 0.4 });
  constructor(parent: THREE.Object3D) { parent.add(this.g);
    this.humo = new Emisor(this.g, "humo", { max: 700, def: { color: "#fbf8f2", color2: "#c9c6c2", alfa: 0.92, tam: [2.2, 5.5], vida: [2.2, 3.6], vel: [3.5, 8.5], freno: 1.9, grav: 0.35, turb: 0.25 } });
    this.mecha = new Emisor(this.g, "humo", { max: 120, def: { color: "#e9e4dc", color2: "#9a9ca2", alfa: 0.6, tam: [0.1, 0.7], vida: [0.8, 1.3], vel: [0.6, 1.2] } });
    this.chispas = new Emisor(this.g, "chispas", { max: 260, def: { vel: [4, 9], vida: [0.25, 0.55], tam: [0.06, 0.02] } });
    this.estela = new Emisor(this.g, "humo", { max: 400, def: { color: "#cfcac4", color2: "#9a9ca2", alfa: 0.7, tam: [0.4, 1.6], vida: [0.5, 0.9], vel: [0.05, 0.2], freno: 2, grav: 0.2, turb: 0.06 } });
    this.columna = new Emisor(this.g, "salpicadura", { max: 700, def: { color: "#ffffff", color2: "#e6f4f8", alfa: 0.97, tam: [0.75, 0.45], vida: [1.0, 1.6], vel: [6.5, 12], abre: 0.16, grav: -9.8, freno: 0.15, estela: 0, duro: 0.75, brillo: 1.05 } });
    this.gotas = new Emisor(this.g, "salpicadura", { max: 900, def: { color: "#ffffff", color2: "#d6eef4", alfa: 0.95, tam: [0.14, 0.06], vida: [0.8, 1.4], vel: [3.5, 7.5], abre: 0.75, grav: -9.8, freno: 0.2, estela: 2 } });
    this.bruma = new Emisor(this.g, "vaho", { max: 220, def: { color: "#f4fafc", alfa: 0.26, tam: [0.8, 2.6], vida: [1.6, 2.6], vel: [0.6, 1.6], dir: [0, 1, 0], abre: 0.9, grav: 0.05 } });
    this.astillas = new Emisor(this.g, "salpicadura", { max: 400, def: { color: "#b07a42", color2: "#6e4524", alfa: 1, tam: [0.09, 0.05], vida: [0.7, 1.2], vel: [4, 9], abre: 0.8, grav: -9.8, duro: 1, estela: 1 } });
  }
  /** Registers a cannon shot (call during `montar()`); returns its shot index. */
  disparo(f0: number, origen: V3 | ((F: number) => V3), destino: V3, o: OpcCanonazo = {}) {
    const org = typeof origen === "function" ? origen : () => origen, p0 = new THREE.Vector3(...org(f0)), p1 = new THREE.Vector3(...destino), dist = p0.distanceTo(p1);
    const esc = o.esc ?? 1, eb = o.escBoca ?? esc, vuelo = o.vuelo ?? Math.max(8, Math.round(dist / 10)), arco = o.arco ?? dist * 0.12, s = (o.seed ?? this.tiros.length * 37 + 11);
    const sal = new THREE.Vector3(...(o.salida ?? p1.clone().sub(p0).normalize().toArray() as V3)).normalize(), T = (F: number) => F / 30, i = this.tiros.length;
    // 1. Fuse anticipation
    const m = o.mecha ?? 5, sobre = (F: number): V3 => { const q = org(F); return [q[0] - sal.x * 0.6 * eb, q[1] + 0.35 * eb, q[2] - sal.z * 0.6 * eb]; };
    this.mecha.chorro(T(f0 - m), T(f0 + 1), sobre, { ritmo: 30, dir: [0, 1, 0], esc: eb, seed: s }); this.chispas.chorro(T(f0 - m), T(f0), sobre, { ritmo: 45, dir: [0, 1, 0], esc: eb * 0.4, seed: s + 1 });
    // 2. Muzzle flash: forward puff, expanding smoke ring around bore axis, and sparks
    const boca = (F: number): V3 => { const q = org(F); return [q[0] + sal.x * 1.2 * eb, q[1] + sal.y * 1.2 * eb, q[2] + sal.z * 1.2 * eb]; };
    this.humo.rafaga(T(f0), 70, boca(f0), { dir: sal.toArray() as V3, esc: eb, seed: s + 2 });
    const e1 = new THREE.Vector3().crossVectors(sal, new THREE.Vector3(0, 1, 0)).normalize(), e2 = new THREE.Vector3().crossVectors(e1, sal);
    for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2, d = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)).addScaledVector(sal, 0.35).normalize();
      this.humo.rafaga(T(f0 + 1), 5, boca(f0), { dir: d.toArray() as V3, esc: eb * 0.75, seed: s + 10 + j }); }
    this.chispas.rafaga(T(f0), 70, boca(f0), { dir: sal.toArray() as V3, esc: eb * 1.4, seed: s + 3 });
    // 3. Cannonball and smoke trail
    const bala = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), this.mBala); bala.visible = false; bala.castShadow = true; this.g.add(bala);
    const tiro: Tiro = { f0, org, dst: destino, vuelo, arco, esc, eb, sal: sal.toArray() as V3, o, bala, anillo: null as unknown as THREE.Mesh, estrella: null as unknown as THREE.Sprite, halo: null as unknown as THREE.Sprite };
    this.tiros.push(tiro);
    this.estela.chorro(T(f0 + 1), T(f0 + vuelo), (t) => this.bala(t * 30, i).pos, { ritmo: 120, dir: [0, 1, 0], esc: esc * 0.8, seed: s + 4 });
    // 4. Impact
    const fi = f0 + vuelo, imp = o.impacto ?? "agua";
    if (imp === "agua") { const base: V3 = [destino[0], 0.2, destino[2]];
      this.columna.rafaga(T(fi), Math.round(120 * esc), base, { dir: [0, 1, 0], esc, seed: s + 5 });
      this.columna.rafaga(T(fi + 2), Math.round(50 * esc), base, { dir: [0, 1, 0], esc: esc * 0.7, seed: s + 6 });
      this.gotas.rafaga(T(fi + 1), Math.round(260 * esc), [destino[0], 0.5 * esc, destino[2]], { dir: [0, 1, 0], esc, seed: s + 7 });
      this.bruma.rafaga(T(fi + 5), 9, [destino[0], 2.5 * esc, destino[2]], { esc, seed: s + 8 });   // Keep mist sparse so droplets and plume balls define the silhouette
      if (o.rocioHacia) { const r = new THREE.Vector3(...o.rocioHacia).sub(new THREE.Vector3(...destino)); r.y = 0; r.normalize(); r.y = 1.1; r.normalize();
        this.gotas.rafaga(T(fi + 4), Math.round(90 * esc), [destino[0], 3 * esc, destino[2]], { dir: r.toArray() as V3, esc: esc * 1.3, seed: s + 9 }); }
      const an = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texturas().anillo, transparent: true, depthWrite: false, color: "#ffffff" }));
      an.rotation.x = -Math.PI / 2; an.position.set(destino[0], 0.06, destino[2]); an.visible = false; an.renderOrder = 2; this.g.add(an); tiro.anillo = an; }
    else if (imp === "madera") { this.astillas.rafaga(T(fi), Math.round(90 * esc), destino, { dir: sal.toArray() as V3, esc, seed: s + 5 });
      this.mecha.rafaga(T(fi), 18, destino, { dir: [0, 1, 0], esc: esc * 2, color: "#c9a882", seed: s + 6 }); }
    // Muzzle flash sprites
    const est = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturas().estrella, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    const hal = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturas().halo, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending }));
    est.renderOrder = hal.renderOrder = 7; est.visible = hal.visible = false; this.g.add(est, hal); tiro.estrella = est; tiro.halo = hal;
    if (o.casco) GOLPES.push({ casco: o.casco, f: f0, A: o.golpe ?? 0.03 });
    return i;
  }
  /** Cannonball world position at frame F and visibility flag (true while in flight). */
  bala(F: number, i: number): { pos: V3; ve: boolean } {
    const t = this.tiros[i], u = (F - t.f0) / t.vuelo, uc = Math.min(1, Math.max(0, u)), a = t.org(t.f0), b = t.dst;
    const pos: V3 = [a[0] + (b[0] - a[0]) * uc, a[1] + (b[1] - a[1]) * uc + 4 * t.arco * uc * (1 - uc), a[2] + (b[2] - a[2]) * uc];
    return { pos, ve: u > 0 && u < 1 };
  }
  /** Recoil envelope 0–1: kicks back in 2 f, recovers over 18 f. */
  retroceso(F: number, i: number) { const u = F - this.tiros[i].f0; if (u < 0) return 0; if (u < 2) return u / 2; return Math.max(0, 1 - (u - 2) / 18) ** 2; }
  pon(F: number, cam: THREE.PerspectiveCamera, altoPx: number, nivelMar: (x: number, z: number) => number = () => 0) {
    const t = F / 30, pxM = altoPx / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    this.tiros.forEach((s, i) => {
      // Cannonball: enforce min ~4 px diameter at 1080p (~2 px radius)
      const b = this.bala(F, i); s.bala.visible = b.ve; if (b.ve) { s.bala.position.set(...b.pos); const d = s.bala.position.distanceTo(cam.position); s.bala.scale.setScalar(Math.max(0.16 * s.esc, (2.6 * d) / pxM)); }
      // Muzzle flash: 4-frame rotating starburst + 3-frame additive halo
      const u = F - s.f0, q = s.org(s.f0), bo = new THREE.Vector3(q[0] + s.sal[0] * 1.6 * s.eb, q[1] + s.sal[1] * 1.6 * s.eb, q[2] + s.sal[2] * 1.6 * s.eb);
      s.estrella.visible = u >= 0 && u < 4; s.halo.visible = u >= 0 && u < 3;
      if (s.estrella.visible) { s.estrella.position.copy(bo); s.estrella.scale.setScalar([5.2, 8, 6.6, 3.2][u] * s.eb); (s.estrella.material as THREE.SpriteMaterial).rotation = 0.35 * u + 0.2; (s.estrella.material as THREE.SpriteMaterial).opacity = [1, 1, 0.85, 0.45][u]; }
      if (s.halo.visible) { s.halo.position.copy(bo); s.halo.scale.setScalar([12, 15, 9][u] * s.eb); (s.halo.material as THREE.SpriteMaterial).opacity = [0.9, 0.7, 0.35][u]; }
      // Impact foam ring: expands from 1.5 to 9.5 m over 3 s while fading out
      if (s.anillo) { const k = (F - s.f0 - s.vuelo) / 90; s.anillo.visible = k > 0 && k < 1; if (s.anillo.visible) { const r = (1.5 + 8 * Math.sqrt(k)) * s.esc; s.anillo.scale.set(r * 2, r * 2, 1);
        s.anillo.position.y = nivelMar(s.dst[0], s.dst[2]) + 0.06; (s.anillo.material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - k) ** 1.5; } }
    });
    for (const e of [this.humo, this.mecha, this.chispas, this.estela, this.columna, this.gotas, this.bruma, this.astillas]) e.update(t, cam, altoPx);
  }
}
