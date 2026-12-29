import * as T from "three";
type Rotation = { open: boolean; turn: number };
export function mountModel(
  el: HTMLDivElement,
  size: number[],
  hex: string,
  finish: string,
  product: string,
  unfold: boolean,
  initial: Rotation,
  read: () => Rotation,
) {
  const canvas = el.querySelector("canvas")!;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(0, 5, 9);
  camera.lookAt(0, 0, 0);
  const key = new T.DirectionalLight(0xfff7f0, 2.3);
  key.position.set(-4, 7, 3);
  const rim = new T.DirectionalLight(0xffffff, 1.1);
  rim.position.set(4, 1, -2);
  scene.add(new T.HemisphereLight(0xfff9f2, 0xe2d1cc, 1.7), key, rim);
  const root = new T.Group();
  scene.add(root);
  const [l, w, h] = size.map((v) => (v / Math.max(...size)) * 2);
  const t = Math.min(0.022, h * 0.12, l * 0.1, w * 0.1);
  const paper = new T.MeshStandardMaterial({
    color: hex,
    roughness: finish === "Gloss" ? 0.19 : 0.85,
  });
  const accent = new T.MeshStandardMaterial({
    color:
      finish === "Gold foil"
        ? 0xffc65d
        : hex === "#ffedce"
          ? 0x572138
          : 0xffe4c6,
    roughness: 0.32,
    metalness: finish === "Gold foil" ? 0.35 : 0,
  });
  const parts: T.BoxGeometry[] = [];
  function panel(
    parent: T.Object3D,
    a: number,
    b: number,
    c: number,
    x: number,
    y: number,
    z: number,
    mat = paper,
  ) {
    const geometry = new T.BoxGeometry(a, b, c);
    parts.push(geometry);
    const part = new T.Mesh(geometry, mat);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  function hinge(parent: T.Object3D, x: number, y: number, z: number) {
    const pivot = new T.Group();
    pivot.position.set(x, y, z);
    parent.add(pivot);
    return pivot;
  }
  const base = hinge(root, 0, -h / 2, 0);
  panel(base, l, t, w, 0, 0, 0);
  const front = hinge(base, 0, 0, w / 2),
    back = hinge(base, 0, 0, -w / 2),
    left = hinge(base, -l / 2, 0, 0),
    right = hinge(base, l / 2, 0, 0);
  for (const wall of [front, back]) panel(wall, l, h, t, 0, h / 2, 0);
  for (const wall of [left, right]) panel(wall, t, h, w, 0, h / 2, 0);
  const rigid = product === "Rigid boxes",
    mailer = product === "Mailers";
  const lid = hinge(back, 0, h, 0);
  const extra = rigid ? t * 3 : 0;
  panel(lid, l + extra, t, w + extra, 0, t * 0.5, w / 2);
  if (rigid) {
    for (const d of [-1, 1]) {
      panel(
        lid,
        l + extra,
        h * 0.33,
        t,
        0,
        -h * 0.165,
        w / 2 + d * (w / 2 + t),
      );
      panel(lid, t, h * 0.33, w + extra, d * (l / 2 + t), -h * 0.165, w / 2);
    }
  }
  const tab = hinge(lid, 0, 0, w - t);
  if (!rigid)
    panel(
      tab,
      l * 0.94,
      Math.min(h * 0.33, w * 0.22),
      t,
      0,
      -Math.min(h * 0.33, w * 0.22) / 2,
      0,
    );
  const crease = new T.MeshStandardMaterial({
    color: new T.Color(hex).multiplyScalar(0.5),
  });
  const inner = new T.MeshStandardMaterial({
    color: new T.Color(hex).lerp(new T.Color("#fff2e2"), 0.42),
  });
  if (mailer) {
    panel(base, l - t, t * 0.15, w - t, 0, 0.51 * t, 0, inner);
    for (const d of [-1, 1]) {
      panel(base, l, t * 0.18, t * 0.5, 0, t * 0.55, (d * w) / 2, crease);
      panel(base, t * 0.5, t * 0.18, w, (d * l) / 2, t * 0.55, 0, crease);
    }
    panel(lid, l, t * 0.3, t * 0.65, 0, 0, 0, crease);
    panel(lid, l * 0.94, t * 0.3, t * 0.65, 0, 0, w - t, crease);
    for (let i = 0; i < 3; i++)
      panel(
        lid,
        Math.min(l, w) * 0.26,
        0.004,
        w * 0.025,
        0,
        -0.003,
        w * (0.45 + 0.05 * i),
        accent,
      );
  }
  // Foil rules and a small folded F on the lid.
  const unit = Math.min(l, w);
  const logo = hinge(lid, 0, t * 1.1, w / 2);
  logo.rotation.y = -0.06;
  for (let i = 0; i < 3; i++) {
    const stripe = panel(
      logo,
      unit * [0.23, 0.17, 0.09][i],
      0.004,
      unit * 0.046,
      unit * [-0.005, -0.035, -0.075][i],
      0,
      unit * (i - 1) * 0.069,
      accent,
    );
    stripe.rotation.y = 0.27;
  }
  if (finish === "Gold foil")
    for (const d of [-1, 1])
      panel(lid, 0.007, 0.004, w * 0.92, d * l * 0.45, t, w / 2, accent);
  let dirty = true;
  const resize = () => {
    dirty = true;
    const x = el.clientWidth || 1,
      y = el.clientHeight || 1;
    renderer.setSize(x, y, false);
    const ratio = x / y;
    camera.left = -ratio;
    camera.right = ratio;
    camera.top = 1;
    camera.bottom = -1;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();
  let spin = 0,
    last: number | undefined,
    opening = +initial.open,
    angle = -0.55 + (initial.turn * Math.PI) / 2;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    last = e.clientX;
  };
  canvas.onpointermove = (e) => {
    if (last !== undefined) {
      spin += (e.clientX - last) * 0.012;
      last = e.clientX;
    }
  };
  canvas.onlostpointercapture = () => {
    last = undefined;
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame = 0,
    visible = true;
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    dirty = true;
  });
  intersection.observe(el);
  let prev = performance.now();
  function animate(now: number) {
    frame = requestAnimationFrame(animate);
    if (!visible) return;
    const state = read();
    const speed = still ? 1 : 1 - Math.exp(-Math.min(80, now - prev) / 100);
    prev = now;
    const delta = -0.55 + (state.turn * Math.PI) / 2 + spin - angle;
    if (
      !dirty &&
      Math.abs(delta) < 0.0001 &&
      Math.abs(+state.open - opening) < 0.0001
    )
      return;
    dirty = false;
    angle += delta * speed;
    opening += (+state.open - opening) * speed;
    const flat = unfold ? Math.max(0, (opening - 0.48) / 0.52) : 0;
    tab.rotation.x = (-Math.PI / 2) * Math.min(1, opening * 3);
    front.rotation.x = left.rotation.z = (flat * Math.PI) / 2;
    back.rotation.x = right.rotation.z = (-flat * Math.PI) / 2;
    lid.rotation.x = rigid
      ? 0
      : (-(unfold ? Math.min(1, opening / 0.48) : opening * 1.15) * Math.PI) /
        2;
    lid.position.y = h + (rigid ? opening * unit * 0.55 : 0);
    base.position.y =
      -h / 2 + (flat * h) / 2 - (rigid ? opening * unit * 0.27 : 0);
    base.position.z = (flat * w) / 2;
    root.rotation.y = angle;
    root.rotation.x = flat * 1.06;
    const extent =
      Math.hypot(l, w, h) +
      opening *
        (unfold
          ? Math.hypot(l + 2 * h, 2 * w + 2 * h) - Math.hypot(l, w, h)
          : rigid
            ? unit * 0.55
            : w);
    camera.zoom = (Math.min(camera.right, 1) * 1.72) / extent;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  animate(performance.now());
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    intersection.disconnect();
    parts.forEach((g) => g.dispose());
    paper.dispose();
    accent.dispose();
    crease.dispose();
    inner.dispose();
    renderer.dispose();
    canvas.onpointerdown =
      canvas.onpointermove =
      canvas.onlostpointercapture =
        null;
  };
}
