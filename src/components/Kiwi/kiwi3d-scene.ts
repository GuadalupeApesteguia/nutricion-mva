// Escena 3D de Kiwi armada con three.js (sin modelos externos: todo son formas
// y una textura dibujada en canvas, así pesa casi nada). Se carga bajo demanda
// desde Kiwi3D.tsx para no sumar peso a la carga inicial de la página.
import {
  AmbientLight,
  CanvasTexture,
  CapsuleGeometry,
  CatmullRomCurve3,
  DirectionalLight,
  Group,
  HemisphereLight,
  Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Texture,
} from "three";

const SKIN = 0xa07c4a;
const SKIN_DARK = 0x7a5c33;
const INK = 0x2b2523;

// Cuerpo: esfera levemente achatada hacia atrás. Estas escalas se usan también
// para apoyar ojos y boca sobre la superficie.
const BODY_SCALE = { x: 1, y: 0.98, z: 0.93 };
const FACE_R = 0.88; // radio (en unidades del cuerpo) de la parte verde

/** Profundidad de la superficie del cuerpo en el punto (x, y) de la cara. */
function surfaceZ(x: number, y: number) {
  const v = 1 - (x * x) / (BODY_SCALE.x * BODY_SCALE.x) - (y * y) / (BODY_SCALE.y * BODY_SCALE.y);
  return BODY_SCALE.z * Math.sqrt(Math.max(v, 0));
}

