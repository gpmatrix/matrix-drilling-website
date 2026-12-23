// Scroll-driven 3D tour of the Matrix Side Discharge Swivel and the string below it.
// The page works without this file: the stage stays a plain stacked section until the class "live" is added.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const stage = document.querySelector('.stage'), pin = stage.querySelector('.pin'), canvas = stage.querySelector('canvas');
const panels = [...stage.querySelectorAll('.ch')], rail = [...stage.querySelectorAll('.rail button')], hint = stage.querySelector('.hint');
let renderer = null;
try {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) throw new Error('reduced motion');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (_) { renderer = null; }

if (renderer) {
  panels[0].classList.add('on'); stage.classList.add('live');
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 8, 7); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fb4ff, 1.4); rim.position.set(-6, 2, -6); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

  // ---------- materials ----------
  const paint = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  const shell = paint(0xf2f4f7), white = paint(0xf2f4f7), red = paint(0xcb262b), blue = paint(0x30349a);
  shell.transparent = true; shell.side = THREE.DoubleSide;
  const steel = new THREE.MeshStandardMaterial({ color: 0xb4bcc6, metalness: 1, roughness: 0.34 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c2029, metalness: 0.7, roughness: 0.5 });
  const wear = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.9, roughness: 0.32 });
  const tc = document.createElement('canvas'); tc.width = 4; tc.height = 32;
  { const g = tc.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 32); gr.addColorStop(0, '#000'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 4, 32); }
  const threadMat = (n) => { const t = new THREE.CanvasTexture(tc); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, n); const m = steel.clone(); m.bumpMap = t; m.bumpScale = 4; m.roughness = 0.45; return m; };

  // ---------- geometry helpers ----------
  const lathe = (pts, mat, seg = 72) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat);
  const ring = (ro, ri, y0, y1, mat, b = 0.035) => lathe([[ri, y0], [ro - b, y0], [ro, y0 + b], [ro, y1 - b], [ro - b, y1], [ri, y1]], mat);
  const bolts = (n, r, y, mat = dark, size = 0.06, h = 0.07) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, m = new THREE.Mesh(new THREE.CylinderGeometry(size, size, h, 6), mat); m.position.set(Math.sin(a) * r, y, Math.cos(a) * r); g.add(m); } return g; };
  const flatM = new THREE.MeshStandardMaterial({ color: 0x8b93a0, metalness: 0.9, roughness: 0.4 });
  const flats = (r, y, h, mat = flatM) => { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(r * 0.62, h * 0.7, 0.03), mat); m.position.set(0, y, s * (r + 0.005)); g.add(m); } return g; };
  const part = (ex, ...kids) => { const g = new THREE.Group(); kids.forEach(k => g.add(k)); g.userData.ex = new THREE.Vector3(...ex); return g; };

  // ---------- the swivel ----------
  const rig = new THREE.Group(); scene.add(rig);
  const swivel = new THREE.Group(); rig.add(swivel);
  const TH = Math.atan(0.45), DIR = new THREE.Vector3(-Math.cos(TH), 0, Math.sin(TH)); // discharge direction

  const spinner = new THREE.Group(); // the part that turns with the top head
  { const pinT = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.37, 0.62, 48), threadMat(12)); pinT.position.y = 3.56;
    spinner.add(pinT, ring(0.52, 0, 2.6, 3.25, white), ring(0.6, 0, 2.5, 2.62, white), ring(0.3, 0.2, 0.95, 2.52, steel), flats(0.52, 2.95, 0.32)); }
  const spindle = part([0, 2.2, 0], spinner);
  const upper = part([0, 1.9, 0], ring(0.82, 0.34, 1.95, 2.6, shell), bolts(8, 0.68, 2.61), bolts(4, 0.83, 2.3, dark, 0.04, 0.05));
  const ringA = part([0, 1.3, 0], ring(0.66, 0.42, 1.5, 1.64, chrome, 0.02));
  const ringB = part([0, 1.5, 0], ring(0.66, 0.42, 1.72, 1.86, chrome, 0.02));
  const mid = part([0, 0.5, 0], ring(0.74, 0.5, 1.25, 1.95, shell), bolts(6, 0.75, 1.42, dark, 0.04, 0.05));

  const body = part([0, 0, 0], lathe([[0.5, -0.6], [1.19, -0.6], [1.25, -0.54], [1.25, 1.07], [1.19, 1.13], [0.5, 1.13]], shell), ring(1.32, 0.5, 1.1, 1.25, shell), bolts(10, 1.2, 1.26));
  { const out = new THREE.Group(); out.rotation.y = TH; out.position.y = 0.45;
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.75, 48, 1, true), shell); boss.rotation.z = Math.PI / 2; boss.position.x = -1.2;
    const nip = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.5, 48, 1, true), threadMat(9)); nip.rotation.z = Math.PI / 2; nip.position.x = -1.8; nip.material.side = THREE.DoubleSide;
    const lip = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.6, 48), shell); lip.rotation.y = -Math.PI / 2; lip.position.x = -1.575;
    out.add(boss, nip, lip); body.add(out);
    const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 6), white); plug.rotation.z = Math.PI / 2; plug.position.set(1.27, 0.75, 0.25); body.add(plug); }
  // logo decal, drawn to match the badge painted on the real swivel
  const lc = document.createElement('canvas'); lc.width = 640; lc.height = 512;
  { const g = lc.getContext('2d'), cx = 320, cy = 262;
    g.strokeStyle = '#cb262b'; g.lineWidth = 46; g.beginPath(); g.arc(cx, cy, 138, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#f2f4f7'; g.lineWidth = 9; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.35; g.beginPath(); g.arc(cx, cy, 138, a, a + 0.87); g.stroke(); }
    g.fillStyle = '#c5c9cf'; g.beginPath(); g.arc(cx, cy, 96, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#9aa0a8'; [[-28, -30, 34, 26, 0.5], [18, 30, 22, 38, 0.3], [-40, 18, 14, 18, 0]].forEach(([x, y, a, b, r]) => { g.beginPath(); g.ellipse(cx + x, cy + y, a, b, r, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = '#2c2e73'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const arc = (txt, r, mid, step, px, flip) => { g.font = '700 ' + px + 'px Arial, Helvetica, sans-serif'; [...txt].forEach((ch, i) => { const a = mid + (i - (txt.length - 1) / 2) * step * (flip ? -1 : 1); g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + (flip ? -1 : 1) * Math.PI / 2); g.fillText(ch, 0, 0); g.restore(); }); };
    arc('MATRIX', 196, -Math.PI / 2, 0.2, 50, false); arc('DRILLING PRODUCTS', 198, Math.PI / 2, 0.118, 34, true); }
  const decalMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lc), transparent: true, toneMapped: false, depthWrite: false });
  decalMat.map.colorSpace = THREE.SRGBColorSpace; decalMat.map.anisotropy = 8;
  const decal = new THREE.Mesh(new THREE.CylinderGeometry(1.257, 1.257, 1.52, 48, 1, true, -0.3, 1.9), decalMat); decal.position.y = 0.26; body.add(decal);

  const defl = new THREE.Group(); // cutting deflector: turns the flow from the inner tube toward the discharge
  { const R = 0.45, t = new THREE.Mesh(new THREE.TorusGeometry(R, 0.29, 20, 36, Math.PI / 2), wear); t.position.set(-R, 0, 0); t.material.side = THREE.DoubleSide; defl.add(t); defl.rotation.y = TH; }
  const deflector = part([Math.cos(TH) * 2.3, 0, -Math.sin(TH) * 2.3], defl);
  const lowFl = part([0, -0.6, 0], ring(1.08, 0.5, -0.78, -0.6, shell), bolts(8, 0.9, -0.79));
  const lowSub = part([0, -1.4, 0], ring(0.64, 0.3, -1.5, -0.78, shell), flats(0.64, -1.15, 0.3), ring(0.3, 0.22, -1.3, 0.02, steel));
  const parts = [spindle, upper, ringA, ringB, mid, body, deflector, lowFl, lowSub]; parts.forEach(p => swivel.add(p));

  // ---------- the string below: saver sub, dual tube, transition rod, drill collar, bit ----------
  const string = new THREE.Group(); rig.add(string);
  { const w2 = paint(0xf2f4f7);
    string.add(ring(0.62, 0.3, -2.6, -1.52, blue), flats(0.62, -2.05, 0.3),
      ring(0.6, 0.3, -3.3, -2.6, red), ring(0.52, 0.3, -7.9, -3.3, red, 0.01), ring(0.6, 0.3, -8.6, -7.9, red), flats(0.6, -2.95, 0.28), flats(0.6, -8.25, 0.28),
      lathe([[0.3, -11.2], [0.86, -11.2], [0.9, -11.16], [0.9, -10.2], [0.58, -9.6], [0.58, -8.64], [0.54, -8.6], [0.3, -8.6]], w2),
      ring(0.92, 0.3, -16.2, -11.2, blue));
    for (let y = -12.2; y > -15.6; y -= 1.1) string.add(ring(0.925, 0.9, y - 0.05, y, dark, 0.005));
    string.add(lathe([[0.3, -17.55], [1.0, -17.55], [1.05, -17.45], [0.95, -16.3], [0.9, -16.2], [0.3, -16.2]], red));
    const coneM = threadMat(7); coneM.color.set(0xc9ccd2);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, g = new THREE.Group(), c = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.82, 28), coneM);
      c.rotation.x = Math.PI; c.position.y = -0.3; g.add(c); g.position.set(Math.sin(a) * 0.42, -17.55, Math.cos(a) * 0.42); g.rotation.set(Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55); string.add(g); } }

  // ---------- cuttings flow ----------
  const P = (s, y = 0.45) => new THREE.Vector3(DIR.x * s, y, DIR.z * s);
  const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -1.45, 0), new THREE.Vector3(0, -0.5, 0), new THREE.Vector3(0, 0.12, 0), P(0.2, 0.36), P(0.7), P(1.6), P(2.3, 0.4), P(2.9, 0.05), P(3.4, -0.7), P(3.8, -1.8)]);
  const N = 560, pos = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [Math.random(), (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3]);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flowMat = new THREE.PointsMaterial({ color: 0xf0c27a, size: 0.1, transparent: true, opacity: 0, depthWrite: false });
  const flow = new THREE.Points(fg, flowMat); flow.frustumCulled = false; rig.add(flow);
  const v = new THREE.Vector3();

  // ---------- camera timeline: [progress, target y, distance, elevation, yaw] ----------
  const K = [[0, 1.1, 10.5, 0.12, -0.35], [0.09, 1.1, 10.5, 0.12, 0.25], [0.15, 3.1, 5.4, 0.2, 0.9], [0.21, 3.1, 5.4, 0.2, 1.3], [0.27, 1.75, 19.5, 0.05, 0.15], [0.31, 1.75, 19.5, 0.05, 0.4],
    [0.36, 3.0, 6.2, 0.25, 0.9], [0.41, 3.0, 6.2, 0.25, 1.4], [0.46, 0.4, 9.5, 0.3, 0.15], [0.51, 0.4, 9.5, 0.3, -0.15], [0.57, 0.5, 10, 0.1, -0.2], [0.655, 0.5, 10, 0.1, 0.3],
    [0.70, -2.05, 6.8, 0.1, 0.6], [0.76, -5.6, 14, 0.05, 0.9], [0.82, -9.9, 7.8, 0.05, 1.2], [0.87, -13.7, 13, 0.05, 1.5], [0.93, -17.2, 6.8, -0.1, 1.9], [1, -18.4, 6.8, -0.15, 2.4]];
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const sample = (p) => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = ss(a[0], b[0], p); return a.map((x, j) => x + (b[j] - x) * t); };

  let W = 1, H = 1, far = 1;
  const size = () => { W = pin.clientWidth; H = pin.clientHeight; const small = W < 900; renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 2)); renderer.setSize(W, H, false);
    camera.aspect = W / H; if (small) camera.setViewOffset(W, H, 0, H * 0.17, W, H); else camera.setViewOffset(W, H, -W * 0.2, 0, W, H);
    camera.updateProjectionMatrix(); far = W / H < 0.8 ? 1.95 : W / H < 1.35 ? 1.25 : 1; };
  size(); addEventListener('resize', size);

  // ---------- scroll, drag, chapters ----------
  let target = 0, cur = 0, drag = 0, dragging = false, lx = 0, visible = true, last = performance.now(), time = 0;
  const TOP = () => parseFloat(getComputedStyle(pin).top) || 0;
  const read = () => { const r = stage.getBoundingClientRect(), span = r.height - pin.offsetHeight; target = Math.min(1, Math.max(0, (TOP() - r.top) / span)); };
  addEventListener('scroll', read, { passive: true }); read(); cur = target;
  canvas.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; canvas.setPointerCapture(e.pointerId); stage.classList.add('grab'); });
  canvas.addEventListener('pointermove', e => { if (!dragging) return; drag += (e.clientX - lx) * 0.009; lx = e.clientX; });
  const up = () => { dragging = false; stage.classList.remove('grab'); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const win = panels.map(p => [+p.dataset.a, +p.dataset.b]);
  rail.forEach((b, i) => b.addEventListener('click', () => { const r = stage.getBoundingClientRect(), span = r.height - pin.offsetHeight; scrollTo({ top: scrollY + r.top - TOP() + span * ((win[i][0] + win[i][1]) / 2), behavior: 'smooth' }); }));
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);

  const frame = (now) => {
    requestAnimationFrame(frame); const gap = (now - last) / 1000, dt = Math.min(0.05, gap); last = now; if (!visible) return; time += dt;
    cur += (target - cur) * (1 - Math.exp(-7 * Math.min(1, gap))); const p = cur;
    panels.forEach((el, i) => { const on = target >= win[i][0] && target <= win[i][1]; el.classList.toggle('on', on); rail[i].classList.toggle('on', on); if (on) rail[i].setAttribute('aria-current', 'step'); else rail[i].removeAttribute('aria-current'); });
    hint.classList.toggle('off', p > 0.05);

    const e = ss(0.2, 0.275, p) * (1 - ss(0.5, 0.565, p)); // exploded amount
    parts.forEach(g => g.position.copy(g.userData.ex).multiplyScalar(e));
    const x = ss(0.535, 0.59, p) * (1 - ss(0.645, 0.685, p)); // x-ray amount
    shell.opacity = 1 - 0.86 * x; shell.depthWrite = x < 0.05; decalMat.opacity = 1 - x; flowMat.opacity = x;
    flow.visible = x > 0.01;
    if (flow.visible) { for (let i = 0; i < N; i++) { const s = seed[i], t = (s[0] + time * 0.22) % 1, spread = 0.25 + ss(0.55, 1, t) * 1.6; path.getPoint(t, v); pos[i * 3] = v.x + s[1] * spread; pos[i * 3 + 1] = v.y + s[2] * spread; pos[i * 3 + 2] = v.z + s[3] * spread; } fg.attributes.position.needsUpdate = true; }
    const sIn = ss(0.6, 0.69, p); string.visible = sIn > 0.001; string.position.y = (1 - sIn) * -7;
    spinner.rotation.y = time * 1.4; string.rotation.y = time * 1.4;

    if (!dragging) drag *= 1 - Math.min(1, dt * 0.6);
    const k = sample(p), d = k[2] * far; rig.rotation.y = k[4] + Math.sin(time * 0.35) * 0.07 + drag;
    camera.position.set(0, k[1] + Math.sin(k[3]) * d, Math.cos(k[3]) * d); camera.lookAt(0, k[1], 0);
    renderer.render(scene, camera);
  };
  requestAnimationFrame(frame);
}

// product cards lean toward the pointer
if (matchMedia('(hover:hover) and (prefers-reduced-motion: no-preference)').matches) document.querySelectorAll('.tilt').forEach(el => {
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 14 + 'deg'); el.style.setProperty('--rx', (0.5 - (e.clientY - r.top) / r.height) * 12 + 'deg'); });
  el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
});
