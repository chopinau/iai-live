// The z axis points towards the reader. All paper pieces have their own hinge.
import * as T from "three";
import { surface, burst, text, portrait } from "./art.js";
import { paw } from "./cards.js";
import { config } from "./config.js";
const pi = Math.PI,
  tau = 2 * pi,
  cream = "#fff4d9",
  forest = "#103e36",
  ruby = "#93232e";
const clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)),
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
const circle = (c, x, y, r, fill) => {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = fill;
  c.fill();
};
const gold = (c) => {
  const g = c.createLinearGradient(0, 0, c.canvas.width, c.canvas.height);
  ["#a96826", "#ffeda6", "#c49345", "#fff6bd", "#c68c40", "#ffe6a3"].forEach(
    (v, i) => g.addColorStop(i / 5, v),
  );
  return g;
};
function border(c) {
  const { width: w, height: h } = c.canvas;
  c.strokeStyle = gold(c);
  for (const b of [13, 26, 34]) {
    c.lineWidth = b === 13 ? 11 : 2;
    c.strokeRect(b, b, w - 2 * b, h - 2 * b);
  }
  for (const x of [58, w - 58])
    for (const y of [58, h - 58]) {
      c.fillStyle = gold(c);
      burst(c, x, y, 17);
    }
}
function inside(bg) {
  const c = surface(1650, 1050);
  c.drawImage(bg, 0, 0, 1650, 1050);
  const g = c.createLinearGradient(0, 635, 0, 1050);
  g.addColorStop(0, "#23130c00");
  g.addColorStop(1, "#36191788");
  c.fillStyle = g;
  c.fillRect(0, 635, 1650, 415);
  border(c);
  return c.canvas;
}
function outside(name) {
  const c = surface(1650, 1050);
  c.fillStyle = forest;
  c.fillRect(0, 0, 1650, 1050);
  const foil = gold(c);
  border(c);
  for (let i = 0; i < 165; i++) {
    c.fillStyle = foil;
    burst(
      c,
      80 + ((i * 83) % 1490),
      65 + ((i * 137) % 925),
      i % 11 === 1 ? 15 : 3,
    );
  }
  c.strokeStyle = foil;
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(30, 30);
  c.lineTo(825, 598);
  c.lineTo(1620, 30);
  c.stroke();
  for (const [r, color] of [
    [152, "#59121b"],
    [147, "#ca5040"],
    [139, ruby],
    [119, foil],
    [114, "#ae3029"],
  ])
    circle(c, 825, 565, r, color);
  paw(c, 825, 568, 180, 0, foil);
  text(c, "A Christmas wish", 287, 154, cream, "italic", 1200);
  text(c, "From " + name, 853, 111, foil, "italic", 1190);
  return c.canvas;
}
function floorTexture() {
  const c = surface(1650, 1050);
  const g = c.createLinearGradient(0, 0, 0, 1050);
  ["#93846b", "#f3e8d2", "#fffcf0", "#f7e9cb"].forEach((a, i) =>
    g.addColorStop(i / 3, a),
  );
  c.fillStyle = g;
  c.fillRect(0, 0, 1650, 1050);
  for (let i = 0; i < 20000; i++) {
    c.fillStyle = "#804f230b";
    c.fillRect(Math.random() * 1650, Math.random() * 1050, 1.7, 3);
  }
  border(c);
  c.save();
  c.translate(825, 835);
  c.scale(1, 1.44);
  c.translate(-825, -835);
  text(c, "Merry Christmas!", 875, 138, ruby, "italic", 1085);
  c.restore();
  for (const sign of [-1, 1])
    for (const [x, r] of [
      [617, 35],
      [710, 16],
      [562, 12],
    ]) {
      c.fillStyle = "#b6823b";
      burst(c, 825 + sign * x, 831 + (r === 16 ? 26 : 0), r);
    }
  for (let i = 0; i < 41; i++) {
    c.fillStyle = "#c68e4670";
    burst(c, 85 + i * 37, 390 + Math.cos(i * 5) * 205, 3 + (i % 10));
  }
  return c.canvas;
}
function cameo(p, side) {
  const c = surface(850, 1000),
    foil = gold(c),
    color = side === -1 ? ruby : forest;
  // Embossed oval with a real user photo and a separate, clickable second place.
  c.save();
  c.translate(425, 468);
  c.scale(1, 1.085);
  for (const [r, shade] of [
    [382, "#683117"],
    [378, foil],
    [355, cream],
    [345, color],
    [336, foil],
    [330, forest],
  ])
    circle(c, 0, 0, r, shade);
  c.beginPath();
  c.arc(0, 0, 326, 0, tau);
  c.clip();
  if (p) {
    if (p.cut) {
      let g = c.createLinearGradient(0, -315, 0, 340);
      g.addColorStop(0, "#ffebbe");
      g.addColorStop(1, "#d88955");
      c.fillStyle = g;
      c.fillRect(-340, -340, 680, 680);
      for (let k = 0; k < 42; k++) {
        c.fillStyle = "#fff1b757";
        c.rotate(tau / 42);
        c.beginPath();
        c.moveTo(0, 15);
        c.lineTo(-12, -350);
        c.lineTo(12, -350);
        c.fill();
      }
      c.shadowColor = "#351d1880";
      c.shadowBlur = 22;
      c.drawImage(p.cut, -346, -333, 692, 691);
    } else c.drawImage(p.crop, -336, -336, 672, 672);
  } else {
    const g = c.createRadialGradient(0, 0, 30, 0, 0, 340);
    g.addColorStop(0, "#236f5c");
    g.addColorStop(1, "#0a3532");
    circle(c, 0, 0, 337, g);
    c.strokeStyle = "#f8d38a";
    c.setLineDash([14, 13]);
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, 0, 294, 0, tau);
    c.stroke();
    c.setLineDash([]);
    for (let j = 0; j < 18; j++) {
      c.fillStyle = cream;
      burst(
        c,
        232 * Math.cos((tau * j) / 18),
        236 * Math.sin((tau * j) / 18),
        j % 3 ? 7 : 21,
      );
    }
    c.shadowColor = "#ffd786";
    c.shadowBlur = 33;
    circle(c, 0, 0, 133, "#ffe8ae");
    c.shadowBlur = 0;
    c.strokeStyle = forest;
    c.lineCap = "round";
    c.lineWidth = 18;
    c.beginPath();
    c.moveTo(-65, 0);
    c.lineTo(65, 0);
    c.moveTo(0, -65);
    c.lineTo(0, 65);
    c.stroke();
  }
  c.restore();
  for (let i = 0; i < 74; i++) {
    const a = (tau * i) / 74;
    circle(c, 425 + 365 * Math.sin(a), 468 + 395 * Math.cos(a), 4.1, "#fff2bf");
  }
  // Velvet swallowtail ribbon with folded return ends.
  for (const d of [-1, 1]) {
    c.save();
    c.translate(425, 828);
    c.scale(d, 1);
    c.fillStyle = side < 0 ? "#741f27" : "#072e28";
    c.strokeStyle = foil;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(237, -45);
    c.lineTo(420, -69);
    c.lineTo(379, 10);
    c.lineTo(416, 100);
    c.lineTo(229, 76);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }
  c.beginPath();
  c.moveTo(103, 707);
  c.quadraticCurveTo(425, 657, 747, 707);
  c.lineTo(747, 878);
  c.quadraticCurveTo(425, 830, 103, 878);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = foil;
  c.lineWidth = 9;
  c.stroke();
  text(c, p ? p.name : "Your pet", 809, 118, cream, "italic", 575);
  return c.canvas;
}
function winterbank() {
  const c = surface(1600, 540);
  for (let i = 0; i < 34; i++) {
    const x = i * 49,
      y = 407 + Math.sin(i) * 21,
      h =
        (170 + Math.sin(i * 321) * 81 + Math.cos(i * 14) * 40) *
        (i < 6 || i > 27 ? 1.37 : 0.82);
    for (let j = 0; j < 7; j++) {
      const width = h * (0.04 + j * 0.031),
        top = y - h + j * h * 0.11;
      for (const [offset, fill] of [
        [0, ["#336761", "#184841", "#608c7f"][i % 3]],
        [-6, "#fff6df"],
      ]) {
        c.fillStyle = fill;
        c.beginPath();
        c.moveTo(x, top + offset);
        c.lineTo(x + width, top + h * 0.28 + offset);
        c.lineTo(x, top + h * (offset ? 0.17 : 0.31));
        c.lineTo(x - width, top + h * 0.28 + offset);
        c.fill();
      }
    }
  }
  c.fillStyle = "#fff7e7";
  c.beginPath();
  c.moveTo(0, 341);
  c.bezierCurveTo(412, 270, 832, 527, 1600, 294);
  c.lineTo(1600, 540);
  c.lineTo(0, 540);
  c.fill();
  return c.canvas;
}
function lightMap() {
  const c = surface(128),
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  [
    [0, "#fffbd8"],
    [0.11, "#ffdf98cc"],
    [0.34, "#ffbd515a"],
    [1, "#ff971700"],
  ].forEach(([v, t]) => g.addColorStop(v, t));
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return c.canvas;
}
const plain = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide });
const stock = (color) =>
  new T.MeshStandardMaterial({
    color,
    roughness: 0.62,
    metalness: 0.08,
    side: T.DoubleSide,
    flatShading: true,
  });
