import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  liningTexture,
  mailerLining,
  mailerBand,
  contactTexture,
  paperTexture,
  printTexture,
} from "./boxTextures";
type Rotation = { lift: number; turn: number; printed: boolean };
export function mountModel(
  el: HTMLDivElement,
  size: number[],
  hex: string,
  finish: string,
  product: string,
  unfold: boolean,
  initial: Rotation,
  read: () => Rotation,
  spin: { current: number },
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
  camera.position.set(0, 6.2, 9);
  camera.lookAt(0, 0, 0);
  const key = new T.DirectionalLight(0xfff7f0, 2.3);
  key.position.set(-4, 7, 3);
  const rim = new T.DirectionalLight(0xfff6ee, 1.5);
  rim.position.set(4, 2, -4);
  scene.add(new T.HemisphereLight(0xfff9f2, 0xd6bfc0, 1.36), key, rim);
  const root = new T.Group();
  scene.add(root);
  const [l, w, h] = size.map((v) => (v / Math.max(...size)) * 2);
  const t = Math.min(0.022, h * 0.12, l * 0.1, w * 0.1);
  const rigid = product === "Rigid boxes",
    mailer = product === "Mailers";
  const foil = finish === "Gold foil",
    gloss = finish === "Gloss";
  const grain = paperTexture();
  const paper = new T.MeshStandardMaterial({
    color: hex,
    map: grain,
    bumpMap: grain,
    bumpScale: gloss ? 0.0004 : 0.003,
    roughness: gloss ? 0.25 : 0.86,
  });
  const tray = paper.clone();
  if (rigid)
    tray.color =
      hex === "#ed5021"
        ? new T.Color("#791634")
        : new T.Color(hex).multiplyScalar(0.48);
  const print = printTexture(
    rigid ? "Sola" : mailer ? "Moro" : "Olea",
    rigid || mailer ? l / w : l / h,
    foil,
    hex === "#ffedce",
  );
  const ink = new T.MeshStandardMaterial({
    map: print,
    transparent: true,
    roughness: foil ? 0.28 : paper.roughness,
    metalness: foil ? 0.25 : 0,
    depthWrite: false,
  });
  const shade = contactTexture();
  const shadow = new T.MeshBasicMaterial({
    map: shade,
    transparent: true,
    depthWrite: false,
  });
  const parts: T.BufferGeometry[] = [];
  const edges: T.Mesh[] = [];
  function face(
    parent: T.Object3D,
    a: number,
    b: number,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    rx: number,
  ) {
    const geometry = new T.PlaneGeometry(a, b);
    parts.push(geometry);
    const part = new T.Mesh(geometry, mat);
    part.rotation.x = rx;
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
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
    const geometry = new RoundedBoxGeometry(a, b, c, 1, t * 0.27);
    parts.push(geometry);
    const part = new T.Mesh(geometry, mat);
    geometry.computeBoundingBox();
    edges.push(part);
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
  panel(base, l, t, w, 0, 0, 0, tray);
  const footprint = face(
    base,
    l * 1.6,
    w * 1.6,
    shadow,
    0.008,
    -t * 0.6,
    0.008,
    -Math.PI / 2,
  );

  const front = hinge(base, 0, 0, w / 2),
    back = hinge(base, 0, 0, -w / 2),
    left = hinge(base, -l / 2, 0, 0),
    right = hinge(base, l / 2, 0, 0);
  for (const wall of [front, back]) panel(wall, l + t, h, t, 0, h / 2, 0, tray);
  for (const wall of [left, right]) panel(wall, t, h, w - t, 0, h / 2, 0, tray);

  const band = unfold
    ? new T.MeshStandardMaterial({
        map: mailerBand(),
        transparent: true,
        depthWrite: false,
      })
    : null;
  if (band) face(front, l, h, band, 0, h / 2, t * 0.56, 0);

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
      panel(
        lid,
        t,
        h * 0.33,
        w + extra - 2 * t,
        d * (l / 2 + t),
        -h * 0.165,
        w / 2,
      );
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
  const lining = liningTexture();
  const insidePrint = unfold ? [mailerLining(false), mailerLining(true)] : [];
  const inner = new T.MeshStandardMaterial({
    map: insidePrint[0] ?? lining,
    color: unfold
      ? 0xffffff
      : new T.Color(hex).lerp(new T.Color("#fff2e2"), 0.42),
  });
  const insideLid = unfold
    ? new T.MeshStandardMaterial({ map: insidePrint[1] })
    : inner;
  panel(base, l - t, t * 0.15, w - t, 0, t * 0.52, 0, inner);
  for (const d of [-1, 1]) {
    panel(base, l, t * 0.18, t * 0.5, 0, t * 0.56, (d * w) / 2, crease);
    panel(base, t * 0.5, t * 0.18, w, (d * l) / 2, t * 0.56, 0, crease);
  }
  const wings = [-1, 1].map((d) => {
    const pivot = hinge(
      mailer ? lid : base,
      d * (l / 2 - t * 1.2),
      mailer ? 0 : h - t,
      mailer ? w / 2 : 0,
    );
    if (!rigid) {
      const span = Math.min(l * 0.42, h * 0.78);
      panel(pivot, t, span, w * 0.89, 0, -span / 2, 0, mailer ? paper : inner);
    }
    return pivot;
  });
  if (mailer) {
    panel(lid, l, t * 0.3, t * 0.65, 0, 0, 0, crease);
    panel(lid, l * 0.94, t * 0.3, t * 0.65, 0, 0, w - t, crease);
    panel(lid, l * 0.97, t * 0.15, w * 0.95, 0, -t * 0.05, w / 2, insideLid);
    for (const d of [-1, 1])
      panel(
        lid,
        l * 0.18,
        t * 0.35,
        t * 0.9,
        d * l * 0.34,
        -t * 0.2,
        0.93 * w,
        crease,
      );
  }
  const artwork =
    rigid || mailer
      ? face(lid, l, w, ink, 0, t * 1.04, w / 2, -Math.PI / 2)
      : face(front, l * 0.97, h * 0.97, ink, 0, h / 2, t * 0.55, 0);
  // Simulate the long reflection of a studio strip light on the coated face.
  const highlight = new T.ShaderMaterial({
    uniforms: {
      band: { value: 0 },
      mask: { value: print },
      foil: { value: foil },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 at;
      void main(){
        at=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 at; uniform float band; uniform sampler2D mask; uniform bool foil;
      void main(){
        float d=abs(at.x+at.y*.28-band);
        float light=.09*(1.-smoothstep(.0,.45,d))+.21*(1.-smoothstep(.065,.13,d));
        if(foil) light*=texture2D(mask,at).a*2.;
        gl_FragColor=vec4(1.,.98,.87,light);
      }`,
  });
  const gleam = new T.Mesh(artwork.geometry, highlight);
  gleam.renderOrder = 2;
  artwork.parent!.add(gleam);
  gleam.position.copy(artwork.position);
  gleam.rotation.copy(artwork.rotation);
  // Fit the moving panels in camera space, including the fully unfolded sheet.
  const bounds = new T.Box3(),
    box = new T.Box3(),
    matrix = new T.Matrix4(),
    center = new T.Vector3();
  camera.updateMatrixWorld();
  function frameProduct() {
    root.updateMatrixWorld();
    bounds.makeEmpty();
    for (const mesh of edges) {
      matrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld);
      bounds.union(box.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix));
    }
    bounds.getCenter(center);
    const aspect = (el.clientWidth || 1) / (el.clientHeight || 1);
    const halfHeight =
      Math.max(
        (bounds.max.x - bounds.min.x) / aspect,
        bounds.max.y - bounds.min.y,
      ) * 0.595;
    camera.top = center.y + halfHeight;
    camera.bottom = center.y - halfHeight;
    camera.left = center.x - halfHeight * aspect;
    camera.right = center.x + halfHeight * aspect;
    camera.updateProjectionMatrix();
  }
  let dirty = true;
  const resize = () => {
    dirty = true;
    const x = el.clientWidth || 1,
      y = el.clientHeight || 1;
    renderer.setSize(x, y, false);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();
  let last: number | undefined,
    opening = initial.lift / 100,
    printed = initial.printed,
    angle = -0.55 + spin.current + (initial.turn * Math.PI) / 2;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    last = e.clientX;
  };
  canvas.onpointermove = (e) => {
    if (last !== undefined) {
      spin.current += (e.clientX - last) * 0.012;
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
    const speed = still
      ? 1
      : 1 - Math.exp(-Math.min(80, now - prev) / (unfold ? 170 : 100));
    prev = now;
    const delta = -0.55 + (state.turn * Math.PI) / 2 + spin.current - angle;
    if (
      !dirty &&
      printed === state.printed &&
      Math.abs(delta) < 0.0001 &&
      Math.abs(state.lift / 100 - opening) < 0.0001
    )
      return;
    dirty = false;
    printed = artwork.visible = state.printed;
    angle += delta * speed;
    opening += (state.lift / 100 - opening) * speed;
    const flat = unfold ? Math.max(0, (opening - 0.48) / 0.52) : 0;
    tab.rotation.x = (-Math.PI / 2) * Math.min(1, opening * 3);
    wings.forEach((wing, i) => {
      const swing = mailer
        ? -Math.min(1, opening * 1.3)
        : 1 - Math.max(0, opening - 0.25) * 1.7;
      wing.rotation.z = ((i === 0 ? 1 : -1) * swing * Math.PI) / 2;
    });
    footprint.visible = flat < 0.1;
    shadow.opacity = 1 - Math.min(1, flat * 10);

    front.rotation.x = left.rotation.z = (flat * Math.PI) / 2;
    back.rotation.x = right.rotation.z = (-flat * Math.PI) / 2;
    lid.rotation.x = rigid
      ? 0
      : (-(unfold ? Math.min(1, opening / 0.48) : opening * 1.15) * Math.PI) /
        2;
    lid.position.y = h + (rigid ? opening * (h * 0.36 + w * 0.64) : 0);
    base.position.y = -h / 2 + (flat * h) / 2;
    if (rigid) {
      const clearance = Math.max(0, opening * (h * 0.36 + w * 0.64) - h * 0.33);
      lid.position.z = -clearance * 0.58;
      lid.rotation.y = 0.22 * Math.min(1, clearance / w);
    }
    base.position.z = (flat * w) / 2;
    // Turn the long flat sheet across the workbench without losing the drag angle.
    root.rotation.y = angle - flat * (Math.PI / 2 - 0.55);
    root.rotation.x = flat * (Math.PI / 2 - Math.atan2(6.2, 9));
    gleam.visible = gloss || (foil && printed);
    highlight.uniforms.band.value = 0.64 + 0.65 * Math.sin(angle + opening);
    frameProduct();
    renderer.render(scene, camera);
  }
  animate(performance.now());
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    intersection.disconnect();
    parts.forEach((g) => g.dispose());
    paper.dispose();
    tray.dispose();
    ink.dispose();
    highlight.dispose();
    shadow.dispose();
    print.dispose();
    grain.dispose();
    shade.dispose();
    crease.dispose();
    inner.dispose();
    if (unfold) insideLid.dispose();
    insidePrint.forEach((texture) => texture.dispose());
    band?.map?.dispose();
    band?.dispose();
    lining.dispose();
    renderer.dispose();
    canvas.onpointerdown =
      canvas.onpointermove =
      canvas.onlostpointercapture =
        null;
  };
}
