import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  createPack,
  createPackGeometry,
  deformPack,
  resetPack,
} from "../vendor/pack-model.ts";
import { makeGlobe } from "./globe.js";
import { collector, cover, mystery } from "./cards.js";
import { artwork, surface } from "./art.js";

const limit = THREE.MathUtils.clamp;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function texture(canvas) {
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function stage(canvas, events, illustration) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(-2.9, 2.9, 2.9, -2.9, 0.1, 40);
  camera.position.set(0, 0, 10);
  scene.environmentIntensity = 0.68;
  const room = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(room, 0.033).texture;
  room.dispose();
  generator.dispose();
  const key = new THREE.DirectionalLight(0xffefcd, 1.7);
  key.position.set(-4, 6, 5);
  const rim = new THREE.DirectionalLight(0xffdfac, 1.3);
  rim.position.set(4, 2, -4);
  scene.add(key, rim, new THREE.HemisphereLight(0xfdf7e7, 0x8d928a, 0.68));
  const popup = makeGlobe();
  const front = texture(document.createElement("canvas")),
    cardMap = texture(document.createElement("canvas"));
  const reverseMap = texture(document.createElement("canvas"));
  let flipStart = 0;
  const packet = createPack(front, front, 0, createPackGeometry());
  packet.group.scale.set(1.69, 1.47, 1);
  const card = new THREE.Mesh(
    new THREE.PlaneGeometry(3.31, 4.68),
    new THREE.MeshBasicMaterial({ map: cardMap, side: THREE.DoubleSide }),
  );
  const shimmer = { value: 0 };
  card.material.onBeforeCompile = (shader) => {
    shader.uniforms.shimmer = shimmer;
    shader.fragmentShader = "uniform float shimmer;\n" + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
 float sweep = vMapUv.x + .41*vMapUv.y + shimmer;
 float stripe = pow(max(0.,cos(sweep*5.)),10.);
 diffuseColor.rgb += (0.54+0.46*cos(vec3(0.,2.,4.)+sweep*21.))*stripe*.19;`,
    );
  };
  scene.add(popup.group, packet.group, card);
  const shadow = surface(512, 128);
  shadow.scale(1, 0.25);
  const fade = shadow.createRadialGradient(256, 256, 0, 256, 256, 255);
  fade.addColorStop(0, "#000b");
  fade.addColorStop(1, "#0000");
  shadow.fillStyle = fade;
  shadow.fillRect(0, 0, 512, 512);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.11),
    new THREE.MeshBasicMaterial({
      map: texture(shadow.canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  ground.position.set(0, -2.47, -3);
  scene.add(ground);
  const cursor = new THREE.Vector2(),
    cast = new THREE.Raycaster();
  let orbit = false,
    resetting = false,
    enter = 0,
    focus = 0,
    mode = "popup",
    opened = false,
    tear = 0,
    revealStart = 0,
    yaw = 0,
    pitch = 0.42,
    velocity = 0,
    drag = null,
    burstEnd = 0,
    previous = 0,
    zoom = 1;
  const pointers = new Map();
  const pinchDistance = () => {
    const [first, second] = [...pointers.values()];
    return first.distanceTo(second);
  };
  function resize() {
    const side = Math.min(
      1500,
      Math.round(
        canvas.clientWidth *
          Math.min(devicePixelRatio, innerWidth < 550 ? 1.6 : 2),
      ),
    );
    renderer.setSize(side, side, false);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  function images(items, count, next, slot) {
    if (next) {
      front.image = cover(illustration.pack, next.name);
      front.needsUpdate = true;
      cardMap.image = collector(next, illustration.alpine);
      cardMap.needsUpdate = true;
      reverseMap.image = mystery(next);
      reverseMap.needsUpdate = true;
    }
    popup.fill(items, count, slot);
    if (slot >= 5) yaw = Math.PI;
  }
  function change(next, showCard = false) {
    mode = next;
    flipStart = 0;
    card.material.map = cardMap;
    opened = showCard;
    tear = 0;
    revealStart = 0;
    yaw = 0;
    velocity = 0;
    pitch = 0.065;
    orbit = false;
    resetting = false;
    enter = performance.now();
    focus = 0;
    zoom = 1;
    drag = null;
    pointers.clear();
    resetPack(packet);
    packet.body.position.y = 0;
    packet.strip.position.set(0, 0, 0);
    packet.strip.rotation.z = 0;
    popup.group.visible = mode === "popup";
    if (popup.group.visible) popup.replay();
    card.scale.setScalar(1);
    card.position.set(0, 0, -0.23);
    packet.group.visible = !popup.group.visible && !opened;
    card.visible = !popup.group.visible && opened;
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    cursor.set(0, 0);
  }
  function rip() {
    if (revealStart || opened) return;
    revealStart = performance.now();
    card.material.map = reverseMap;
    events.ripping();
  }
  function point(event) {
    const bounds = canvas.getBoundingClientRect();
    cursor.set(
      ((event.clientX - bounds.left) * 2) / bounds.width - 1,
      1 - ((event.clientY - bounds.top) * 2) / bounds.height,
    );
  }
  canvas.onpointerdown = (event) => {
    if (events.placing()) return;
    if (mode === "popup") {
      orbit = false;
      resetting = false;
      events.stopOrbit();
    }
    canvas.setPointerCapture(event.pointerId);
    point(event);
    pointers.set(event.pointerId, cursor.clone());
    if (pointers.size === 2) {
      drag = { distance: pinchDistance(), zoom };
      return;
    }
    drag = { start: cursor.clone(), last: cursor.clone(), moved: false };
    velocity = 0;
  };
  canvas.onpointermove = (event) => {
    point(event);
    if (!drag || !pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, cursor.clone());
    if (drag.distance) {
      if (mode === "popup" && pointers.size === 2)
        zoom = limit((drag.zoom * pinchDistance()) / drag.distance, 0.83, 1.6);
      return;
    }
    const delta = cursor.clone().sub(drag.last);
    drag.last.copy(cursor);
    if (cursor.distanceTo(drag.start) > 0.034) drag.moved = true;
    if (mode === "popup") {
      yaw += delta.x * 2.22;
      velocity = limit(delta.x * 0.4, -0.025, 0.025);
      pitch = limit(pitch - delta.y * 0.85, -0.58, 0.98);
    } else if (!opened && !revealStart) {
      tear = limit((cursor.x - drag.start.x) * 1.32, 0, 1.3);
      deformPack(packet, tear, tear * 0.62);
      if (tear > 0.92) rip();
    }
  };
  canvas.onpointerup = (event) => {
    pointers.delete(event.pointerId);
    if (!drag) return;
    if (drag.distance) {
      drag = null;
      return;
    }
    if (mode === "pack" && !opened && !revealStart) {
      if (!drag.moved || tear > 0.55) rip();
      else {
        tear = 0;
        resetPack(packet);
      }
    } else if (!drag.moved && mode === "popup") {
      cast.setFromCamera(cursor, camera);
      const targets = popup.frames
        .filter((f) => f.frame.visible)
        .flatMap((f) => [f.face, f.reverse]);
      const hit = cast.intersectObjects(targets, false)[0];
      if (hit)
        events.pick(
          popup.frames.findIndex(
            (f) => f.face === hit.object || f.reverse === hit.object,
          ),
        );
    } else if (
      mode === "pack" &&
      opened &&
      (!drag.moved || Math.abs(drag.start.x - cursor.x) > 0.31)
    )
      events.activate();
    drag = null;
  };
  canvas.onpointercancel = () => {
    drag = null;
    pointers.clear();
    if (!revealStart) resetPack(packet);
  };
  canvas.onpointerleave = () => {
    if (!drag) cursor.set(0, 0);
  };
  canvas.onwheel = (event) => {
    if (mode !== "popup" || events.placing()) return;
    event.preventDefault();
    zoom = limit(zoom - event.deltaY * 0.001, 0.83, 1.6);
  };
  canvas.onkeydown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      events.activate();
    }
    if (events.placing()) return;
    if (event.key === "ArrowLeft") yaw -= 0.3;
    if (event.key === "ArrowRight") yaw += 0.3;
  };
  function draw(now) {
    requestAnimationFrame(draw);
    if (
      document.hidden ||
      document.querySelector("dialog[open]") ||
      (reduced &&
        now - previous < 100 &&
        !drag &&
        !revealStart &&
        !flipStart &&
        !resetting &&
        !orbit)
    )
      return;
    const delta = Math.min(0.06, (now - previous) / 1000);
    previous = now;
    if (mode === "popup") {
      if (!drag) {
        if (resetting) {
          yaw += Math.atan2(-Math.sin(yaw), Math.cos(yaw)) * 0.135;
          pitch += (0.065 - pitch) * 0.135;
          if (
            Math.cos(yaw) > 0.99 &&
            Math.abs(Math.sin(yaw)) < 0.001 &&
            Math.abs(pitch - 0.065) < 0.001
          ) {
            yaw = 0;
            resetting = false;
          }
        } else yaw += velocity + (orbit ? delta * 0.42 : 0);
        velocity *= 0.908;
      }
      camera.zoom += (zoom - camera.zoom) * 0.18;
      camera.updateProjectionMatrix();
      popup.group.rotation.set(
        pitch,
        yaw + (reduced ? 0 : Math.max(0, 1 - (now - enter) / 1200) ** 3 * 1.34),
        0,
        "XYZ",
      );
      popup.update(delta, reduced ? 0 : burstEnd > now ? 10 : 1, reduced);
    } else {
      const sway = reduced ? 0 : Math.sin(now * 0.0015);
      packet.effects.time.value = now / 1000;
      packet.effects.motion.value = reduced ? 0 : 1;
      packet.effects.hover.value.set(
        cursor.x + 0.5,
        cursor.y * 0.5 + 0.5,
        Math.min(1, cursor.length() * 4),
      );
      packet.group.rotation.set(
        -cursor.y * 0.19,
        cursor.x * 0.38 + sway * 0.08,
        -0.087,
      );
      if (revealStart) {
        const progress = limit(
          (now - revealStart) / (reduced ? 1 : 1380),
          0,
          1,
        );
        const peel = limit(progress * 3, 0, 1);
        if (peel < 1) deformPack(packet, Math.max(tear, 1.35 * peel), peel);
        const lift = limit((progress - 0.28) * 1.5, 0, 1);
        packet.strip.position.set(lift * 2, lift * 2, 0);
        packet.strip.rotation.z = -lift * 0.8;
        packet.body.position.y = -5 * lift ** 2;
        card.visible = lift > 0.02;
        card.scale.setScalar(0.52 + 0.48 * lift);
        card.position.set(0, Math.sin(lift * Math.PI) * 0.63, -0.23);
        if (progress >= 1) {
          revealStart = 0;
          opened = true;
          packet.group.visible = false;
          events.opened();
        }
      }
      let flipAngle = 0;
      if (flipStart) {
        const t = limit((now - flipStart) / (reduced ? 1 : 810), 0, 1),
          u = t * t * (3 - 2 * t);
        flipAngle = Math.PI * (u < 0.5 ? u : u - 1);
        card.material.map = u < 0.5 ? reverseMap : cardMap;
        card.position.z = -0.23 + 0.5 * Math.sin(Math.PI * u);
        if (t >= 1) {
          flipStart = 0;
          events.revealed();
        }
      }
      card.rotation.set(
        -cursor.y * 0.22,
        flipAngle +
          cursor.x * 0.44 +
          sway * 0.08 +
          (revealStart
            ? Math.PI * 2 * (1 - limit((now - revealStart) / 1350, 0, 1)) ** 2
            : 0),
        -0.04,
      );
      shimmer.value = card.rotation.y * 1.9 - 0.6;
    }
    renderer.render(scene, camera);
  }
  function capture() {
    const rotation = popup.group.rotation.clone(),
      oldZoom = camera.zoom,
      angle = card.rotation.clone(),
      original = renderer.getSize(new THREE.Vector2());
    popup.finish();

    popup.group.rotation.set(0.065, 0, 0);
    card.rotation.set(0, 0, 0);
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    renderer.setSize(1250, 1250, false);
    renderer.render(scene, camera);
    const result = surface(1250);
    result.drawImage(canvas, 0, 0);

    renderer.setSize(original.x, original.y, false);
    popup.group.rotation.copy(rotation);
    card.rotation.copy(angle);
    camera.zoom = oldZoom;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    return result.canvas;
  }
  change("popup");
  requestAnimationFrame(draw);
  return {
    images,
    change,
    rip,
    flip() {
      if (!flipStart && opened) flipStart = performance.now();
    },
    capture,
    replay() {
      enter = performance.now();
      popup.replay();
    },
    skip() {
      if (revealStart) revealStart = -10000;
      else {
        enter = -10000;
        popup.finish();
      }
    },
    orbit(value) {
      resetting = false;
      orbit = value;
    },
    back() {
      orbit = false;
      yaw = Math.PI;
      resetting = false;
      velocity = 0;
    },
    front() {
      orbit = false;
      resetting = true;
      zoom = 1;
      velocity = 0;
    },
    target(index) {
      const pos = popup.frames[index].frame.position
        .clone()
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), index >= 5 ? Math.PI : 0)
        .applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.065);
      return [50 + (pos.x / 5.8) * 100, 50 - (pos.y / 5.8) * 100];
    },

    snow() {
      burstEnd = performance.now() + 2400;
    },
  };
}
