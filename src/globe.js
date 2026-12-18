import { styles } from "./config.js";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const tau = Math.PI * 2;
const vector = (...coordinates) => new THREE.Vector3(...coordinates);
const basic = (color) => new THREE.MeshBasicMaterial({ color });
const enamel = (color, metalness = 0.35, roughness = 0.3) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness });
const gold = enamel(0xf1b85b, 0.84, 0.22),
  ruby = enamel(0xb31928, 0.48, 0.19),
  pine = enamel(0x10392b, 0.35, 0.34);
const white = enamel(0xc9cec4, 0, 0.87);
function mesh(parent, geometry, material, position) {
  const object = new THREE.Mesh(geometry, material);
  object.position.copy(position);
  parent.add(object);
  return object;
}
function cylinder(parent, top, bottom, height, material, position) {
  return mesh(
    parent,
    new THREE.CylinderGeometry(top, bottom, height, 96),
    material,
    position,
  );
}
function sphere(parent, radius, material, position) {
  return mesh(
    parent,
    new THREE.SphereGeometry(radius, 24, 16),
    material,
    position,
  );
}
function lightTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 80;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(40, 40, 0, 40, 40, 40);
  for (const [offset, color] of [
    [0, "#fff"],
    [0.09, "#fff7cf"],
    [0.25, "#ffba5566"],
    [1, "#ff990000"],
  ])
    gradient.addColorStop(offset, color);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 80, 80);
  return new THREE.CanvasTexture(canvas);
}
const glow = new THREE.SpriteMaterial({
  map: lightTexture(),
  opacity: 0.65,
  blending: THREE.AdditiveBlending,
  transparent: true,
  depthWrite: false,
});
function sparkle(parent, position, size) {
  const light = new THREE.Sprite(glow);
  light.position.copy(position);
  light.scale.setScalar(size);
  parent.add(light);
}
function star(parent) {
  const points = [];
  for (let index = 0; index < 10; index++) {
    const angle = (index * tau) / 10;
    const radius = index % 2 ? 0.138 : 0.325;
    points.push(vector(Math.sin(angle) * radius, Math.cos(angle) * radius, 0));
  }
  const triangles = [];
  for (let index = 0; index < 10; index++) {
    for (const side of [-1, 1])
      triangles.push(
        0,
        0,
        side * 0.114,
        ...points[index].toArray(),
        ...points[(index + 1) % 10].toArray(),
      );
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(triangles, 3),
  );
  shape.computeVertexNormals();
  const metal = gold.clone();
  metal.side = THREE.DoubleSide;
  metal.emissive.set(0x995010);
  mesh(parent, shape, metal, vector(0, 2.15, 0));
  sparkle(parent, vector(0, 2.1, -0.1), 1.36);
}
function fir(parent) {
  const blades = [],
    colors = [];
  const color = new THREE.Color();
  for (let level = 0; level < 14; level++) {
    const height = level * 0.21 - 1.05;
    const radius = 1.46 - level * 0.097;
    const count = 30 - level;
    for (let branch = 0; branch < count; branch++) {
      const angle =
        (branch * tau) / count + level * 1.94 + Math.random() * 0.09;
      const length = radius * (0.86 + 0.16 * Math.random());
      const radial = vector(Math.cos(angle), 0, Math.sin(angle));
      const lateral = vector(-radial.z, 0, radial.x);
      for (let joint = 0; joint < 14; joint++) {
        const fraction = joint / 14;
        const center = radial
          .clone()
          .multiplyScalar(length * (0.16 + 0.84 * fraction));
        center.y = height + 0.3 * (1 - fraction) + 0.04 * Math.sin(angle * 5);
        for (const side of [-1, 1]) {
          const tip = center
            .clone()
            .addScaledVector(radial, 0.07 + length * 0.104 * Math.random())
            .addScaledVector(
              lateral,
              side * (0.02 + 0.12 * (1 - fraction) + Math.random() * 0.06),
            );
          tip.y += Math.random() * 0.12 - 0.045;
          const base = center.clone().addScaledVector(lateral, 0.038 * side);
          base.y -= 0.058;
          blades.push(...center.toArray(), ...tip.toArray(), ...base.toArray());
          color.setHSL(
            0.395 + Math.random() * 0.055,
            0.47 + Math.random() * 0.36,
            0.024 + Math.random() * 0.058 + fraction * 0.017,
          );
          colors.push(
            ...color.toArray(),
            ...color.clone().multiplyScalar(1.35).toArray(),
            ...color.toArray(),
          );
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(blades, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  mesh(
    parent,
    geometry,
    new THREE.MeshLambertMaterial({
      side: THREE.DoubleSide,
      vertexColors: true,
    }),
    vector(0, 0, 0),
  );
  cylinder(parent, 0.04, 0.14, 3.3, pine, vector(0, 0.23, 0));
  const lights = [],
    red = [],
    yellow = [];
  for (let index = 0; index < 140; index++) {
    const fraction = index / 140,
      angle = fraction * tau * 5.8;
    const radius = 1.46 - fraction * 1.29;
    const position = vector(
      Math.sin(angle) * radius,
      -1 + 2.82 * fraction,
      Math.cos(angle) * radius,
    );
    lights.push(position);
    if (index % 3 === 0) {
      const bauble = position.clone().add(vector(0.08, -0.125, 0.02));
      const size = 0.057 + Math.random() * 0.077;
      const shape = new THREE.SphereGeometry(size, 16, 12).translate(
        ...bauble.toArray(),
      );
      (index % 2 ? red : yellow).push(shape);
    }
  }
  mesh(parent, mergeGeometries(red), ruby, vector(0, 0, 0));
  mesh(parent, mergeGeometries(yellow), gold, vector(0, 0, 0));
  mesh(
    parent,
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lights), 320, 0.009, 5),
    gold,
    vector(0, 0, 0),
  );
  mesh(
    parent,
    mergeGeometries(
      lights.map((point) =>
        new THREE.SphereGeometry(0.026, 8, 6).translate(...point.toArray()),
      ),
    ),
    basic(0xfff3b8),
    vector(0, 0, 0),
  );
  lights.forEach((point) =>
    sparkle(parent, point, 0.12 + Math.random() * 0.16),
  );
  star(parent);
}
function gift(parent, position, size, angle, material) {
  const parcel = new THREE.Group();
  parent.add(parcel);
  parcel.position.copy(position);
  parcel.rotation.y = angle;
  parcel.scale.setScalar(size);
  for (const [width, height, depth, lift, finish] of [
    [1, 0.82, 1, 0, material],
    [1.05, 0.12, 1.05, 0.38, material],
    [0.13, 0.9, 1.06, 0, gold],
    [1.06, 0.9, 0.13, 0, gold],
  ]) {
    mesh(
      parcel,
      new THREE.BoxGeometry(width, height, depth),
      finish,
      vector(0, lift, 0),
    );
  }
  for (const side of [-1, 1]) {
    const loop = mesh(
      parcel,
      new THREE.TorusGeometry(0.13, 0.025, 6, 24),
      gold,
      vector(side * 0.115, 0.5, 0),
    );
    loop.scale.y = 0.55;
    loop.rotation.z = side * 0.55;
  }
}
function ornament(parent, side) {
  const frame = new THREE.Group();
  frame.position.set(side * 0.83, 0.13, 1.16);
  frame.rotation.y = side * 0.12;
  parent.add(frame);
  mesh(
    frame,
    new THREE.TorusGeometry(0.55, 0.042, 12, 80),
    gold,
    vector(0, 0, 0),
  );
  mesh(
    frame,
    new THREE.TorusGeometry(0.497, 0.009, 8, 70),
    gold,
    vector(0, 0, 0.042),
  );
  const back = cylinder(frame, 0.54, 0.54, 0.084, gold, vector(0, 0, 0));
  back.rotation.x = Math.PI / 2;
  const face = mesh(
    frame,
    new THREE.CircleGeometry(0.49, 80),
    basic(0xffffff),
    vector(0, 0, 0.046),
  );
  const reverse = mesh(
    frame,
    face.geometry,
    face.material,
    vector(0, 0, -0.046),
  );
  reverse.rotation.y = Math.PI;
  cylinder(frame, 0.061, 0.092, 0.095, gold, vector(0, 0.612, 0));
  mesh(
    frame,
    new THREE.TorusGeometry(0.065, 0.014, 8, 20),
    gold,
    vector(0, 0.7, 0),
  );
  mesh(
    frame,
    new THREE.TubeGeometry(
      new THREE.LineCurve3(vector(0, 0.75, 0), vector(0, 0.93, -0.5)),
      10,
      0.009,
      5,
    ),
    gold,
    vector(0, 0, 0),
  );
  for (const sign of [-1, 1]) {
    const loop = mesh(
      frame,
      new THREE.TorusGeometry(0.106, 0.033, 9, 32),
      ruby,
      vector(sign * 0.11, 0.694, 0.08),
    );
    loop.scale.y = 0.61;
    loop.rotation.z = sign * 0.42;
    const ribbon = mesh(
      frame,
      new THREE.BoxGeometry(0.053, 0.185, 0.025),
      ruby,
      vector(sign * 0.077, 0.62, 0.04),
    );
    ribbon.rotation.z = sign * 0.71;
  }
  sphere(frame, 0.059, ruby, vector(0, 0.676, 0.102));
  return { face, reverse, frame, ring: frame.children[0] };
}
function flurry(parent) {
  const count = innerWidth < 580 ? 285 : 530,
    geometry = new THREE.BufferGeometry(),
    vertices = [],
    velocities = [];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const context = canvas.getContext("2d");
  context.fillStyle = "white";
  context.beginPath();
  context.arc(16, 16, 15, 0, tau);
  context.fill();
  for (let index = 0; index < count; index++) {
    const radius = Math.sqrt(Math.random()) * 2.36,
      angle = Math.random() * tau;
    const extent = Math.sqrt(2.39 ** 2 - radius ** 2);
    vertices.push(
      radius * Math.cos(angle),
      0.25 + THREE.MathUtils.randFloatSpread(2 * extent),
      radius * Math.sin(angle),
    );
    velocities.push(Math.random() * 0.29 + 0.13, extent);
  }
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );
  const material = new THREE.PointsMaterial({
    size: 2.65,
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const snow = new THREE.Points(geometry, material);
  parent.add(snow);
  return (delta, speed, golden) => {
    material.color.set(golden ? 0xffcf68 : 0xfffaff);
    const positions = geometry.attributes.position.array;
    for (let index = 0; index < count; index++) {
      const vertical = index * 3 + 1,
        limit = velocities[index * 2 + 1];
      positions[vertical] -= velocities[index * 2] * delta * speed;
      if (positions[vertical] < 0.25 - limit)
        positions[vertical] = 0.25 + limit;
    }
    snow.rotation.y += delta * 0.08 * speed;
    geometry.attributes.position.needsUpdate = true;
  };
}
function glass(parent) {
  const shell = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 facing;
 void main(){facing=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 facing;
 void main(){
 vec3 normal=normalize(facing);
 float edge=1.-max(normal.z,0.);
 float shine=pow(edge,3.)*.48+pow(edge,14.)*.45;
 vec2 offset=normal.xy;
 float arc=length((offset-vec2(.052,-.05))*vec2(1.,1.02));
 float soft=exp(-pow(abs(arc-.89)*15.,2.))*smoothstep(.2,.94,offset.y-offset.x)*.33;
 float streak=exp(-pow(abs(arc-.936)*110.,2.))*smoothstep(.91,1.3,offset.y-offset.x);
 float bounce=exp(-pow(abs(arc-.77)*64.,2.))*smoothstep(.66,.93,offset.x+offset.y*.3)*.34;
 float ray=exp(-pow(abs(dot(offset,vec2(.79,-.61))+.75)*15.,2.))*smoothstep(.7,.91,arc)*.22;
 gl_FragColor=vec4(mix(vec3(.7,.95,.92),vec3(1.,.98,.88),.5+offset.y*.5),min(.95,.021+shine+soft+streak+bounce+ray));
 }`,
  });
  const ball = mesh(
    parent,
    new THREE.SphereGeometry(2.46, 112, 72),
    shell,
    vector(0, 0.25, 0),
  );
  ball.renderOrder = 6;
}
export function makeGlobe() {
  const group = new THREE.Group();
  const update = flurry(group);
  fir(group);
  const frames = Array.from({ length: 10 }, (_, i) =>
    ornament(group, i % 2 ? 1 : -1),
  );
  const parcels = new THREE.Group();
  group.add(parcels);
  const bulbs = group.children.filter((el) => el.isSprite);
  const amber = new THREE.PointLight(0xffbf50, 1.25, 5);
  amber.position.set(0.3, 1.4, 1.5);
  group.add(amber);
  const gifts = new THREE.Group();
  group.add(gifts);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.55 + 1.52;
    gift(
      gifts,
      vector(1.25 * Math.sin(a), -1.14, 1.25 * Math.cos(a)),
      0.29 + (i % 3) * 0.06,
      a,
      i % 2 ? ruby : gold,
    );
  }
  const railway = new THREE.Group();
  group.add(railway);
  for (let i = 0; i < 4; i++) {
    const car = new THREE.Group();
    railway.add(car);
    car.rotation.y = i * 0.35;
    mesh(
      car,
      new THREE.BoxGeometry(0.36, 0.24, 0.22),
      i % 2 ? ruby : pine,
      vector(0, -1.12, 1.47),
    );
    mesh(
      car,
      new THREE.BoxGeometry(0.4, 0.045, 0.24),
      gold,
      vector(0, -0.98, 1.47),
    );
    for (const x of [-0.12, 0.12])
      sphere(car, 0.053, gold, vector(x, -1.24, 1.57));
    if (!i) cylinder(car, 0.055, 0.036, 0.11, gold, vector(-0.1, -0.91, 1.47));
  }
  sphere(group, 1, white, vector(0, -1.54, 0)).scale.set(1.73, 0.32, 1.73);
  gift(parcels, vector(-0.63, -1.13, 1.08), 0.52, -0.26, ruby);
  gift(parcels, vector(0.38, -1.16, 1.24), 0.4, 0.31, enamel(0xffdf9d));
  gift(parcels, vector(0.96, -1.14, 0.88), 0.49, -0.4, ruby);
  const base = enamel(0x103831, 0.54, 0.3);
  for (const [height, radius, lower, thickness, finish] of [
    [-1.57, 1.75, 1.73, 0.09, gold],
    [-1.68, 1.73, 1.65, 0.17, base],
    [-1.79, 1.67, 1.71, 0.06, gold],
    [-1.99, 1.67, 1.78, 0.36, base],
    [-2.17, 1.8, 1.83, 0.05, gold],
    [-2.25, 1.82, 1.92, 0.14, base],
    [-2.35, 1.93, 1.93, 0.08, gold],
    [-2.43, 1.91, 1.87, 0.1, base],
  ]) {
    cylinder(group, radius, lower, thickness, finish, vector(0, height, 0));
  }
  const trim = document.createElement("canvas");
  trim.width = 2048;
  trim.height = 128;
  const context = trim.getContext("2d");
  context.fillStyle = "#f7d596";
  context.textAlign = "center";
  context.font = "58px Georgia";
  context.fillText("✧     i a i . p e t     ✧", 1024, 82);
  for (let index = 0; index < 48; index++)
    if (Math.abs(index - 24) > 4)
      context.fillText(index % 3 ? "·" : "✦", (index * 2048) / 48, 82);
  const label = new THREE.CanvasTexture(trim);
  label.colorSpace = THREE.SRGBColorSpace;
  mesh(
    group,
    new THREE.CylinderGeometry(1.68, 1.79, 0.348, 100, 1, true, Math.PI),
    new THREE.MeshBasicMaterial({
      map: label,
      transparent: true,
      depthWrite: false,
    }),
    vector(0, -1.99, 0),
  );
  glass(group);
  const places = [
    [0, 0.93, 0.92, 0.65],
    [-0.57, 0.22, 1.15, 0.66],
    [0.57, 0.22, 1.15, 0.66],
    [-0.99, -0.58, 1.1, 0.65],
    [0.99, -0.58, 1.1, 0.65],
    [0, 0.93, -0.92, 0.65],
    [-0.57, 0.22, -1.15, 0.66],
    [0.57, 0.22, -1.15, 0.66],
    [-0.99, -0.58, -1.1, 0.65],
    [0.99, -0.58, -1.1, 0.65],
  ];
  let size = 0,
    age = 0,
    progress = 0;
  function fill(items, total, slot) {
    size = total;
    frames.forEach(({ face, ring, frame }, i) => {
      const entry = items[i];
      const [x, y, z, scale] = places[i];
      frame.visible = !!entry;
      frame.position.set(x, y, z);
      frame.rotation.y = (z < 0 ? Math.PI : 0) + Math.sign(z) * x * 0.36;
      frame.scale.setScalar(scale * (items.length === 1 ? 1.14 : 1));
      if (items.length === 1) frame.position.set(0, 0.44, 1.23);
      if (items.length === 2) frame.position.set(i ? 0.62 : -0.62, 0.33, 1.15);
      if (items.length === 3) {
        if (i === 0) frame.position.y = 0.91;
        else frame.position.y = -0.13;
      }
      if (items.length === 4 && i === 3) {
        frame.position.set(0, -0.58, 1.48);
        frame.rotation.y = 0;
      }
      if (!entry) return;
      if (!ring.userData.own) {
        ring.material = gold.clone();
        ring.userData.own = true;
      }
      ring.material.color.set(styles[entry.finish][1]);
      ring.material.metalness = 0.63;
      face.material.map?.dispose();
      const tex = new THREE.CanvasTexture(entry.crop);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      face.material.map = tex;
      face.material.needsUpdate = true;
    });
    gifts.visible = size >= 3;
    railway.visible = size >= 12;
    parcels.visible = !railway.visible;
    if (slot !== undefined && slot >= 0) frames[slot].frame.visible = false;
  }
  return {
    group,
    frames,
    fill,
    replay() {
      age = 0;
    },
    finish() {
      age = 3;
      group.scale.setScalar(1);
    },
    update(dt, speed, reduced) {
      age += dt;
      progress += reduced ? 0 : dt;
      const t = reduced ? 1 : Math.min(age / 1.15, 1);
      group.scale.setScalar(1 - (1 - t) ** 3 * Math.cos(4.3 * t) * 0.74);
      update(dt, speed, size >= 5);
      if (railway.visible) railway.rotation.y = progress * 0.49;
      for (let i = 0; i < bulbs.length; i++) {
        const el = bulbs[i];
        el.userData.sz ??= el.scale.x;
        el.scale.setScalar(
          el.userData.sz * (1.04 + 0.43 * Math.sin(progress * 2.6 + i * 1.6)),
        );
      }
      amber.intensity = size >= 20 ? 2 + Math.sin(progress * 4) : 1.12;
      if (size >= 20) amber.color.setHSL((progress * 0.12) % 1, 0.85, 0.66);
      else amber.color.set(0xffbf50);
      frames.forEach(
        ({ frame }, i) =>
          (frame.rotation.z = 0.028 * Math.sin(progress * 1.6 + i)),
      );
    },
  };
}