function tex(image) {
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function print(image) {
  return new T.MeshBasicMaterial({
    map: tex(image),
    side: T.DoubleSide,
    alphaTest: 0.46,
  });
}
function at(root, node, x = 0, y = 0, z = 0) {
  node.position.set(x, y, z);
  root.add(node);
  return node;
}
function part(root, geo, mat, x, y, z) {
  return at(root, new T.Mesh(geo, mat), x, y, z);
}
function block(root, w, h, d, mat, x, y, z) {
  return part(root, new T.BoxGeometry(w, h, d), mat, x, y, z);
}
function page(root, w, h, image, z = 0) {
  return part(root, new T.PlaneGeometry(w, h), print(image), 0, h / 2, z);
}
function star(root, size, x, y, z) {
  const vertices = [],
    colors = [];
  for (let i = 0; i < 10; i++) {
    vertices.push(0, 0, 0.31 * size);
    for (let j = i; j <= i + 1; j++) {
      const r = (j % 2 ? 0.445 : 1) * size;
      vertices.push(r * Math.sin((j * pi) / 5), r * Math.cos((j * pi) / 5), 0);
    }
    const tint = new T.Color(i % 2 ? "#f0a33e" : "#fff5af");
    for (let v = 0; v < 3; v++) colors.push(tint.r, tint.g, tint.b);
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geom.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return part(
    root,
    geom,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    x,
    y,
    z,
  );
}
function shade(root, x, z, w, d) {
  const c = surface(128);
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 63);
  g.addColorStop(0, "#3b2217a9");
  g.addColorStop(1, "#42251100");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const plane = part(
    root,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: tex(c.canvas),
      transparent: true,
      depthWrite: false,
    }),
    x,
    0.012,
    z,
  );
  plane.rotation.x = -pi / 2;
}
function pleat(root, r, h, y, tier) {
  const pts = [],
    cols = [],
    count = 40;
  const add = (a, b, c, color) => {
    pts.push(...a, ...b, ...c);
    const k = new T.Color(color);
    for (let n = 0; n < 3; n++) cols.push(k.r, k.g, k.b);
  };
  const rim = (j, f, offset) => [
    Math.sin((j * tau) / count) * r * f * (j % 2 ? 0.77 : 1),
    y + (j % 2 ? 0.11 : 0) + offset,
    Math.cos((j * tau) / count) * r * f * (j % 2 ? 0.77 : 1),
  ];
  const top = [0, y + h, 0];
  for (let i = 0; i < count; i++) {
    const a = rim(i, 1, 0),
      b = rim(i + 1, 1, 0),
      u = rim(i, 0.942, 0.068),
      v = rim(i + 1, 0.942, 0.068);
    add(a, b, v, i % 2 ? "#dd9d42" : "#ffec9a");
    add(a, v, u, i % 2 ? "#dd9d42" : "#ffec9a");
    add(
      u,
      v,
      top,
      i % 2
        ? ["#1a694d", "#237354", "#258059"][tier % 3]
        : ["#093f36", "#104a3f", "#0e4939"][tier % 3],
    );
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geom.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  const m = part(
    root,
    geom,
    new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
    0,
    0,
    0,
  );
  m.rotation.y = tier * 0.19;
}
function string(root, pts, radius, mat) {
  return part(
    root,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts),
      Math.max(12, pts.length * 2),
      radius,
      5,
      false,
    ),
    mat,
    0,
    0,
    0,
  );
}
function buildTree(tree, halo) {
  block(tree, 0.21, 0.69, 0.21, stock("#6d4224"), 0, 0.33, 0);
  const red = stock("#bb1e2a"),
    yellow = stock("#f8b54d"),
    bulb = plain("#fff5ba"),
    wire = plain("#f6bd65"),
    geo = new T.SphereGeometry(1, 12, 10);
  for (let k = 0; k < 6; k++) {
    const r = 1.21 - 0.147 * k,
      y = 0.34 + 0.531 * k;
    pleat(tree, r, 1.42 - 0.075 * k, y, k);
    const pts = [];
    const count = 14 - k;
    for (let i = 0; i <= count * 2; i++) {
      const a = (i / count - 0.99) * 1.44,
        rad = r * (0.88 + 0.06 * Math.sin(i * 0.683));
      const x = Math.sin(a) * rad,
        z = Math.cos(a) * rad;
      const h =
        y + 0.24 + Math.cos(a * 4 + k) * 0.089 + 0.085 * Math.sin(a * 2);
      pts.push(new T.Vector3(x, h, z));
      const ball = part(
        tree,
        geo,
        i % 3 ? bulb : i % 2 ? red : yellow,
        x,
        h,
        z + 0.035,
      );
      ball.scale.setScalar(i % 3 ? 0.031 : 0.091 - k * 0.004);
      if (i % 3) halo(tree, x, h, z + 0.075, 0.32);
    }
    string(tree, pts, 0.009, wire);
  }
  star(tree, 0.45, 0, 4.25, 0);
  halo(tree, 0, 4.28, 0.13, 1.75);
}
function gift(g, x, z, s, tint) {
  const box = at(g, new T.Group(), x, 0, z);
  box.scale.setScalar(s);
  box.rotation.y = x * 0.39;
  shade(g, x, z, s * 1.94, s * 1.95);
  const wrap = stock(tint),
    ribbon = stock("#ffce6a");
  block(box, 1, 0.84, 0.92, wrap, 0, 0.42, 0);
  block(box, 1.065, 0.2, 0.99, wrap, 0, 0.76, 0);
  block(box, 0.16, 0.88, 1.02, ribbon, 0, 0.44, 0);
  block(box, 1.08, 0.9, 0.145, ribbon, 0, 0.445, 0);
  for (const d of [-1, 1]) {
    const loop = part(
      box,
      new T.TorusGeometry(0.145, 0.034, 6, 22),
      ribbon,
      d * 0.153,
      0.996,
      0,
    );
    loop.scale.set(1.26, 0.68, 1);
    loop.rotation.z = d * 0.39;
  }
}
export function createPostcard(canvas, background, onSpot) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-4, 4, 3, -3, 0.01, 65);
  cam.position.z = 16;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setClearColor(0, 0);
  const book = at(scene, new T.Group(), 0, -1.81, 0),
    hinge = at(book, new T.Group(), 0, 0.05, -2.06);
  at(scene, new T.HemisphereLight(0xfff6ec, 0xffd6bf, 1.8));
  at(scene, new T.DirectionalLight(0xfff6d8, 2.25), -2, 6, 4);
  const red = stock("#a5282e"),
    foil = plain("#edbc68"),
    paper = stock("#f6ddae");
  block(book, 6.65, 0.096, 4.29, red, 0, -0.13, 0);
  block(book, 6.59, 0.032, 4.22, foil, 0, -0.077, 0);
  block(book, 6.54, 0.066, 4.19, paper, 0, -0.035, 0);
  const base = part(
    book,
    new T.PlaneGeometry(6.5, 4.135),
    print(floorTexture()),
    0,
    0.003,
    0,
  );
  base.rotation.x = -pi / 2;
  block(hinge, 6.64, 4.24, 0.089, red, 0, 2.084, -0.065);
  block(hinge, 6.57, 4.19, 0.016, foil, 0, 2.08, -0.015);
  page(hinge, 6.5, 4.135, inside(background), 0.004);
  const front = page(hinge, 6.55, 4.16, outside("Miso"), -0.119);
  front.rotation.x = pi;
  const sheet = at(book, new T.Group(), 0, 0.024, -1.57);
  page(sheet, 6.39, 1.98, winterbank());
  const pine = at(book, new T.Group(), 0, 0.025, -0.48);
  const sparkles = [],
    glow = tex(lightMap());
  function halo(parent, x, y, z, size) {
    const spot = at(
      parent,
      new T.Sprite(
        new T.SpriteMaterial({
          map: glow,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
      x,
      y,
      z,
    );
    spot.scale.setScalar(size);
    sparkles.push(spot);
    return spot;
  }
  shade(book, 0, -0.45, 3.45, 2.5);
  buildTree(pine, halo);
  const frames = [];
  for (const d of [-1, 1]) {
    const socket = at(book, new T.Group(), d * 1.74, 0.032, 0.55);
    socket.rotation.y = -d * 0.14;
    shade(book, d * 1.74, 0.54, 2.61, 0.95);
    const ring = part(
      socket,
      new T.CylinderGeometry(0.932, 0.955, 0.071, 54),
      foil,
      0,
      0.054,
      0,
    );
    ring.scale.z = 0.29;
    block(socket, 1.08, 0.418, 0.091, stock("#b77a3b"), 0, 0.221, -0.02);
    block(socket, 0.99, 0.37, 0.102, stock("#76282a"), 0, 0.23, -0.023);
    const face = page(socket, 2.36, 2.8, cameo(null, d), 0.055);
    face.position.y += 0.04;
    frames.push({ socket, face });
    const t = at(book, new T.Group(), d * 2.82, 0.023, -0.73);
    for (let j = 0; j < 4; j++)
      pleat(t, 0.48 - 0.09 * j, 0.95 - j * 0.065, 0.1 + j * 0.339, j);
    star(t, 0.15, 0, 1.9, 0);
    gift(book, 2.73 * d, 0.72, 0.48, d > 0 ? "#8e2134" : "#1b6048");
    gift(book, 2.47 * d, 0.99, 0.29, d < 0 ? "#a8362a" : "#c99a44");
    gift(
      book,
      0.35 * d,
      0.74,
      d < 0 ? 0.49 : 0.356,
      d < 0 ? "#b01a24" : "#03543e",
    );
  }
  const floating = [];
  for (let i = 0; i < 19; i++) {
    const d = i % 2 ? -1 : 1,
      x = d * (0.68 + ((i * 47) % 101) / 37),
      y = 2.88 + ((i * 73) % 100) / 66;
    const item = star(hinge, 0.041 + (i % 4) * 0.02, x, y, 0.068);
    floating.push(item);
    halo(hinge, x, y, 0.08, 0.36);
  }
  const particles = new T.BufferGeometry(),
    points = new Float32Array(215 * 3);
  for (let i = 0; i < points.length; i += 3) {
    points[i] = Math.random() * 7.8 - 3.9;
    points[i + 1] = Math.random() * 5.6;
    points[i + 2] = Math.random() * 3.3 - 1.9;
  }
  particles.setAttribute("position", new T.BufferAttribute(points, 3));
  const flurries = at(
    book,
    new T.Points(
      particles,
      new T.PointsMaterial({
        color: 0xfff6e5,
        size: 0.032,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
      }),
    ),
  );
  const glowSeat = halo(frames[1].socket, 0, 1.49, 0.12, 1.46);
  let arrivalTime = -10000;
  let opened = 0,
    start = 0,
    drag,
    auto = true,
    yaw = -0.275,
    pitch = 0.442,
    goal = yaw,
    tilt = pitch,
    raf,
    playing = false,
    paired = false,
    prev = 0,
    extra = 0;
  const fit = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const px = Math.min(2.4, devicePixelRatio + 0.5, 1960 / w);
    renderer.setSize(Math.round(w * px), Math.round(h * px), false);
    const span = Math.max(8.22, (6.55 * w) / h);
    cam.left = -span / 2;
    cam.right = span / 2;
    cam.top = (span * h) / w / 2;
    cam.bottom = -cam.top;
    cam.updateProjectionMatrix();
  };
  new ResizeObserver(fit).observe(canvas);
  function tick(now) {
    if (!playing) return;
    raf = requestAnimationFrame(tick);
    if (
      document.hidden ||
      (reduced &&
        now - prev < 150 &&
        Math.abs(yaw - goal) < 0.001 &&
        Math.abs(tilt - pitch) < 0.001) ||
      canvas.closest("[hidden]") ||
      document.querySelector("dialog[open]:not(#letter)")
    )
      return;
    const dt = clamp((now - prev) / 1000, 0, 0.066);
    prev = now;
    const t = reduced ? 10 : (now - start) / 1000,
      open = ease((t - 0.17) / 1.28);
    opened = open;
    const lift = ease((t - 0.43) / 1.03);
    const angle = pi / 2 - (pi / 2 + 0.106) * open;
    hinge.rotation.x = angle;
    sheet.rotation.x = (pi / 2) * (1 - ease((t - 0.34) / 0.96));
    pine.visible = lift > 0.024;
    pine.rotation.x = (pi / 2) * (1 - lift);
    pine.scale.set(0.7 + 0.3 * lift, 0.49 + 0.51 * lift, 0.01 + 0.99 * lift);
    for (const [i, f] of frames.entries()) {
      const pop = ease((t - 0.7 - 0.11 * i) / 0.82);
      f.socket.rotation.x = (-pi / 2) * (1 - pop) - pop * 0.105;
      const arrive =
        i === 1 && !reduced && paired ? clamp((now - arrivalTime) / 825) : 1;
      const wave = Math.sin(arrive * pi);
      f.socket.rotation.y = -((i === 0 ? -1 : 1) * 0.14) + wave * 0.68;
      f.socket.position.y = 0.032 + wave * 0.3;
      f.socket.scale.setScalar(
        (0.75 + 0.25 * pop) *
          (0.54 + 0.46 * ease(arrive * 1.85) + wave * 0.075),
      );
      f.socket.visible = t > 0.48;
    }
    for (const o of book.children)
      if (
        ![pine, sheet, hinge].includes(o) &&
        o.isGroup &&
        !frames.some((f) => f.socket === o)
      ) {
        o.visible = lift > 0.07;
        if (o.userData.h === undefined) o.userData.h = o.scale.y;
        o.scale.y = o.userData.h * lift;
      }
    const idle = auto && !reduced;
    yaw += (goal + (idle ? 0.049 * Math.sin(now * 0.00052) : 0) - yaw) * 0.105;
    pitch += (tilt - pitch) * 0.12;
    book.rotation.set(
      pitch + (1 - open) * 0.55,
      yaw + (1 - open) * 0.275,
      0,
      "XYZ",
    );
    book.position.y = -1.86 * open;
    const z =
      (1 - 0.14 * (1 - open)) *
      (1 -
        0.106 * clamp((Math.abs(yaw) - 0.31) / 0.41) -
        0.06 * clamp((pitch - 0.45) / 0.21));
    book.scale.setScalar(z);
    flurries.visible = open > 0.54;
    if (!reduced) {
      for (let i = 1; i < points.length; i += 3) {
        points[i] -= dt * (0.21 + (i % 8) * 0.052 + (now < extra ? 1.33 : 0));
        if (points[i] < 0.1) points[i] = 5.25;
      }
      particles.attributes.position.needsUpdate = true;
      floating.forEach((obj, i) =>
        obj.scale.setScalar(0.9 + 0.28 * Math.sin(3.3 * t + i)),
      );
    }
    sparkles.forEach((o, i) => {
      o.material.opacity = reduced
        ? 0.82
        : 0.76 + 0.24 * Math.sin(t * 3 + i * 1.8);
    });
    glowSeat.visible = !paired;
    glowSeat.material.opacity = reduced
      ? 0.16
      : 0.14 + 0.12 * Math.cos(3.1 * t);
    renderer.render(scene, cam);
  }
  function replay() {
    auto = true;
    goal = yaw = -0.275;
    tilt = pitch = 0.442;
    start = performance.now();
    extra = start + 2450;
  }
  function set(a, b, animate = true) {
    if (b && !paired && animate === false) {
      arrivalTime = performance.now();
      goal = -0.22;
      tilt = 0.432;
      auto = true;
    }
    paired = !!b;
    for (const [i, p] of [a, b].entries()) {
      const m = frames[i].face.material.map;
      m.image = cameo(p, i === 0 ? -1 : 1);
      m.needsUpdate = true;
    }
    front.material.map.image = outside(a.name);
    front.material.map.needsUpdate = true;
    if (animate === true) replay();
    else if (animate === false) {
      start = performance.now() - 3000;
      extra = performance.now() + 1700;
    }
    fit();
    if (!playing) {
      playing = true;
      tick(performance.now());
    }
  }
  function stop() {
    playing = false;
    cancelAnimationFrame(raf);
    drag = null;
  }
  function hit(e) {
    const r = canvas.getBoundingClientRect(),
      pointer = new T.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      ),
      cast = new T.Raycaster();
    cast.setFromCamera(pointer, cam);
    return cast.intersectObject(frames[1].face, false).length > 0;
  }
  canvas.onpointerdown = (e) => {
    drag = { x: e.clientX, y: e.clientY, g: goal, p: tilt };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) {
      canvas.style.cursor = !paired && hit(e) ? "pointer" : "grab";
      return;
    }
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) {
      drag.moved = true;
      auto = false;
      goal = clamp(drag.g + (dx / canvas.clientWidth) * 2.4, -0.74, 0.74);
      tilt = clamp(drag.p + (dy / canvas.clientHeight) * 0.98, 0.17, 0.73);
    }
  };
  canvas.onpointerup = (e) => {
    if (!drag) return;
    const tap = !drag.moved;
    drag = null;
    if (tap && opened < 0.9) start -= 2400;
    else if (tap && !paired && hit(e)) onSpot();
    else if (tap) extra = performance.now() + 1800;
  };
  canvas.onpointercancel = () => (drag = null);
  return {
    set,
    stop,
    replay,
    snow() {
      extra = performance.now() + 2100;
    },
    capture() {
      const saved = [
        book.rotation.clone(),
        book.position.clone(),
        book.scale.clone(),
      ];
      const saveTime = start;
      arrivalTime = -10000;
      start = performance.now() - 5000;
      cancelAnimationFrame(raf);
      tick(performance.now());
      start = saveTime;
      book.rotation.set(0.426, -0.237, 0);
      book.position.y = -1.85;
      book.scale.setScalar(1);
      renderer.setSize(1580, 1256, false);
      cam.left = -4.11;
      cam.right = 4.11;
      cam.top = 3.268;
      cam.bottom = -3.268;
      cam.updateProjectionMatrix();
      renderer.render(scene, cam);
      const c = surface(1580, 1256);
      c.drawImage(canvas, 0, 0);
      book.rotation.copy(saved[0]);
      book.position.copy(saved[1]);
      book.scale.copy(saved[2]);
      fit();
      return c.canvas;
    },
  };
}
