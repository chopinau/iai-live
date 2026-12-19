import * as T from "three";
import { surface, text, greetingLines, portrait, burst } from "./art.js";
import { collector, paw } from "./cards.js";
import { config, styles } from "./config.js";
const pi = Math.PI,
  reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
const ease = (x) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
function stock(left) {
  const c = surface(920, 1120),
    g = c.createLinearGradient(left ? 920 : 0, 0, left ? 0 : 920, 0);
  [
    [0, "#987850"],
    [0.039, "#d6c2a0"],
    [0.12, "#f3e6cb"],
    [0.46, "#fff7e4"],
    [1, "#f4e6cb"],
  ].forEach(([i, t]) => g.addColorStop(i, t));
  c.fillStyle = g;
  c.fillRect(0, 0, 920, 1120);
  for (let i = 0; i < 32000; i++) {
    c.fillStyle = i % 2 ? "#8154250b" : "#ffffff4a";
    c.fillRect(
      Math.random() * 920,
      Math.random() * 1120,
      1 + Math.random() * 2,
      1.4,
    );
  }
  c.lineWidth = 2;
  c.strokeStyle = "#b79353";
  c.strokeRect(45, 42, 830, 1036);
  c.lineWidth = 1;
  c.strokeRect(52, 49, 816, 1022);
  for (const x of [54, 866])
    for (const y of [52, 1068]) {
      c.fillStyle = "#a07138";
      burst(c, x, y, 12);
    }
  return c;
}
function page(p, i) {
  const c = stock(true);
  const ink = "#163f36",
    sepia = "#8b5c34";
  text(c, "F R I E N D S     /     " + config.year, 130, 34, sepia);
  portrait(c, p.crop, 460, 295, 111);
  for (const r of [116, 124]) {
    c.strokeStyle = "#ab7941";
    c.lineWidth = r === 116 ? 4 : 1.6;
    c.beginPath();
    c.arc(460, 295, r, 0, 2 * pi);
    c.stroke();
  }
  text(
    c,
    /^(Dear|To) /i.test(p.to) ? p.to + "," : "Dear " + p.to + ",",
    519,
    82,
    ink,
    "italic",
    675,
  );
  greetingLines(c, p.wish, 684, 675, 236, 55, "#463527");
  c.fillStyle = sepia;
  burst(c, 460, 839, 13);
  text(c, "Love, " + p.name, 939, 73, "#953e2d", "italic", 660);
  paw(c, 732, 992, 92, p.stamp || 0);
  text(c, "—   " + String(i + 1).padStart(2, "0") + "   —", 1033, 32, sepia);
  return c.canvas;
}
function reverse(p) {
  const c = surface(900, 1270);
  c.fillStyle = "#f8efd6";
  c.fillRect(0, 0, 900, 1270);
  for (const k of [22, 35, 54]) {
    c.strokeStyle = k === 22 ? "#204d40" : "#a47336";
    c.lineWidth = k === 22 ? 17 : 3;
    c.strokeRect(k, k, 900 - 2 * k, 1270 - 2 * k);
  }
  text(c, "C H R I S T M A S    P O S T", 157, 36, "#865529");
  portrait(c, p.crop, 450, 344, 132);
  text(c, p.name, 609, 119, "#123c32", "italic", 710);
  text(c, p.trait, 683, 50, "#743726");
  c.fillStyle = "#b28a49";
  burst(c, 450, 761, 16);
  text(
    c,
    p.answer
      ? p.question.toUpperCase()
      : p.secret
        ? "A   N O T E   F O R   Y O U"
        : "M Y    W I S H",
    842,
    36,
    "#875126",
  );
  greetingLines(
    c,
    p.answer || p.secret || p.wish,
    989,
    687,
    229,
    60,
    "#183b32",
  );
  text(
    c,
    styles[p.finish][0] +
      "   ·   " +
      (p.made
        ? new Date(p.made).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : config.year),
    1185,
    37,
    "#926135",
  );
  return c.canvas;
}
function film() {
  const c = surface(720, 900);
  const g = c.createLinearGradient(0, 0, 830, 445);
  [
    [0, "#fff9"],
    [0.03, "#fffcf52a"],
    [0.18, "#ffffff05"],
    [0.36, "#ffffff01"],
    [0.45, "#fff2"],
    [0.57, "#ffffff03"],
    [0.61, "#ffffff12"],
    [0.85, "#fff0"],
    [1, "#fffcf536"],
  ].forEach(([t, s]) => g.addColorStop(t, s));
  c.fillStyle = g;
  c.fillRect(0, 0, 720, 900);
  c.strokeStyle = "#ffffffcc";
  c.lineWidth = 6;
  c.strokeRect(2, 2, 716, 896);
  c.fillStyle = "#ffffff9a";
  c.fillRect(0, 0, 720, 9);
  c.setLineDash([7, 7]);
  c.strokeStyle = "#e8e7cf99";
  c.lineWidth = 3;
  c.strokeRect(11, 9, 698, 880);
  return c.canvas;
}
function blank() {
  const c = stock(false);
  c.fillStyle = "#8a6f482d";
  c.fillRect(146, 132, 650, 872);
  c.strokeStyle = "#97774388";
  c.lineWidth = 3;
  c.strokeRect(146, 132, 650, 872);
  text(c, "C H R I S T M A S    E D I T I O N", 105, 29, "#764a28");
  text(c, "i a i . p e t", 1051, 32, "#764a28");
  return c.canvas;
}
const tex = (canvas) => {
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const basic = (color, extra = {}) =>
  new T.MeshBasicMaterial({ color, ...extra });
const mapped = (canvas, extra = {}) =>
  basic(0xffffff, { map: tex(canvas), ...extra });
function paint(mesh, image) {
  // The initial blank sheet and the two faces have different GPU allocation sizes.
  mesh.material.map.dispose();
  mesh.material.map = tex(image);
  mesh.material.needsUpdate = true;
}
function geometry(parent, shape, material, x, y, z) {
  const obj = new T.Mesh(shape, material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
const slab = (holder, w, h, d, m, x, y, z) =>
  geometry(holder, new T.BoxGeometry(w, h, d), m, x, y, z);
const plane = (holder, w, h, m, x, y, z) =>
  geometry(holder, new T.PlaneGeometry(w, h), m, x, y, z);
function create3D(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-4.82, 4.82, 3.07, -3.07, 0.1, 60);
  camera.position.z = 15;
  const root = new T.Group();
  world.add(root);
  const lamp = new T.DirectionalLight(0xfff1cd, 2.1);
  lamp.position.set(-3, 5, 7);
  world.add(lamp, new T.HemisphereLight(0xfff9e8, 0xa3b8a2, 1.85));
  const metal = new T.MeshPhongMaterial({
    color: 0xd69c50,
    specular: 0xfff5c0,
    shininess: 48,
  });
  const leather = new T.MeshStandardMaterial({
    color: 0x14493c,
    roughness: 0.8,
  });
  slab(root, 8.71, 5.18, 0.22, leather, 0, 0, -0.36);
  for (const side of [-1, 1]) {
    const x = 2.09 * side;
    slab(root, 4.14, 4.9, 0.22, basic(0xc59f63), x, 0, -0.125);
    for (let n = 0; n < 6; n++)
      slab(
        root,
        4.135 + n * 0.004,
        4.89 + n * 0.003,
        0.019,
        basic(n % 2 ? 0xffeccb : 0xe9d4b1),
        x,
        0,
        -0.031 - n * 0.034,
      );
    for (let i = 0; i < 2; i++)
      slab(
        root,
        4.2,
        0.018,
        0.012,
        metal,
        side * 2.14,
        (i ? 1 : -1) * 2.534,
        -0.243,
      );
    slab(root, 0.019, 5.05, 0.012, metal, side * 4.272, 0, -0.243);
  }
  slab(root, 0.18, 5.12, 0.21, leather, 0, 0, -0.13);
  const paper = blank(),
    left = plane(root, 4.14, 4.9, mapped(stock(true).canvas), -2.09, 0, 0);
  plane(root, 4.14, 4.9, mapped(paper), 2.09, 0, 0);
  for (const y of [-1.68, 0, 1.68]) {
    for (const x of [-0.267, 0.267]) {
      geometry(
        root,
        new T.CircleGeometry(0.108, 32),
        basic(0x65401e),
        x,
        y,
        0.008,
      );
      geometry(root, new T.RingGeometry(0.075, 0.108, 40), metal, x, y, 0.015);
    }
    geometry(
      root,
      new T.TorusGeometry(0.267, 0.043, 12, 44, pi),
      metal,
      0,
      y,
      0.023,
    ).rotation.x = pi / 2;
  }
  const holder = new T.Group();
  root.add(holder);
  slab(holder, 2.65, 3.74, 0.041, metal, 0, 0, 0);
  const front = plane(holder, 2.65, 3.74, mapped(paper), 0, 0, 0.022);
  const back = plane(holder, 2.65, 3.74, mapped(paper), 0, 0, -0.022);
  back.rotation.y = pi;
  const plastic = plane(
    root,
    2.92,
    3.31,
    mapped(film(), {
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    2.135,
    -0.27,
    0.115,
  );
  const glint = plane(
    root,
    2.91,
    3.3,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { sweep: { value: -1 } },
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 v;uniform float sweep;void main(){float k=max(0.,1.-abs(v.x-.44*v.y-sweep)*3.6);gl_FragColor=vec4(1.,.99,.86,k*k*.35);}",
    }),
    2.135,
    -0.27,
    0.12,
  );
  glint.renderOrder = 3;
  const shadow = plane(
    root,
    2.7,
    3.73,
    basic(0x43280c, { transparent: true, opacity: 0.22, depthWrite: false }),
    2.16,
    -0.08,
    0.015,
  );
  const curl = new T.PlaneGeometry(4.14, 4.9, 48, 2);
  const sheet = geometry(
    root,
    curl,
    mapped(paper, { side: T.DoubleSide }),
    0,
    0,
    0.16,
  );
  sheet.frustumCulled = false;
  sheet.visible = false;
  const pos = curl.attributes.position,
    uv = curl.attributes.uv;
  let roll = 0,
    tilt = 0,
    mode = "idle",
    end = 0;
  const draw = () => renderer.render(world, camera);
  function resize() {
    if (!canvas.clientWidth) return;
    const d = Math.min(devicePixelRatio, 2.4);
    renderer.setSize(
      Math.min(1900, Math.round(canvas.clientWidth * d)),
      Math.min(1210, Math.round(canvas.clientHeight * d)),
      false,
    );
    draw();
  }
  new ResizeObserver(resize).observe(canvas);
  function frame(kind, t, sign = 1) {
    mode = kind;
    end = t;
    const f = ease(t),
      a = kind === "flip" ? f : kind === "return" ? 1 - f : 0;
    let x = 2.135 * (1 - a),
      y = -0.035,
      z = 0.057 + 1.12 * a,
      r = -0.055 * a,
      s = 1 + 0.39 * a,
      angle = a * pi,
      rx = 0,
      zoom = 1,
      shift = 0;
    sheet.visible = kind === "turn" && t < 1;
    if (kind === "turn") {
      const t2 = sign === 1 ? f : 1 - f;
      for (let i = 0; i < pos.count; i++) {
        const u = uv.getX(i),
          b = pi * t2 - 0.47 * Math.sin(pi * t2) * u;
        pos.setX(i, 0.021 * Math.cos(b) + u * 4.14 * Math.cos(b));
        pos.setZ(i, 4.14 * u * Math.sin(b) + 0.21 * Math.sin(t2 * pi));
      }
      pos.needsUpdate = true;
    }
    if (kind === "insert") {
      const align = ease((t - 0.11) / 0.35),
        drop = ease((t - 0.46) / 0.43),
        air = 1 - ease((t - 0.15) / 0.31);
      x = 0.08 + 2.055 * align;
      y =
        -0.035 +
        3.35 * align * (1 - drop) -
        0.04 * Math.sin(pi * ease((t - 0.89) / 0.11));
      z = 0.057 + 1.1 * air;
      rx = -0.17 * air;
      r = -0.13 * (1 - align);
      s = 1 + 0.2 * air;
      const lift = ease((t - 0.09) / 0.35) * (1 - ease((t - 0.48) / 0.5));
      zoom = 1 - 0.33 * lift;
      shift = -1.05 * lift;
    }
    if (kind === "return" || kind === "flip") {
      const lift = Math.sin(pi * f);
      z += 1.1 * lift;
      y += 1.5 * lift;
      rx = -0.075 * lift;
    }
    holder.position.set(x, y, z);
    holder.rotation.set(rx, angle, r);
    holder.scale.setScalar(s);
    shadow.position.set(x + 0.05 + z * 0.09, y - 0.04 - z * 0.09, 0.014);
    shadow.material.opacity = 0.21 / (1 + z * 5);
    plastic.rotation.x = kind === "insert" ? Math.sin(t * pi) * -0.018 : 0;
    glint.material.uniforms.sweep.value =
      kind === "insert" ? -1 + 2.8 * ease((t - 0.69) / 0.31) : -1;
    root.scale.setScalar(zoom);
    root.position.y = shift;
    root.rotation.set(-0.21 + tilt, 0.045 + roll, 0.034);
    draw();
  }
  function set(data, old, dir) {
    paint(left, data[0]);
    paint(front, data[1]);
    paint(back, data[2]);
    if (old) {
      const c = surface(920, 1120);
      c.drawImage(paper, 0, 0);
      c.drawImage((dir === 1 ? old : data)[1], 177, 140, 588, 856);
      paint(sheet, c.canvas);
    }
  }
  function tiltTo(x, y) {
    if (reduced) return;
    roll = x * 0.11;
    tilt = y * 0.085;
    frame(mode, end);
  }
  return { set, frame, resize, tiltTo };
}
function flatBook(canvas) {
  canvas.hidden = true;
  const flat = document.getElementById("simpleBook");
  flat.hidden = false;
  let assets,
    back = false;
  const [letter, card] = flat.children;
  return {
    resize() {},
    tiltTo() {},
    set(data) {
      assets = data;
      letter.src = data[0].toDataURL();
      card.src = data[1].toDataURL();
      back = false;
    },
    frame(kind, t) {
      const flipped =
        kind === "flip" ? t > 0.5 : kind === "return" ? t < 0.5 : false;
      if (flipped !== back) {
        back = flipped;
        card.src = assets[back ? 2 : 1].toDataURL();
      }
      card.style.transform =
        kind === "insert"
          ? "translateY(" + -35 * (1 - t) + "%) rotate(" + (1 - t) * 12 + "deg)"
          : "scaleX(" +
            (kind === "flip" || kind === "return"
              ? Math.abs(Math.cos(Math.PI * t))
              : 1) +
            ")";
    },
  };
}
export function createBinder(canvas, art) {
  let machine;
  try {
    machine = create3D(canvas);
  } catch {
    machine = flatBook(canvas);
  }
  let seq = 0,
    assets;
  function run(kind, dir = 1) {
    const id = ++seq,
      now = performance.now(),
      duration = reduced
        ? 0
        : { insert: 1950, flip: 790, return: 850, turn: 670 }[kind] || 0;
    return new Promise((resolve) => {
      function tick(time) {
        if (id !== seq) return resolve(false);
        const t = duration ? Math.min(1, (time - now) / duration) : 1;
        machine.frame(kind, t, dir);
        if (t < 1) requestAnimationFrame(tick);
        else resolve(true);
      }
      tick(now);
    });
  }
  return {
    show(p, i, kind, dir = 1) {
      const previous = assets;
      assets = [page(p, i), collector(p, art.alpine), reverse(p)];
      machine.resize();
      machine.set(assets, previous, dir);
      return run(kind, dir);
    },
    run,
    tilt: machine.tiltTo,
    cancel() {
      seq++;
      assets = null;
    },
  };
}