function faceTexture(): CanvasTexture {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const R = S / 2;

  const flesh = g.createRadialGradient(S * 0.42, S * 0.38, 0, R, R, R);
  flesh.addColorStop(0, "#cdeec0");
  flesh.addColorStop(0.7, "#a6d895");
  flesh.addColorStop(1, "#82bf6e");
  g.fillStyle = flesh;
  g.fillRect(0, 0, S, S);

  // semillas en anillo
  g.fillStyle = "#2b2523";
  for (let i = 0; i < 16; i++) {
    const a = (i * 22.5 * Math.PI) / 180;
    g.save();
    g.translate(R + 0.72 * R * Math.sin(a), R - 0.72 * R * Math.cos(a));
    g.rotate(a);
    g.beginPath();
    g.ellipse(0, 0, R * 0.045, R * 0.085, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // centro claro
  const core = g.createRadialGradient(R, R * 1.04, 0, R, R * 1.04, R * 0.56);
  core.addColorStop(0, "#f7fcf3");
  core.addColorStop(0.85, "#effae9");
  core.addColorStop(1, "#e3f3da");
  g.fillStyle = core;
  g.beginPath();
  g.arc(R, R * 1.04, R * 0.56, 0, Math.PI * 2);
  g.fill();

  // cachetes
  g.fillStyle = "rgba(221,169,167,0.85)";
  for (const sx of [-1, 1]) {
    g.beginPath();
    g.ellipse(R + sx * 0.36 * R, R + 0.23 * R, R * 0.15, R * 0.095, 0, 0, Math.PI * 2);
    g.fill();
  }

  // brillo
  g.fillStyle = "rgba(255,255,255,0.28)";
  g.beginPath();
  g.ellipse(R - 0.4 * R, R - 0.5 * R, R * 0.2, R * 0.11, -0.5, 0, Math.PI * 2);
  g.fill();

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function shadowTexture(): CanvasTexture {
  const S = 128;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, "rgba(43,37,35,0.32)");
  gr.addColorStop(1, "rgba(43,37,35,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, S, S);
  return new CanvasTexture(c);
}

const smooth = (x: number) => x * x * (3 - 2 * x);

export type KiwiScene = {
  jump: () => void;
  /** Saluda ahora (además del saludo que hace solo cada tanto). */
  wave: () => void;
  /** Mientras es true: inclina la cabeza, mira de costado y no saluda. */
  setThinking: (on: boolean) => void;
  dispose: () => void;
};

export function createKiwiScene(
  host: HTMLElement,
  opts: { reduced: boolean; onFail: () => void },
): KiwiScene {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 5 / 6, 0.1, 50);
  camera.position.set(0, 1.55, 7.2);
  camera.lookAt(0, 1.25, 0);

  scene.add(new HemisphereLight(0xffffff, 0xe8d9c8, 1.5));
  scene.add(new AmbientLight(0xffffff, 0.5));
  const sun = new DirectionalLight(0xfff3e4, 2.2);
  sun.position.set(-2.5, 4, 5);
  scene.add(sun);

  const owned: Array<BufferGeometry | Material | Texture> = [];
  const own = <T extends BufferGeometry | Material | Texture>(x: T): T => {
    owned.push(x);
    return x;
  };
  const mat = (color: number, rough = 0.8) =>
    own(new MeshStandardMaterial({ color, roughness: rough, metalness: 0 }));

  const root = new Group();
  scene.add(root);

  // ---- sombra en el piso
  const shadow = new Mesh(
    own(new PlaneGeometry(2.6, 1.4)),
    own(new MeshBasicMaterial({ map: own(shadowTexture()), transparent: true, depthWrite: false })),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.01;
  scene.add(shadow);

  // ---- piernas y pies (no siguen el movimiento del cuerpo)
  const legGeo = own(new CapsuleGeometry(0.11, 0.26, 6, 12));
  const footGeo = own(new SphereGeometry(1, 20, 14));
  for (const sx of [-1, 1]) {
    const leg = new Mesh(legGeo, mat(SKIN));
    leg.position.set(sx * 0.36, 0.34, 0);
    root.add(leg);
    const foot = new Mesh(footGeo, mat(SKIN_DARK));
    foot.scale.set(0.17, 0.09, 0.24);
    foot.position.set(sx * 0.36, 0.09, 0.07);
    root.add(foot);
  }

  // ---- cuerpo (todo lo que se mueve al respirar, mirar o saltar)
  const body = new Group();
  body.position.set(0, 1.28, 0);
  root.add(body);

  const skin = new Mesh(own(new SphereGeometry(1, 56, 40)), mat(SKIN, 0.9));
  skin.scale.set(BODY_SCALE.x, BODY_SCALE.y, BODY_SCALE.z);
  body.add(skin);

  // parte verde: casquete de esfera con UV proyectadas en plano
  const capTheta = Math.asin(FACE_R);
  const capGeo = own(new SphereGeometry(1, 64, 40, 0, Math.PI * 2, 0, capTheta));
  capGeo.rotateX(Math.PI / 2);
  const pos = capGeo.attributes.position;
  const uv = capGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, 0.5 + pos.getX(i) / (2 * FACE_R), 0.5 + pos.getY(i) / (2 * FACE_R));
  }
  uv.needsUpdate = true;
  const capMat = own(
    new MeshStandardMaterial({
      map: own(faceTexture()),
      roughness: 0.55,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const cap = new Mesh(capGeo, capMat);
  cap.scale.set(BODY_SCALE.x * 1.004, BODY_SCALE.y * 1.004, BODY_SCALE.z * 1.004);
  body.add(cap);

  // ojos (con brillo), que parpadean y siguen el puntero
  const eyes = new Group();
  body.add(eyes);
  const eyeGeo = own(new SphereGeometry(1, 24, 18));
  const inkMat = own(new MeshBasicMaterial({ color: INK }));
  const whiteMat = own(new MeshBasicMaterial({ color: 0xffffff }));
  const eyeMeshes: Mesh[] = [];
  for (const sx of [-1, 1]) {
    const x = sx * 0.21;
    const y = 0.07;
    const eye = new Mesh(eyeGeo, inkMat);
    eye.scale.set(0.085, 0.118, 0.05);
    eye.position.set(x, y, surfaceZ(x, y) + 0.015);
    const shine = new Mesh(eyeGeo, whiteMat);
    shine.scale.set(0.3, 0.22, 0.4);
    shine.position.set(0.22, 0.38, 0.95);
    eye.add(shine);
    eyes.add(eye);
    eyeMeshes.push(eye);
  }

  // boca abierta con lengua
  const mouthShape = new Shape();
  mouthShape.moveTo(-0.17, 0);
  mouthShape.quadraticCurveTo(0, -0.3, 0.17, 0);
  mouthShape.closePath();
  const tongueShape = new Shape();
  tongueShape.moveTo(-0.075, -0.1);
  tongueShape.quadraticCurveTo(0, -0.04, 0.075, -0.1);
  tongueShape.quadraticCurveTo(0, -0.165, -0.075, -0.1);
  const mouth = new Group();
  mouth.add(new Mesh(own(new ShapeGeometry(mouthShape, 16)), own(new MeshBasicMaterial({ color: 0x7a2e2a }))));
  const tongue = new Mesh(own(new ShapeGeometry(tongueShape, 12)), own(new MeshBasicMaterial({ color: 0xe88b8b })));
  tongue.position.z = 0.002;
  mouth.add(tongue);
  const mouthY = -0.14;
  mouth.position.set(0, mouthY, surfaceZ(0, mouthY) + 0.02);
  mouth.rotation.x = -0.18; // acompaña la curva de la cara
  body.add(mouth);

  // tallito y hoja
  const stem = new Mesh(
    own(
      new TubeGeometry(
        new CatmullRomCurve3([new Vector3(0, 0.93, 0), new Vector3(0.02, 1.1, 0), new Vector3(0.1, 1.24, 0)]),
        12,
        0.034,
        8,
      ),
    ),
    mat(0x5f9a4a),
  );
  body.add(stem);
  const leaf = new Mesh(own(new SphereGeometry(1, 20, 12)), mat(0x7cc062, 0.6));
  leaf.scale.set(0.3, 0.06, 0.15);
  leaf.position.set(0.3, 1.3, 0);
  leaf.rotation.z = 0.3;
  body.add(leaf);

  // brazos: el pivote está en el hombro y se rota entero
  const armGeo = own(new CapsuleGeometry(0.075, 0.42, 6, 12));
  const handGeo = own(new SphereGeometry(0.105, 16, 12));
  function makeArm(side: -1 | 1) {
    const pivot = new Group();
    pivot.position.set(side * 0.93, -0.06, 0);
    const arm = new Mesh(armGeo, mat(SKIN));
    arm.position.y = -0.27;
    const hand = new Mesh(handGeo, mat(SKIN));
    hand.position.y = -0.56;
    pivot.add(arm, hand);
    body.add(pivot);
    return pivot;
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // ---- tamaño
  function resize() {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  // ---- estado de animación
  const jumpState = { t0: -10 };
  let forcedWave = -10;
  let thinking = false;
  let thinkAmt = 0;
  let lookX = 0;
  let lookY = 0;
  let targetX = 0;
  let targetY = 0;
  let nextBlink = 2.2;
  let blinkStart = -10;

  function pose(t: number, dt: number) {
    // saludo: cada tanto levanta el brazo y lo mueve
    const cycle = 9;
    const p = (t - 0.7) % cycle;
    const waveDur = 2.4;
    const autoWave = !opts.reduced && t > 0.7 && p < waveDur
      ? smooth(MathUtils.clamp(p / 0.4, 0, 1)) * smooth(MathUtils.clamp((waveDur - p) / 0.4, 0, 1))
      : 0;
    const fp = t - forcedWave;
    const askedWave = fp >= 0 && fp < waveDur
      ? smooth(MathUtils.clamp(fp / 0.4, 0, 1)) * smooth(MathUtils.clamp((waveDur - fp) / 0.4, 0, 1))
      : 0;
    const k = 1 - Math.exp(-dt * 6);
    thinkAmt += ((thinking ? 1 : 0) - thinkAmt) * k;
    const waveAmt = Math.max(autoWave, askedWave) * (1 - thinkAmt);

    // salto (al tocar a Kiwi)
    const ju = (t - jumpState.t0) / 0.85;
    const jumping = ju >= 0 && ju < 1;
    const height = jumping ? 4 * 0.6 * ju * (1 - ju) : 0;
    const cheer = jumping ? Math.sin(Math.PI * ju) : 0;
    const squash = jumping
      ? 0.1 * Math.max(0, (0.14 - ju) / 0.14) + 0.1 * Math.max(0, (ju - 0.86) / 0.14)
      : 0;

    // respiración
    const breathe = opts.reduced ? 0 : Math.sin(t * 2.2);
    body.position.y = 1.28 + breathe * 0.022 + height - squash * 0.35;
    body.scale.set(1 + squash * 0.5, 1 + breathe * 0.012 - squash + height * 0.12, 1 + squash * 0.5);
    root.position.y = 0;

    // sombra: se achica cuando salta
    const sh = 1 - height * 0.45;
    shadow.scale.set(sh, sh, sh);

    // mirada
    lookX += (targetX - lookX) * k;
    lookY += (targetY - lookY) * k;
    body.rotation.y = lookX * 0.4 - thinkAmt * 0.12;
    body.rotation.x = lookY * 0.18;
    body.rotation.z = thinkAmt * 0.13;
    eyes.position.set(lookX * 0.03 - thinkAmt * 0.025, -lookY * 0.02 + thinkAmt * 0.035, 0);

    // brazos
    const sway = opts.reduced ? 0 : Math.sin(t * 2.2) * 0.04;
    armL.rotation.z = -(0.3 + sway) - cheer * 2.1;
    armR.rotation.z = 0.3 - sway + Math.max(waveAmt * 2.15, cheer * 2.1) + Math.sin(t * 10) * 0.26 * waveAmt;

    // parpadeo
    if (!opts.reduced && t > nextBlink) {
      blinkStart = t;
      nextBlink = t + 2.4 + Math.random() * 3;
    }
    const bu = (t - blinkStart) / 0.16;
    const blink = bu >= 0 && bu < 1 ? 1 - Math.sin(Math.PI * bu) * 0.9 : 1;
    for (const e of eyeMeshes) e.scale.y = 0.118 * blink;

    // boca: se abre más al saludar o festejar
    const open = Math.max(waveAmt * 0.18, cheer * 0.3);
    mouth.scale.set(1 + open * 0.25 - thinkAmt * 0.3, (1 + open) * (1 - thinkAmt * 0.6), 1);
  }

  // ---- ciclo de dibujo (solo corre si se ve y la pestaña está activa)
  let raf = 0;
  let running = false;
  let visible = true;
  let last = 0;
  let clock = 0;

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;
    pose(clock, dt);
    renderer.render(scene, camera);
  }
  function start() {
    if (running || !visible || document.hidden || opts.reduced) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  function renderStatic() {
    pose(0, 1);
    renderer.render(scene, camera);
  }

  const ro = new ResizeObserver(() => {
    resize();
    if (!running) renderStatic();
  });
  ro.observe(host);

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else stop();
  });
  io.observe(host);

  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onVisibility);

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const r = host.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.45;
    targetX = MathUtils.clamp((e.clientX - cx) / (window.innerWidth * 0.45), -1, 1);
    targetY = MathUtils.clamp((e.clientY - cy) / (window.innerHeight * 0.45), -1, 1);
  };
  if (!opts.reduced) window.addEventListener("pointermove", onMove, { passive: true });

  const jump = () => {
    if (opts.reduced) return;
    jumpState.t0 = clock;
  };
  host.addEventListener("pointerdown", jump);

  const onLost = (e: Event) => {
    e.preventDefault();
    stop();
    opts.onFail();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  resize();
  renderStatic();
  start();

  return {
    jump,
    wave() {
      if (opts.reduced) return;
      forcedWave = clock;
    },
    setThinking(on: boolean) {
      thinking = on;
      if (!running) renderStatic();
    },
    dispose() {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", jump);
      canvas.removeEventListener("webglcontextlost", onLost);
      for (const x of owned) x.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
