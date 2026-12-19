import { installNavigation } from "./navigation.js";
import { createPostcard } from "./postcard.js";
import villageImage from "../assets/village.jpg";
import { videoType, recordCard } from "./reel.js";
import { createBinder } from "./binder.js";
import { setupCamera } from "./camera.js";
import { request, signIn } from "./club.js";
import {
  pageOf,
  pageCount,
  lastPage,
  nextPage,
  pageAfterSync,
} from "./album.js";
import { config, styles, levels } from "./config.js";
import { uid, vault } from "./store.js";
import { surface, text, portrait, burst, greetingLines } from "./art.js";
import { maskFor, silhouette } from "./cutout.js";
import { collector, cover, paw, mystery } from "./cards.js";
import { stage } from "./scene.js";
const byId = (id) => document.getElementById(id);

const icons = {
  house: '<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3Z"/>',
  cards:
    '<rect x="8" y="4" width="13" height="17" rx="2"/><path d="M5 17 2 5l10-3m2.5 6v8m-4-4h8"/>',
  book: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18m6-13 1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>',
  tree: '<path d="M12 2 5 11h3l-5 7h18l-5-7h3zM12 18v4"/>',

  paw: '<path fill="currentColor" stroke="none" d="M12 10C9 10 3 16 4 19C5 23 9 20 12 20S19 23 20 19C21 16 15 10 12 10"/><g fill="currentColor" stroke="none"><ellipse cx="4" cy="10" rx="2.2" ry="3.1"/><ellipse cx="9" cy="5.2" rx="2.2" ry="3.3"/><ellipse cx="15" cy="5.2" rx="2.2" ry="3.3"/><ellipse cx="20" cy="10" rx="2.2" ry="3.1"/></g>',
  ball: '<path d="M6 16a8 8 0 1 1 12 0M6 16h12l2 5H4zM12 6l-4 6h8zM12 12v4"/>',
  pack: '<path d="M5 2h14v20H5zM5 5h14M5 19h14M12 8l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
  reset: '<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6M16 15l6-6"/>',
  snow: '<path d="M12 1v22M3 6l18 12m0-12L3 18M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4M21 10l-4-1 1-4M3 14l4 1-1 4M21 14l-4 1 1 4"/>',
  camera: '<path d="M2 7h5l2-3h6l2 3h5v13H2z"/><circle cx="12" cy="13" r="4"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
  rotate:
    '<path d="M17 8c3 1 5 2 5 4 0 3-5 5-10 5S2 15 2 12s4-5 10-5M9 4l3 3-3 3"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5"/>',
};
const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">' +
  icons[name] +
  "</svg>";
document
  .querySelectorAll("[data-i]")
  .forEach((item) => (item.innerHTML = icon(item.dataset.i)));

const $ = byId;
// Keep the visual in document order on small screens, including after modal focus restoration.
const narrowLayout = matchMedia("(max-width: 850px)");
function arrange() {
  const art = $("visual");
  if (narrowLayout.matches) $("copy").insertBefore(art, $("note"));
  else document.querySelector("main").append(art);
}
arrange();
narrowLayout.addEventListener("change", arrange);
async function load(url) {
  const photo = new Image();
  photo.src = url;
  await photo.decode();
  return photo;
}
function crop(photo, zoom = 1, horizontal = 0.5, vertical = 0.5) {
  const square = surface(720),
    side = Math.min(photo.naturalWidth, photo.naturalHeight) / zoom;
  square.drawImage(
    photo,
    (photo.naturalWidth - side) * horizontal,
    (photo.naturalHeight - side) * vertical,
    side,
    side,
    0,
    0,
    720,
    720,
  );
  return square.canvas;
}
function download(blob, filename) {
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
const links = true;
const localPreview = ["127.0.0.1", "localhost"].includes(location.hostname);
let samplePair = null;

const startCamera = setupCamera(
  (blob) => readPhotos([blob]),
  () => $("upload").click(),
);
$("cameraStart").onclick = startCamera;

const el = (tag, label, cls) => {
  const item = document.createElement(tag);
  if (label !== undefined) item.textContent = label;
  if (cls) item.className = cls;
  return item;
};
const btn = (title, action, cls) => {
  const b = el("button", title, cls);
  b.onclick = action;
  return b;
};
const img = (url, alt = "") => {
  const node = new Image();
  node.src = url;
  node.alt = alt;
  return node;
};
const visible = (id, value = true) => ($(id).hidden = !value);
const words = (id, value) => ($(id).textContent = value);

const rand = () => Math.floor(Math.random() * 7);
let delivery = "",
  gifts = [],
  inkChoice = 0;
let visual,
  art,
  examples,
  step = "",
  tree = [],
  draft,
  chosen = [],
  demo = false,
  joining = false,
  remote = null,
  albumPage = 0,
  timer,
  started = false,
  busy = false,
  orbit = false,
  serial = 0,
  role = "host",
  captureIndex = 0,
  viewSerial = 0,
  who = [],
  lastView;
let shelfData = { trees: [], pets: [], rewards: [] };
const hash = () => location.hash.slice(1);
function toast(msg) {
  clearTimeout(timer);
  words("status", msg);
  timer = setTimeout(() => words("status", ""), 3700);
}
let account = { user: null, trees: [], pets: [], friends: [] };
function stored() {
  return shelfData;
}

async function refresh() {
  const fresh = await request("v1/session");
  if (account.user && account.user.id !== fresh.user?.id) {
    location.replace("/");
    throw Error("Account changed. Reloading…");
  }
  account = fresh;
  const n = fresh.friends.length;
  words(
    "yearCount",
    n
      ? n + " signed " + (n === 1 ? "card" : "cards") + " · Open your book"
      : "Trade signed cards with pet friends.",
  );
  const pending = account.trees.reduce((n, t) => n + t.pending, 0);
  for (const k of ["account", "postAccount"])
    words(
      k,
      localPreview ? "Local preview" : account.user ? "Account" : "Sign in",
    );
  showGifts(pending);
  shelfData.trees = [
    ...account.trees.map((t) => ({
      ...t,
      shared: true,
      admin: !!t.admin,
      key: !t.admin,
      role: t.admin ? "host" : "member",
      rev: 0,
    })),
    ...shelfData.trees.filter((t) => !t.shared),
  ];
}
async function authorize() {
  await refresh();
  if (account.user) return;
  if (!(await signIn()))
    throw Error("Sign in to continue. Your card is still here.");
  await refresh();
  if (!account.user) throw Error("Enable cookies to save your tree.");
}
async function accountSheet() {
  try {
    await authorize();
    const c = sheet(
      "Account",
      "Linked to your iai.pet store account",
      "CHRISTMAS CARD CLUB",
    );
    c.querySelector("p").className = "account-copy";
    for (const t of shelfData.trees.filter((t) => t.shared)) {
      const r = el("article");
      r.append(
        btn(
          t.name +
            "’s tree · " +
            (t.admin
              ? t.pending
                ? t.pending + " unopened"
                : "Yours"
              : t.accepted
                ? "Friends"
                : "Gift sent"),
          () => {
            dismiss();
            closeFlow();
            home();
            openTree(t, t.role);
          },
        ),
      );
      const del = btn(t.admin ? "Delete tree" : "Leave", null, "danger");
      confirmAction(del, async () => {
        await api("DELETE", t.admin ? {} : { id: t.mine }, t);
        location.replace("/");
      });
      r.append(del);
      c.append(r);
    }
    if (!account.trees.length)
      c.append(
        el(
          "p",
          "Save a card privately or invite a friend to start your first tree.",
        ),
      );
    if (account.pets.length)
      c.append(
        el("h3", "My pets"),
        el("p", account.pets.map((p) => p.name).join(" · ")),
      );
    if (account.friends.length) c.append(el("h3", "Pet friends"));
    for (const f of account.friends) {
      const r = el("article"),
        leave = btn("Unfriend", null, "danger");
      confirmAction(leave, async () => {
        await api("DELETE", { id: f.card }, { id: f.tree });
        location.replace("/");
      });
      r.append(el("span", f.host + " & " + f.guest, "grow"), leave);
      c.append(r);
    }
    c.append(
      btn(
        "Make a new invitation",
        () => {
          dismiss();
          closeFlow();
          home();
          edit(false, null, true);
        },
        "primary",
      ),
    );
    const logout = btn("Sign out of club", async () => {
      try {
        await request("logout", "POST");
        location.replace("/");
      } catch (e) {
        toast(e.message);
      }
    });
    const del = btn("Delete club profile", null, "danger");
    confirmAction(del, async () => {
      await request("account", "DELETE", {});
      location.replace("/");
    });
    const privacy = el("a", "Privacy & sharing");
    privacy.href = "/privacy.html";
    privacy.target = "_blank";
    privacy.rel = "noopener";
    c.append(
      el(
        "p",
        "Deleting a tree or leaving removes its shared cards and friendship. Deleting your club profile removes your trees, replies and pets. Your Shopify account stays separate.",
      ),
      logout,
      del,
      el("p"),
    );
    c.append(privacy);
  } catch (e) {
    if (theater.open) words("postErr", e.message);
    else toast(e.message);
  }
}
$("postAccount").onclick = $("account").onclick = localPreview
  ? () => {
      const c = sheet(
        "Local preview",
        "Create a card and keep it in this browser. Try both sides of an invitation here before signing in or sharing a real link on the live site.",
        "IAI.PET",
      );
      c.append(
        btn("Back to my cards", () => goTab("cards"), "primary"),
        btn("Close", dismiss, "quietLink"),
      );
    }
  : accountSheet;
function plain(p) {
  const {
    id,
    name,
    wish,
    trait,
    to,
    photos,
    finish,
    x,
    y,
    zoom,
    hidden,
    question,
    answer,
    secret,
    mask,
    stamp,
    design,
    serial,
    made,
  } = p;
  return {
    id,
    name,
    wish,
    trait,
    to,
    photos,
    finish,
    x,
    y,
    zoom,
    hidden,
    question,
    answer,
    secret,
    mask,
    stamp,
    design,
    serial,
    made,
  };
}
// Upload only the chosen square portrait. Keep local drafts and exports independent.
function cloudCard(p) {
  for (const size of [512, 384, 256]) {
    const ctx = surface(size);
    ctx.drawImage(p.crop, 0, 0, size, size);
    for (const quality of [0.84, 0.72, 0.56, 0.4]) {
      const photo = ctx.canvas.toDataURL("image/jpeg", quality);
      if (photo.length <= 82000)
        return { ...plain(p), photos: [photo], zoom: 1, x: 0.5, y: 0.5 };
    }
  }
  throw Error("Choose a simpler photo and try again.");
}
async function prepare(p) {
  if (p.crop) return p;
  const src = await load(p.photos[0]).catch(() => {
    const missing = surface(360);
    missing.fillStyle = "#174538";
    missing.fillRect(0, 0, 360, 360);
    missing.fillStyle = "#fff7de";
    missing.font = "23px Georgia";
    missing.textAlign = "center";
    missing.fillText("Photo unavailable", 180, 190);
    return load(missing.canvas.toDataURL("image/jpeg"));
  });
  const image = crop(src, p.zoom, p.x, p.y);
  let cut = null;
  if (p.mask)
    try {
      cut = await silhouette(image, p.mask);
    } catch {}
  return { ...p, crop: image, cut };
}
function compress(photo) {
  const factor = Math.min(
    1,
    1200 / Math.max(photo.naturalWidth, photo.naturalHeight),
  );
  const c = surface(
    Math.max(1, Math.round(photo.naturalWidth * factor)),
    Math.max(1, Math.round(photo.naturalHeight * factor)),
  );
  c.fillStyle = "#f9eed5";
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.drawImage(photo, 0, 0, c.canvas.width, c.canvas.height);
  let jpg;
  for (const q of [0.88, 0.76, 0.62, 0.49, 0.34]) {
    jpg = c.canvas.toDataURL("image/jpeg", q);
    if (jpg.length < 640000) break;
  }
  if (jpg.length >= 640000) throw Error();
  return jpg;
}
function updateSky() {
  const can = $("sky"),
    r = Math.min(1.6, devicePixelRatio);
  can.width = innerWidth * r;
  can.height = innerHeight * r;
  const c = can.getContext("2d");
  c.scale(r, r);
  for (let i = 0; i < innerWidth * 0.19; i++) {
    c.fillStyle = "rgba(255,222,160," + (0.16 + Math.random() * 0.48) + ")";
    burst(
      c,
      Math.random() * innerWidth,
      Math.random() * innerHeight,
      i % 10 ? 1.7 : 5 + Math.random() * 4,
    );
  }
}
updateSky();
addEventListener("resize", updateSky);
let audio,
  on = false,
  song,
  loop,
  track;
function bells(list = [659, 988, 1318], delay = 0.15, amp = 0.045) {
  if (!audio || !on) return;
  list.forEach((hz, i) => {
    if (!hz) return;
    const n = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime + i * delay;
    n.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(amp, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.65);
    n.connect(g).connect(audio.destination);
    n.start(t);
    n.stop(t + 1.66);
  });
}
async function sound() {
  started = true;
  try {
    audio ??= new AudioContext();
    on = !on;
    clearInterval(loop);
    if (on) {
      await audio.resume();
      if (config.music) {
        track ??= new Audio(config.music);
        track.loop = true;
        await track.play();
      } else {
        song = () => {
          bells(
            [
              784, 659, 587, 523, 0, 587, 659, 784, 880, 988, 1046, 0, 784, 659,
              587, 0, 659, 784, 988, 880, 784, 0, 659, 587, 523, 659, 784, 0,
              659, 0, 523, 0,
            ],
            0.46,
            0.023,
          );
          bells([261, 196, 220, 164, 174, 196, 164, 261], 1.84, 0.018);
        };
        song();
        loop = setInterval(song, 14720);
      }
    } else {
      track?.pause();
      await audio.suspend();
    }
  } catch {
    on = false;
    toast("Music unavailable. Tap the sound button to retry.");
  }
  $("sound").innerHTML = icon(on ? "sound" : "mute");
  $("sound").title = on ? "Mute music" : "Play music";
  $("sound").setAttribute("aria-label", $("sound").title);
}
$("sound").onclick = sound;
function crunch() {
  if (!started) sound();
  if (!on || !audio) return;
  const buffer = audio.createBuffer(
      1,
      Math.round(audio.sampleRate * 0.39),
      audio.sampleRate,
    ),
    a = buffer.getChannelData(0);
  for (let i = 0; i < a.length; i++)
    a[i] =
      (Math.random() * 2 - 1) *
      Math.sin((i / a.length) * Math.PI) *
      (0.08 + 0.12 * Math.sin(i * 0.003) ** 6);
  const n = audio.createBufferSource(),
    f = audio.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 2300;
  n.buffer = buffer;
  n.connect(f).connect(audio.destination);
  n.start();
}
function rustle(duration, hz) {
  if (!audio || !on) return;
  const buf = audio.createBuffer(
      1,
      Math.ceil(audio.sampleRate * duration),
      audio.sampleRate,
    ),
    a = buf.getChannelData(0);
  for (let i = 0; i < a.length; i++) {
    const t = i / a.length;
    a[i] =
      (Math.random() * 2 - 1) *
      (0.05 + 0.055 * Math.sin(t * 37) ** 2) *
      Math.sin(Math.PI * t) ** 1.7;
  }
  const source = audio.createBufferSource(),
    band = audio.createBiquadFilter();
  band.frequency.value = hz;
  band.type = "bandpass";
  source.buffer = buf;
  source.connect(band).connect(audio.destination);
  source.start();
}
function shine() {
  bells();
  if (reduced) return;
  $("flash").animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 700 });
  for (let i = 0; i < 33; i++) {
    const b = el("span", i % 3 ? "·" : "✦");
    b.setAttribute("aria-hidden", "true");
    b.style.cssText =
      "position:absolute;pointer-events:none;top:43%;left:49%;color:#ffe6a9;font-size:" +
      (13 + Math.random() * 21) +
      "px";
    $("stage").append(b);
    const a = i * 2.4;
    b.animate(
      [
        { transform: "translate(0px,0px) scale(.6)" },
        { opacity: 1, offset: 0.28 },
        {
          transform:
            "translate(" +
            Math.cos(a) * $("stage").offsetWidth * 0.48 +
            "px," +
            Math.sin(a) * $("stage").offsetWidth * 0.5 +
            "px) rotate(120deg)",
          opacity: 0,
        },
      ],
      { duration: 750 + Math.random() * 650, fill: "both" },
    ).finished.then(() => b.remove());
  }
}
const active = () => tree.filter((p) => !p.hidden);
const book = () => pageOf(active(), albumPage);
const label = () => tree[0]?.name || draft?.name || "Miso";
function face(p) {
  return p.crop.toDataURL("image/jpeg", 0.83);
}
function activeButtons(title, fn, second, other, third, more) {
  $("action").disabled = false;
  $("action").innerHTML = icon(
    step === "home"
      ? "camera"
      : step === "pack"
        ? "pack"
        : step === "card"
          ? "book"
          : step === "hang"
            ? "paw"
            : step === "tree" && role === "host"
              ? "mail"
              : "paw",
  );
  $("action").append(document.createTextNode(title));
  $("action").onclick = () => !busy && fn();
  for (const [id, l, handler] of [
    ["secondary", second, other],
    ["tertiary", third, more],
  ]) {
    visible(id, !!l);
    words(id, l || "");
    $(id).onclick = () => !busy && handler?.();
  }
}
function copy(phase, title, accent, sub) {
  words("phase", phase);
  words("headline", title + " ");
  words("emphasis", accent);
  words("message", sub);
}
function setOrbit(value) {
  orbit = value;
  visual?.orbit(value);
  $("auto").setAttribute("aria-pressed", String(value));
}
function ribbon(pets) {
  const row = $("rowPets");
  row.replaceChildren();
  for (const p of pets.slice(0, 5)) {
    const b = btn("", () => view(p));
    b.setAttribute("aria-label", "View " + p.name);
    b.append(img(face(p)));
    row.append(b);
  }
  if (pets.length > 5) row.append(btn("+" + (pets.length - 5), members));
  row.append(
    btn(
      "Tree album",
      () => openAlbum(active(), active().length - 1, "tree"),
      "more",
    ),
  );
  row.append(btn("Manage", members, "more"));
}
function render(next, refresh = false) {
  step = next;
  const globe = ["tree", "hang"].includes(step),
    sealing = step === "hang",
    home = step === "home",
    card = step === "card" || step === "mystery",
    viewing = step === "tree";
  const count = active().length;
  document.body.className = step + (globe && count >= 8 ? " aurora" : "");
  busy = false;
  setOrbit(false);
  visible("fan", home);
  visible("skip", false);
  for (const id of ["auto", "front", "snow"]) visible(id, viewing && !!visual);
  for (const id of ["note", "rowPets", "saveCard"]) visible(id, viewing);
  for (const id of ["target", "bauble"]) visible(id, sealing);
  visible("restart", !home && !sealing);
  if (!refresh) window.scrollTo(0, 0);
  updateReturnBar();
  const pending =
    viewing && role === "host" && (gifts.length > 0 || (demo && count === 1));
  visible("present", pending);
  if (pending)
    $("present").querySelector("span").textContent =
      (gifts[0]?.name || "Coco") +
      "’s gift" +
      (gifts.length > 1 ? " +" + (gifts.length - 1) : "");
  words(
    "privacy",
    home
      ? "Free to try  ·  Sign in to share"
      : remote?.shared
        ? "Private tree · iai.pet"
        : demo
          ? "Sample tree  ·  Only on this device"
          : "Draft · This tab only",
  );
  words("foot", "PET POST    /    " + config.year);
  let slots = book();
  if (sealing) {
    albumPage = lastPage(count + 1);
    slots = [...book(), draft];
  }
  if (!refresh) visual?.change(globe ? "popup" : "pack", card);
  visual?.images(
    slots,
    count,
    globe ? null : draft,
    sealing ? slots.length - 1 : undefined,
  );
  if (!visual) {
    const f = $("flat");
    f.width = f.height = 920;
    const c = f.getContext("2d");
    if (globe) {
      c.drawImage(art.alpine, 0, 0, 920, 920);
      slots.forEach((p, i) =>
        portrait(
          c,
          p.crop,
          115 + (i % 4) * 230,
          200 + Math.floor(i / 4) * 230,
          87,
        ),
      );
    } else
      c.drawImage(
        step === "mystery"
          ? mystery(draft)
          : card
            ? collector(draft, art.alpine)
            : cover(art.pack, draft.name),
        170,
        25,
        580,
        870,
      );
  }
  words(
    "hint",
    !visual
      ? "Still preview · WebGL 2 unavailable"
      : home
        ? "Tap to try Miso’s pack  →"
        : step === "mystery"
          ? "Tap the gold paw to turn the card over"
          : card
            ? "Tap the card to slip it into your album"
            : sealing
              ? "Drag the ornament to the glowing ring"
              : globe
                ? ""
                : "Swipe right across the foil  →",
  );
  $("world").setAttribute(
    "aria-label",
    globe
      ? "Christmas tree. Drag to orbit. Tap an ornament to read a wish."
      : step === "mystery"
        ? "Press Enter to reveal the card."
        : card
          ? "Pet card. Press Enter to add it to your album."
          : "Swipe right or press Enter to tear the pack.",
  );
  if (home) {
    copy(
      "01   /   CHRISTMAS EDITION    ·    " + config.year,
      "Your pet.",
      "Their card.",
      "Turn a photo into a Christmas card. Tear open your pack to reveal one of seven foil finishes.",
    );
    activeButtons(
      "Create my pet card",
      () => edit(false),
      "Try a demo →",
      () => tear(),
      "Preview a Christmas invitation",
      () => showPost("landing", examples[0]),
    );
  } else if (step === "pack" && delivery) {
    copy(
      delivery === "invite" ? "YOU’RE INVITED" : "A GIFT UNDER THE TREE",
      "A gift from",
      draft.name + ".",
      delivery === "invite"
        ? "Open a Christmas card, then send one back with your pet’s photo."
        : "Your friend left a surprise. Tear the foil to see who’s inside.",
    );
    activeButtons("Tear open the pack", tear, "Visit the tree", () => {
      delivery = "";
      render("tree");
    });
  } else if (step === "pack") {
    copy(
      "01   /   UNWRAP",
      "A gift for",
      draft.name + ".",
      "Tear the foil to reveal your pet’s card. Which of the seven finishes will you find?",
    );
    activeButtons("Tear open the pack", tear, "Edit photos & wish", () =>
      edit(joining, draft),
    );
  } else if (step === "mystery") {
    copy(
      "THE REVEAL",
      "One little",
      "surprise.",
      "Your card is ready. Which foil finish did you get?",
    );
    activeButtons("Reveal card", reveal);
  } else if (card) {
    copy(
      "02   /   COLLECTIBLE",
      draft.name + " drew",
      styles[draft.finish][0] + ".",
      delivery
        ? "Tuck this card into the album to read the letter inside."
        : "Add it to your collection. Keep it private or invite a friend to join your Christmas tree.",
    );
    activeButtons(
      delivery
        ? "Read the card"
        : demo
          ? "Preview the album"
          : "Add to my cards",
      collect,
      "Download PNG",
      () => downloadCanvas(collector(draft, art.alpine), "pet-card.png"),
      videoType() ? "Make a 7s video" : null,
      () => makeReel(draft),
    );
  } else if (sealing) {
    copy(
      "04   /   TRIM THE TREE",
      "Place " + draft.name + "’s",
      "ornament.",
      "Drag the little portrait onto the glowing ring, or tap below to hang it.",
    );
    activeButtons(
      "Hang my ornament",
      hang,
      joining ? "Back to the tree" : "Read my letter",
      () => (joining ? render("tree") : letter()),
    );
    const [x, y] = visual ? visual.target(slots.length - 1) : [50, 50];
    $("target").style.left = x + "%";
    $("target").style.top = y + "%";
    $("bauble").querySelector("img").src = face(draft);
    resetDrag();
  } else {
    const nextLevel = levels.find(([n]) => n > count),
      host = tree[0];
    const countHint = nextLevel
      ? "Add " +
        (nextLevel[0] - count) +
        " more " +
        (nextLevel[0] - count === 1 ? "pet" : "pets") +
        " for " +
        (nextLevel[0] === 2
          ? "a friendship card"
          : nextLevel[1].toLowerCase()) +
        ". Tap a portrait to read a wish."
      : "The star show is on! Tap a portrait to read a wish.";
    copy(
      role === "guest"
        ? "YOU’RE INVITED"
        : count +
            " " +
            (count === 1 ? "ORNAMENT" : "ORNAMENTS") +
            "   ·   " +
            config.year,
      label() + "’s",
      "Christmas tree.",
      role === "guest"
        ? "There’s room for your pet. Add a photo and leave a Christmas wish."
        : countHint,
    );
    words("address", address(host.to));
    words("wishText", host.wish);
    words("signed", "With love, " + host.name);
    ribbon(book());
    if (
      role === "member" &&
      remote?.shared &&
      tree.find((p) => p.id === remote.mine)?.sealed
    ) {
      copy(
        "YOUR GIFT IS ON ITS WAY",
        "Waiting for",
        label() + ".",
        "Your pet is visible to you. Once " +
          label() +
          " accepts, your two pets become friends. Only you two can see your reply.",
      );
    }
    if (role === "guest")
      activeButtons(
        "Add my pet",
        () => {
          showPost("guest", tree[0], null, false);
          joinFromCard();
        },
        "Make my own tree",
        () => createFrom(),
      );
    else if (role === "member")
      activeButtons(
        "Invite another friend",
        () => inviteFromPet(tree.find((p) => p.id === remote?.mine)),
        "Open our pop-up card",
        () => {
          const me = active().find((p) => p.id === remote?.mine);
          if (me) showPost("done", tree[0], me);
          else members();
        },
      );
    else if (pending) {
      copy(
        "CHRISTMAS POST   ·   " + (gifts.length || 1) + " UNOPENED",
        "A gift from",
        (gifts[0]?.name || "Coco") + ".",
        demo
          ? "Try a friend’s reply. Open the little parcel under the tree to meet Coco."
          : "Accept to become pet friends and add their card to your album. You can also decline.",
      );
      activeButtons(
        (demo ? "Open " : "Accept & open ") +
          (gifts[0]?.name || "Coco") +
          "’s gift",
        unwrap,
        "Invite a friend",
        invite,
        demo ? "Make my own tree" : "Manage gifts",
        () => (demo ? createFrom() : members()),
      );
    } else if (demo)
      activeButtons(
        "Save friendship card",
        () => saveScene(true),
        "Make my own tree",
        () => createFrom(),
        "Invite a friend",
        invite,
      );
    else
      activeButtons(
        "Invite a friend",
        invite,
        remote?.shared ? "Manage friends" : "Add a pet here",
        () => (remote?.shared ? members() : edit(true)),
        "Tree rewards",
        rewards,
      );
    if (pageCount(count) > 1) {
      $("rowPets").append(
        btn(
          "Page " + (albumPage + 1) + " of " + pageCount(count) + "  ›",
          () => {
            albumPage = nextPage(albumPage, count);
            render("tree");
          },
          "more",
        ),
      );
    }
  }
  if (!refresh) {
    scrollTo(0, 0);
    if (!reduced)
      document.querySelector("h1").animate(
        [
          { opacity: 0.25, transform: "translateY(9px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 410 },
      );
  }
}
function resetDrag() {
  $("bauble").style.left = "83%";
  $("bauble").style.top = "81%";
  $("bauble").classList.remove("drag");
}
let drag;
$("bauble").onpointerdown = (e) => {
  if (busy) return;
  drag = [e.clientX, e.clientY];
  $("bauble").setPointerCapture(e.pointerId);
  $("bauble").classList.add("drag");
};
$("bauble").onpointermove = (e) => {
  if (!drag) return;
  const r = $("stage").getBoundingClientRect();
  $("bauble").style.left = e.clientX - r.left + "px";
  $("bauble").style.top = e.clientY - r.top + "px";
};
$("bauble").onpointerup = (e) => {
  if (!drag) return;
  const r = $("target").getBoundingClientRect();
  const ok =
    Math.hypot(
      e.clientX - r.left - r.width / 2,
      e.clientY - r.top - r.height / 2,
    ) <
      r.width * 0.95 ||
    Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 7;
  drag = null;
  resetDrag();
  if (ok) hang();
  else toast("Aim for the glowing ring or tap Hang my ornament.");
};
$("bauble").onpointercancel = () => {
  drag = null;
  resetDrag();
};
$("bauble").onclick = (e) => {
  if (e.detail === 0) hang();
};
$("target").onclick = () => hang();
function newSession() {
  delivery = "";
  gifts = [];
  tree = [];
  draft = { ...examples[0], finish: rand() };
  albumPage = 0;
  demo = false;
  remote = null;
  joining = false;
  role = "host";
  serial++;
  if (location.hash)
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search,
    );
}
function home() {
  if (busy) return;
  newSession();
  render("home");
}
function createFrom(p) {
  newSession();
  render("home");
  edit(false, p);
}
function tear() {
  if (busy) return;
  if (visual) visual.rip();
  else {
    ripping();
    opened();
  }
}
function ripping() {
  document.body.classList.add("tearing");
  if (step === "home") {
    Object.assign(draft, { mask: examples[0].mask, cut: examples[0].cut });
    demo = true;
    joining = false;
  }
  busy = true;
  visible("fan", false);
  crunch();
  $("action").disabled = true;
  visible("skip");
  words("hint", "Unwrapping…");
}
function opened() {
  busy = false;
  render("mystery", true);
  bells([659, 988]);
}
function reveal() {
  if (step !== "mystery" || busy) return;
  busy = true;
  $("action").disabled = true;
  rustle(0.38, 2800);
  if (visual) visual.flip();
  else revealed();
}
function revealed() {
  render("card", true);
  shine();
}
function address(name) {
  return /^(dear|to) /i.test(name) ? name : "To " + name;
}
let stageCard,
  postMode = "",
  postA,
  postB,
  replyDraft,
  posting = false,
  guestEditor = false,
  directInvite = false;
const theater = $("letter");
function startPostSound() {
  if (!started) sound();
  bells([659, 784, 988, 1318], 0.12, 0.029);
}
function postClose() {
  if (posting) return;
  theater.close();
  stageCard?.stop();
  postMode = "";
  guestEditor = false;
}
function leavePost() {
  if (posting) return;
  const mode = postMode;
  postClose();
  if (mode === "landing") return;
  if (
    mode === "guest" ||
    mode === "preview" ||
    mode === "gift" ||
    mode === "done"
  ) {
    delivery = "";
    render("tree");
  }
}
$("postLogo").onclick = goHome;
$("leaveCard").onclick = leavePost;
theater.oncancel = (e) => {
  e.preventDefault();
  leavePost();
};
$("postAudio").onclick = async () => {
  await sound();
  syncPostAudio();
};
function syncPostAudio() {
  $("postAudio").innerHTML = icon(on ? "sound" : "mute");
  $("postAudio").setAttribute("aria-label", on ? "Mute music" : "Play music");
}
$("foldAgain").onclick = () => {
  startPostSound();
  stageCard?.replay();
};
$("paperWorld").onkeydown = (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    spotAction();
  }
};
function spotAction() {
  if (posting) return;
  if (["landing", "guest", "share", "host", "ready"].includes(postMode))
    $("openLetter").click();
  else stageCard?.snow();
}
function postUI(
  kicker,
  lead,
  accent,
  help,
  main,
  fn,
  alt,
  second,
  more,
  third,
) {
  words("postKicker", kicker);
  words("postLead", lead);
  words("postAccent", accent);
  words("postHelp", help);
  for (const [key, label, action] of [
    ["openLetter", main, fn],
    ["postAlt", alt, second],
    ["postThird", more, third],
  ]) {
    const b = $(key);
    b.textContent = label || "";
    b.hidden = !label;
    b.disabled = false;
    b.onclick = () => {
      if (!posting) action?.();
    };
  }
}
function inviteFromPet(p) {
  if (posting || !p) return;
  if (theater.open) postClose();
  home();
  // Carry only this person's own portrait. A new invitation starts with fresh notes.
  edit(
    false,
    {
      ...p,
      to: config.recipient,
      wish: config.greeting,
      secret: "",
      birthday: "",
    },
    true,
  );
}
function joinFromCard(p) {
  guestEditor = true;
  edit(true, p);
}
function showPost(mode, a, b = null, animate = true) {
  postMode = mode;
  visible(
    "nativeShare",
    mode === "ready" && typeof navigator.share === "function",
  );
  visible("duoDownload", mode === "preview" && !!b);
  $("duoDownload").onclick = savePost;
  postA = a;
  postB = b;
  syncPostAudio();
  visible("postNext", mode === "done" && !!b);
  words(
    "postNext",
    demo ? "Open our sample yearbook →" : "Invite another friend →",
  );
  $("postNext").onclick = () => {
    if (!demo) return inviteFromPet(b);
    postClose();
    openAlbum([a, b], 0, "sample");
  };
  const note = mode === "gift" || mode === "preview" || mode === "done" ? b : a;
  words("dear", address(note.to) + ",");
  words("greeting", note.wish);
  words("author", "— " + note.name);
  visible("inkNote", !["share", "ready"].includes(mode));
  visible("postShare", mode === "ready");
  words("postErr", "");
  const lead = a.name + " saved";

  const alt = () => {
    postClose();
    home();
    edit(false, null, true);
  };
  const treeView = () => {
    postClose();
    delivery = "";
    render("tree");
    visual?.snow();
  };
  const openPack = () => {
    postClose();
    delivery = "invite";
    draft = a;
    render("pack");
  };

  const experience = () => {
    newSession();
    tree = [a];
    role = "guest";
    demo = true;
    draft = a;
    render("tree");
    showPost("guest", a, null, false);
    joinFromCard();
  };
  const online = links && remote?.shared;
  const makeStart = () => {
    postClose();
    render("hang");
    shine();
    startPostSound();
  };
  words(
    "postScope",
    mode === "landing"
      ? "Free to try · Sign in to share"
      : demo
        ? "Sample · On this device"
        : online
          ? "Private invitation · iai.pet"
          : "Draft · This tab only",
  );
  if (mode === "landing") {
    postUI(
      "A CHRISTMAS INVITATION",
      lead,
      "you a spot.",
      "Tap the empty frame to make a card together.",
      "Add my pet",
      experience,
      "Make my own invitation",
      alt,
      "Try " + a.name + "’s pack →",
      () => {
        postClose();
        tear();
      },
    );
  } else if (mode === "guest") {
    postUI(
      "YOU’RE INVITED",
      lead,
      "you a spot.",
      demo
        ? "Try a photo or use Coco. See the two of you together before you finish."
        : online
          ? "Add your pet to the empty frame. You’ll see your card together before you send it."
          : "Add your pet and save your card together. This copy stays on your device.",
      "Add my pet",
      () => joinFromCard(),
      "Unwrap " + a.name + "’s card",
      openPack,
      "Visit the tree",
      treeView,
    );
  } else if (mode === "preview") {
    postUI(
      "YOUR CARD TOGETHER",
      a.name + " &",
      b.name,
      online
        ? "Send a sealed gift to " +
            a.name +
            ". Only you two can see it. " +
            (account.user ? "" : "Sign in to send. ") +
            "You can download the photo now."
        : demo
          ? "Finish the card to save a picture of you both."
          : "Save your card together on this device. Nothing will be sent automatically.",
      online ? "Send my gift to " + a.name : "Finish our card",
      confirmPair,
      "Edit my photo & wish",
      () => joinFromCard(b),
      "Back to invitation",
      () => showPost("guest", a, null, false),
    );
  } else if (mode === "done" || mode === "gift") {
    const shared =
      mode === "done" &&
      online &&
      !!tree.find((p) => p.id === remote.mine)?.sealed;
    postUI(
      shared ? "GIFT SENT" : "CHRISTMAS TOGETHER",
      a.name + " &",
      b.name,
      shared
        ? a.name +
            " has a surprise waiting under the tree. Save a copy while you wait."
        : "A little Christmas keepsake for the two of you.",
      "Download our photo",
      savePost,
      mode === "gift" ? "Back to the tree" : "Unwrap " + a.name + "’s card",
      mode === "gift" ? treeView : openPack,
      mode === "gift"
        ? "Save both collectible cards"
        : "See our Christmas tree",
      mode === "gift"
        ? () => {
            treeView();
            saveScene(true, b);
          }
        : treeView,
    );
  } else if (mode === "host") {
    postUI(
      "YOUR CHRISTMAS CARD",
      "Who’s joining",
      a.name + "?",
      "Invite a friend to fill the empty frame and send a pet card back.",
      "Invite a friend",
      async () => {
        tree = [a];
        joining = false;
        albumPage = 0;
        render("tree");
        postLock(true);
        try {
          if (!demo) await localSave();
        } finally {
          postLock(false);
        }
        showPost("share", a, null, false);
      },
      step === "pack" ? "Unwrap my collectible" : "Hang my ornament",
      step === "pack"
        ? () => {
            postClose();
            tear();
          }
        : makeStart,
      "Download my card",
      savePost,
    );
  } else if (mode === "share" && localPreview) {
    postUI(
      "LOCAL PREVIEW",
      a.name + " saved",
      "a spot.",
      "Try the invitation as a friend. Nothing will be uploaded or sent.",
      "Preview as a friend",
      () => {
        postClose();
        newSession();
        tree = [a];
        draft = a;
        role = "guest";
        demo = true;
        render("tree");
        showPost("guest", a);
      },
      "Back to the tree",
      treeView,
    );
    words("postScope", "Preview only · On this device");
  } else if (mode === "ready" || mode === "share") {
    const ready = mode === "ready";
    if (ready) {
      $("postURL").value =
        location.origin + "/#join=" + remote.id + "." + remote.invite;
      $("visitGuest").hidden = true;
    }
    postUI(
      "INVITE A FRIEND",
      a.name + " saved",
      "a spot.",
      ready
        ? "Send this link to one friend. It expires in 7 days or after one reply. Create another link for each friend."
        : "Share " +
            a.name +
            "’s cropped portrait, answer and notes with one friend. Only you can see all replies. Sign in to keep your tree.",
      ready ? "Copy invitation link" : "Create private invitation",
      ready ? copyPost : sharePost,
      ready ? "Invite another friend" : "Back to the tree",
      ready ? sharePost : treeView,
      ready ? "Back to the tree" : null,
      treeView,
    );
    if (ready && typeof navigator.share === "function") {
      words("openLetter", "Share invitation");
      $("openLetter").onclick = shareNative;
      words("nativeShare", "Copy invitation link");
      $("nativeShare").onclick = copyPost;
    }
    words("postScope", "One link per friend · No public gallery");
  } else if (mode === "joining") {
    postUI(
      "A NEW ORNAMENT",
      a.name + " &",
      b.name,
      role === "guest" && remote?.shared
        ? "Your friend will receive a wrapped gift when you hang the ornament."
        : "Hang the new portrait on your Christmas tree.",
      "Place my ornament",
      makeStart,
      "Download our photo",
      savePost,
    );
  }
  if (!theater.open) {
    theater.showModal();
    $("postRoom").focus({ preventScroll: true });
  }
  theater.scrollTop = 0;
  theater.dataset.mode = mode;
  try {
    stageCard ??= createPostcard($("paperWorld"), art.village, spotAction);
    stageCard.set(a, b, animate);
    $("paperWorld").setAttribute(
      "aria-label",
      b
        ? "Pop-up card with " + a.name + " and " + b.name + ". Drag to turn."
        : "Pop-up card with " +
            a.name +
            ". Drag to turn or press Enter to fill the empty frame.",
    );
  } catch (error) {
    console.warn("Using a still invitation", error.message);
    visible("paperWorld", false);
    visible("postFlat");
    $("postFlat").style.backgroundImage = 'url("' + art.village.src + '")';
    $("flatHost").src = face(a);
    $("flatGuest").replaceChildren(
      b ? img(face(b), b.name) : document.createTextNode("+ Your pet"),
    );
    $("flatGuest").onclick = spotAction;
    words("foldHint", "Still card · WebGL unavailable");
  }
  if (animate) bells([523, 659, 784, 1046], 0.125, 0.022);
}
function postLock(flag) {
  posting = flag;
  for (const k of [
    "openLetter",
    "postAlt",
    "postThird",
    "leaveCard",
    "postLogo",
    "postAccount",
  ])
    $(k).disabled = flag;
}
async function confirmPair() {
  if (posting || !replyDraft) return;
  const friend = replyDraft,
    host = tree[0];
  postLock(true);
  words("openLetter", "Wrapping your gift…");
  try {
    if (remote?.shared) {
      const ref = remote;
      const response = await api("POST", cloudCard(friend), ref);
      await receive(response, ref);
    } else {
      tree.push(friend);
      role = "member";
      remote = { id: uid(), first: host.id, shared: false, mine: friend.id };
      if (!demo) await localSave();
    }
    draft = friend;
    joining = false;
    delivery = "";
    albumPage = lastPage(active().length);
    render("tree");
    postLock(false);
    if (demo) samplePair = [host, friend];
    showPost("done", host, friend, false);
    refresh().catch(() => {});
    startPostSound();
    stageCard?.snow();
  } catch (e) {
    postLock(false);
    words("openLetter", "Try sending again");
    words("postErr", e.message);
  }
}
async function sharePost() {
  postLock(true);
  words("openLetter", "Preparing invitation…");
  try {
    await authorize();
    let ref = remote;
    const former = remote;
    if (ref?.shared) {
      if (role !== "host") throw Error("Only the owner can invite friends.");
      ref.invite = (
        await request("trees/" + ref.id + "/invites", "POST", {})
      ).invite;
    } else {
      const res = await api("POST", cloudCard(tree[0]), null);
      ref = {
        shared: true,
        id: res.id,
        admin: true,
        invite: res.invite,
        rev: 0,
      };
    }
    const data = await api("GET", null, ref);
    if (former && !former.shared) {
      forget(former);
      await vault("delete", "tree-" + former.id);
    }
    remote = ref;
    role = "host";
    demo = false;
    await vault("delete", "card-" + tree[0].id);
    await receive(data, ref);
    render("tree", true);
    refresh().catch(() => {});
    postLock(false);
    showPost("ready", tree[0], null, false);
  } catch (e) {
    postLock(false);
    words("openLetter", "Try again");
    words("postErr", e.message);
  }
}
async function shareNative() {
  if (postMode !== "ready") return;
  try {
    await navigator.share({
      title: "Christmas with " + postA.name,
      text: postA.name + " saved your pet a spot on the Christmas tree!",
      url: $("postURL").value,
    });
  } catch (e) {
    if (e.name !== "AbortError")
      words("postErr", "Sharing is unavailable. Copy the link below instead.");
  }
}
async function copyPost() {
  try {
    await navigator.clipboard.writeText($("postURL").value);
    words(
      $("nativeShare").hidden ? "openLetter" : "nativeShare",
      "Link copied!",
    );
  } catch {
    $("postURL").select();
    words("postErr", "Copy the selected link to share it.");
  }
}
function savePost() {
  const a = postA,
    b = postB;
  if (!stageCard) {
    if (b) {
      const canvas = surface(1200, 930);
      canvas.fillStyle = "#0b332d";
      canvas.fillRect(0, 0, 1200, 930);
      text(canvas, "Christmas together", 136, 82, "#f9e6b9", "italic", 1060);
      [a, b].forEach((pet, i) =>
        canvas.drawImage(
          collector(pet, art.alpine),
          112 + 510 * i,
          189,
          462,
          654,
        ),
      );
      text(canvas, "iai.pet  ·  " + config.year, 894, 31, "#eed6aa");
      downloadCanvas(canvas.canvas, "christmas-together.png");
    } else downloadCanvas(collector(a, art.alpine), "christmas-card.png");
    return;
  }
  const c = surface(1440, 1800),
    g = c.createLinearGradient(0, 0, 1150, 1800);
  g.addColorStop(0, "#092420");
  g.addColorStop(0.52, "#214f44");
  g.addColorStop(1, "#091e20");
  c.fillStyle = g;
  c.fillRect(0, 0, 1440, 1800);
  for (let i = 0; i < 280; i++) {
    c.fillStyle = i % 9 ? "#ffe2a363" : "#ffe7a8";
    burst(
      c,
      55 + ((i * 199) % 1330),
      60 + ((i * 443) % 1680),
      i % 13 === 0 ? 10 : 2.9,
    );
  }
  for (const s of [35, 44]) {
    c.strokeStyle = "#ddbf81";
    c.lineWidth = s === 35 ? 3 : 1;
    c.strokeRect(s, s, 1440 - 2 * s, 1800 - 2 * s);
  }
  text(
    c,
    "C H R I S T M A S    P O S T     ·     " + config.year,
    164,
    38,
    "#f5d49b",
  );
  text(
    c,
    b ? a.name + " & " + b.name : a.name + "’s Christmas",
    323,
    148,
    "#fff1d6",
    "italic",
    1200,
  );
  c.drawImage(stageCard.capture(), 25, 350, 1390, 1105);
  greetingLines(c, (b || a).wish, 1529, 1190, 175, 63, "#fff4dc");
  text(c, "✦    iai.pet    ✦", 1700, 44, "#e9c887");
  downloadCanvas(c.canvas, "christmas-together.png");
  words("postErr", "Your keepsake is ready.");
}
function letter() {
  if (delivery === "reply") showPost("gift", tree[0], draft);
  else if (delivery === "invite") {
    delivery = "";
    render("tree");
    if (role === "member")
      showPost(
        "done",
        tree[0],
        tree.find((p) => p.id === remote.mine),
      );
    else showPost("guest", tree[0]);
  } else if (joining) showPost("joining", tree[0], draft);
  else showPost("host", draft);
}
function invite() {
  showPost("share", tree[0]);
}
$("skip").onclick = () => {
  visual?.skip();
  visible("skip", false);
};
$("home").onclick = goHome;
$("restart").onclick = () => {
  if (busy) return;
  if (step === "tree" || step === "hang") {
    visual?.front();
    setOrbit(false);
    visual?.replay();
    visual?.snow();
    bells();
  } else render("pack");
};
$("snow").onclick = () => {
  visual?.snow();
  bells([1046, 1318, 1568]);
};
$("front").onclick = () => {
  setOrbit(false);
  visual?.front();
};
$("auto").onclick = () => setOrbit(!orbit);
let editingJoin = false,
  editingDraft = false;
$("extraFields").onclick = () => {
  const show = $("wishPart").hidden;
  visible("wishPart", show);
  $("editor").classList.toggle("expanded", show);
  $("extraFields").setAttribute("aria-expanded", String(show));
  words(
    "extraFields",
    show ? "Hide card options −" : "Add a wish & personalize ＋",
  );
  if (show) $("extraFields").scrollIntoView({ block: "start" });
};
function formPage() {
  visible("petPart");
  visible("toField", !editingJoin);
  visible("extraFields");
  visible("wishPart", false);
  $("editor").classList.remove("expanded");
  $("extraFields").setAttribute("aria-expanded", "false");
  words("extraFields", "Add a wish & personalize ＋");
  words(
    "formPhase",
    guestEditor
      ? "CHRISTMAS WITH " + tree[0].name.toUpperCase()
      : "CHRISTMAS   /   " + config.year,
  );
  words(
    "formTitle",
    guestEditor
      ? "Add your pet"
      : editingDraft
        ? "Edit your card"
        : "Meet your pet",
  );
  words(
    "confirm",
    guestEditor
      ? "Preview us together"
      : directInvite
        ? "Preview invitation"
        : "Make my pack",
  );
  words(
    "notice",
    editingJoin && remote?.shared
      ? "Preview first. Sign in to send your portrait and message to " +
          tree[0].name +
          "."
      : "Free to create. Your photo stays on this device until you save online or share.",
  );
  words("error", "");
  $("editor").scrollTop = 0;
}
function preview() {
  const c = crop(chosen[0], +$("zoom").value, +$("x").value, +$("y").value);
  $("preview").src = c.toDataURL("image/jpeg", 0.84);
  return c;
}
function showChosen() {
  preview();
  words(
    "photosInfo",
    chosen.length +
      " of 4 photos · Only the first crop goes online. Tap a photo to choose it.",
  );
  const r = $("photosRow");
  r.replaceChildren();
  chosen.forEach((pic, i) => {
    const b = btn("", () => {
      chosen.unshift(chosen.splice(i, 1)[0]);
      resetCrop();
      showChosen();
    });
    b.type = "button";
    b.setAttribute("aria-label", "Use photo " + (i + 1) + " first");
    b.append(img(pic.src));
    r.append(b);
  });
}
function resetCrop(p) {
  for (const k of ["zoom", "x", "y"])
    $(k).value = p?.[k] ?? (k === "zoom" ? 1 : 0.5);
}
function drawStamps() {
  const group = $("stampInks");
  group.replaceChildren();
  ["Cranberry", "Pine", "Ochre"].forEach((name, i) => {
    const b = btn(name, () => {
      inkChoice = i;
      drawStamps();
    });
    b.type = "button";
    b.setAttribute("aria-pressed", i === inkChoice);
    const c = surface(100);
    paw(c, 50, 54, 77, $("animal").selectedIndex * 3 + i);
    b.prepend(c.canvas);
    group.append(b);
  });
}
$("animal").onchange = drawStamps;
let uploadVersion = 0;
async function edit(join, p, direct = false) {
  if (busy) return;

  clearPaused();
  directInvite = direct;
  if (join && tree.length >= 60)
    return toast(
      "This tree has room for 60 pets. Start a fresh tree to keep going.",
    );
  if (!theater.open) guestEditor = false;
  $("editor").classList.toggle("quick", guestEditor);
  const greeting = $("wish").closest("label");
  if (guestEditor) $("petPart").append(greeting);
  else $("toField").after(greeting);
  $("wish").rows = 2;

  editingJoin = join;
  editingDraft = p === draft;
  const src = p || examples[join && tree[0]?.name !== examples[1].name ? 1 : 0];
  const ticket = ++uploadVersion;
  const initial =
    src === examples[0] || src === examples[1]
      ? [src.source]
      : await Promise.all(src.photos.map(load));
  if (ticket !== uploadVersion) return;
  chosen = initial;
  $("design").value = src.design || "winter";
  $("animal").selectedIndex = Math.floor((src.stamp || 0) / 3);
  inkChoice = (src.stamp || 0) % 3;
  drawStamps();
  $("autoCut").checked = !p || !!src.mask;
  $("petName").value = src.name;
  $("petName").dataset.sample = p ? "" : src.name;
  $("prompt").value = p?.question || "My favorite treat";
  $("answer").value = p?.answer || "";
  $("trait").value = src.trait;
  $("to").value = join ? label() : src.to;
  $("secret").value = p?.secret || "";
  $("wish").value =
    join && !p
      ? "Here’s to warm paws and snowy adventures together!"
      : src.wish;
  $("birth").max = new Date().toISOString().slice(0, 10);
  $("birth").value = p?.birthday || "";
  $("remember").checked = !!p?.birthday;
  $("upload").value = "";
  $("confirm").disabled = false;
  document.querySelector(".adjust").open = false;
  resetCrop(src);
  showChosen();
  if (!p || p === examples[1])
    words("photosInfo", "Sample photo · Choose yours or try " + src.name + ".");
  formPage(0);
  if (!$("editor").open) $("editor").showModal();
}
for (const k of ["x", "y", "zoom"]) $(k).oninput = preview;
$("upload").onchange = () => readPhotos(Array.from($("upload").files));
async function readPhotos(files) {
  if (!files.length) return;
  if (files.length > 4) {
    words("error", "Choose up to four photos.");
    return;
  }
  const ticket = ++uploadVersion;
  $("confirm").disabled = true;
  words("error", "Preparing photos…");
  try {
    const list = [];
    for (const file of files) {
      const url = URL.createObjectURL(file);
      try {
        list.push(await load(compress(await load(url))));
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    if (ticket !== uploadVersion) return;
    chosen = list;
    if (!$("editor").open) {
      formPage(0);
      $("editor").showModal();
    }
    resetCrop();
    showChosen();
    if ($("petName").dataset.sample === $("petName").value)
      $("petName").value = "";
    delete $("petName").dataset.sample;
    if (examples.some((p) => p.secret === $("secret").value))
      $("secret").value = "";
    words("error", "");
  } catch {
    words("error", "Please choose a readable JPG, PNG or WebP photo.");
  } finally {
    if (ticket === uploadVersion) $("confirm").disabled = false;
  }
}
$("petName").addEventListener(
  "input",
  () => delete $("petName").dataset.sample,
);
$("petForm").onsubmit = async (e) => {
  e.preventDefault();
  if ($("confirm").disabled) return;
  const name = $("petName").value.trim();
  if (!name) {
    words("error", "Please enter a name.");
    return;
  }

  joining = editingJoin;
  const p = {
    name,
    id: uid(),
    photos: chosen.map((photo) =>
      photo.src.startsWith("data:image/jpeg;") ? photo.src : compress(photo),
    ),
    trait: $("trait").value,
    to: $("to").value.trim() || config.recipient,
    wish: $("wish").value.trim() || config.greeting,
    question: $("prompt").value,
    answer: $("answer").value.trim(),
    secret: $("secret").value.trim(),
    finish: editingDraft ? draft.finish : rand(),
    x: +$("x").value,
    y: +$("y").value,
    zoom: +$("zoom").value,
    crop: preview(),
    birthday: $("birth").value,
  };
  const job = ++uploadVersion;
  p.design = $("design").value;
  p.stamp = $("animal").selectedIndex * 3 + inkChoice;
  p.serial = (editingDraft && draft.serial) || p.id.slice(0, 6).toUpperCase();
  p.made = (editingDraft && draft.made) || Date.now();
  const cutRequested = $("autoCut").checked;
  $("confirm").disabled = true;
  words(
    "confirm",
    guestEditor ? "Making your portrait…" : "Wrapping your card…",
  );
  if (cutRequested) {
    p.mask = await maskFor(p.crop).catch(() => null);
    if (p.mask) p.cut = await silhouette(p.crop, p.mask).catch(() => null);
  }
  if (job !== uploadVersion || !$("editor").open) return;
  draft = p;
  $("editor").close();
  if (guestEditor && editingJoin && theater.open) {
    guestEditor = false;
    replyDraft = p;
    showPost("preview", tree[0], p, false);
    stageCard?.snow();
    startPostSound();
  } else if (directInvite && !editingJoin) {
    render("pack");
    showPost("host", p);
  } else {
    if (theater.open) postClose();
    render("pack");
    if (cutRequested && !p.cut)
      toast("We kept the original background for a clearer portrait.");
  }
  if ($("remember").checked) {
    try {
      await vault("save", "pet-" + p.id, {
        type: "pet",
        ...plain(p),
        birthday: p.birthday,
      });
    } catch {
      toast("Profile storage unavailable. Your pack is ready.");
    }
  }
};
async function api(
  method = "GET",
  body,
  ref = remote,
  check = false,
  collection = "",
) {
  if (method === "POST" && ref) await authorize();
  const path = "trees" + (ref ? "/" + ref.id : "");
  const headers = ref?.invite ? { "x-invitation": ref.invite } : {};
  const data = await request(path, method, body, {
    ...headers,
    ...(check ? { "if-none-match": String(ref.rev) } : {}),
  });
  if (!data?.people) return data;
  const cached = new Map((remote === ref ? tree : []).map((p) => [p.id, p]));
  // Read only portraits for the open book. The first entry is the tree owner.
  if (collection === "mine")
    data.people = data.people.filter((p) => p.id === ref.mine);
  if (collection === "friends")
    data.people = data.people.filter(
      (p, index) =>
        !p.sealed && !p.hidden && (ref.admin ? p.id !== ref.mine : index === 0),
    );
  const queue = data.people.slice();
  async function fill() {
    while (queue.length) {
      const item = queue.shift(),
        old = cached.get(item.id);
      const art =
        old || (await request(path + "/art/" + item.id, "GET", null, headers));
      Object.assign(item, { ...art, ...item });
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, queue.length) }, fill));
  return data;
}
function keepReference() {
  if (!remote) return;
  shelfData = stored();
  shelfData.trees = [
    { ...remote, name: label(), role },
    ...shelfData.trees.filter((t) => !(t.id === remote.id && t.role === role)),
  ];

  if (remote.shared)
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search + "#tree=" + remote.id,
    );
  else
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search + "#local=" + remote.id,
    );
}
async function localSave() {
  if (!remote) remote = { id: uid(), first: tree[0].id, shared: false };
  try {
    await vault("save", "tree-" + remote.id, {
      type: "tree",
      data: tree.map(plain),
    });
    keepReference();
  } catch {
    toast("Keep this page open. Local storage is unavailable.");
  }
}
async function receive(data, ref) {
  if (!data) return;
  // Reuse decoded portraits when only membership or visibility changes.
  const cached = new Map(tree.map((p) => [p.id, p]));
  const loaded = await Promise.all(
    data.people.map((p) => {
      const previous = cached.get(p.id);
      return previous?.crop
        ? { ...p, crop: previous.crop, cut: previous.cut }
        : prepare(p);
    }),
  );
  if (remote !== ref || data.rev < ref.rev) return;
  tree = loaded;
  gifts = data.gifts || [];
  remote.rev = data.rev;
  remote.expires = data.expires;
  if (data.pet && data.key && !remote.admin) {
    remote.mine = data.pet;
    remote.key = data.key;
    delete remote.invite;
    role = "member";
  }
  if (role === "member" && !tree.some((p) => p.id === remote.mine))
    role = "guest";
  if (role !== "guest") keepReference();
}
function arrival() {
  delivery = "";
  draft = tree[0];
  render("tree");
  if (role === "guest") showPost("guest", tree[0]);
  else if (
    role === "member" &&
    tree.some((p) => p.id === remote.mine && !p.hidden)
  )
    showPost(
      "done",
      tree[0],
      tree.find((p) => p.id === remote.mine),
    );
}
async function unwrap() {
  if (busy || step !== "tree") return;
  busy = true;
  const ref = remote,
    gift = gifts[0];
  try {
    if (gift) {
      const data = await api("PATCH", { id: gift.id, unwrap: true }, ref);
      if (remote !== ref) return;
      await receive(data, ref);
      refresh().catch(() => {});
      draft = tree.find((p) => p.id === gift.id);
    } else if (demo) {
      draft = examples[1];
      tree.push(draft);
    } else return;
    if (!draft) throw Error("That gift was withdrawn.");
    albumPage = lastPage(active().length);
    delivery = "reply";
    render("pack");
    bells();
  } catch (e) {
    toast(e.message);
  } finally {
    busy = false;
  }
}
$("present").onclick = unwrap;
async function hang() {
  if (step !== "hang" || busy) return;
  busy = true;
  $("action").disabled = true;
  const count = active().length;
  try {
    if (remote?.shared) {
      const data = await api("POST", cloudCard(draft));
      await receive(data, remote);
    } else {
      if (!joining) tree = [];
      tree.push(draft);
      if (role === "guest") {
        role = "member";
        remote = {
          id: uid(),
          first: tree[0].id,
          shared: false,
          mine: draft.id,
        };
      }
      if (!demo) await localSave();
    }
    joining = false;
    albumPage = lastPage(active().length);
    render("tree");
    shine();
    visual?.snow();
    const n = active().length;
    if (role === "member" && remote?.shared) {
      toast("Gift sent! Your friend can unwrap it under their tree.");
      return;
    }
    const unlock = levels.find(([k]) => k === n);
    toast(
      draft.name +
        " is on the tree!" +
        (unlock ? "  ✦  " + unlock[1] + " unlocked" : ""),
    );
    if (book().length > 5) visual?.back();
  } catch (err) {
    toast(err.message);
  } finally {
    busy = false;
    $("action").disabled = false;
  }
}
async function openTree(ref, mode) {
  const ticket = ++serial;
  try {
    if (ref.shared) {
      const data = await api("GET", null, ref);
      if (ticket !== serial) return;
      remote = ref;
      role = data.owner ? "host" : data.pet ? "member" : "guest";
      ref.admin = data.owner;
      remote.rev = 0;
      await receive(data, ref);
    } else {
      const record = await vault("get", "tree-" + ref.id);
      if (!record) throw Error("Tree not found in this browser.");
      const loaded = await Promise.all(record.data.map(prepare));
      if (ticket !== serial) return;
      tree = loaded;
      remote = ref;
      role = mode || "host";
      keepReference();
    }
    if (ticket !== serial) return;
    demo = false;
    albumPage = 0;
    joining = false;
    if (!ref.shared) gifts = [];
    arrival();
  } catch (err) {
    toast(err.message);
    if (step === "") home();
  }
}
let syncing = false;
async function sync() {
  if (
    syncing ||
    posting ||
    document.hidden ||
    step !== "tree" ||
    !remote?.shared ||
    busy
  )
    return;
  syncing = true;
  const ref = remote;
  try {
    const data = await api("GET", null, ref, true);
    if (!data || remote !== ref || step !== "tree" || busy) return;
    const n = active().length;
    await receive(data, ref);
    if (step !== "tree" || remote !== ref) return;
    albumPage = pageAfterSync(albumPage, n, active().length);
    render("tree", true);
    if (
      theater.open &&
      postMode === "done" &&
      postB &&
      !tree.some(
        (p) => !p.hidden && (p.id === remote.mine || p.id === postB.id),
      )
    )
      postClose();
    if (
      theater.open &&
      postMode === "done" &&
      postB &&
      !tree.find((p) => p.id === remote.mine)?.sealed &&
      $("postKicker").textContent === "GIFT SENT"
    ) {
      showPost(
        "done",
        tree[0],
        tree.find((p) => p.id === remote.mine) || postB,
        false,
      );
      words(
        "postErr",
        "You’re friends! Open Yearbook to read your signed cards.",
      );
    }
    refresh().catch(() => {});
    if (theater.open && postMode === "ready" && gifts.length) {
      words(
        "postErr",
        gifts[0].name + " sent a gift! Accept to become pet friends.",
      );
      words("postThird", "Accept & open " + gifts[0].name + "’s gift");
      $("postThird").onclick = () => {
        postClose();
        unwrap();
      };
    }
    if ($("journal").open && journalMode === "tree") {
      if (!active().some((x) => x.id === pages[pageIndex]?.id))
        $("journal").close();
      else {
        const id = pages[pageIndex].id;
        pages = active();
        pageIndex = pages.findIndex((x) => x.id === id);
        if ($("overview").hidden) updateBookText();
        else {
          sortBook();
          overview(!$("volume").classList.contains("spread"));
        }
      }
    }
    if (n < active().length) {
      if (book().length > 5) visual?.back();
      else visual?.front();
      shine();
      toast(active().at(-1).name + " joined the tree!");
      if (role === "host" && !document.querySelector("dialog[open]"))
        openAlbum(active(), active().length - 1, "tree", true);
    }
    if ($("viewer").open && !tree.some((p) => p.id === lastView?.id))
      $("viewer").close();
  } catch (err) {
    if (
      err.message.includes("expired") ||
      err.status === 404 ||
      err.status === 401
    ) {
      for (const d of document.querySelectorAll("dialog[open]:not(#letter)"))
        d.close();
      if (theater.open) postClose();
      remote = null;
      home();
      toast(err.message);
    }
  } finally {
    syncing = false;
  }
}
setInterval(sync, 12000);
addEventListener("focus", sync);
document.addEventListener("visibilitychange", sync);
function sheet(heading, sub = "", tag = "CHRISTMAS PET POST") {
  const panel = $("panel"),
    c = $("contents");
  c.replaceChildren(el("div", tag, "mini"), el("h2", heading));
  if (sub) c.append(el("p", sub));
  panel.dataset.tab = "";
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  return c;
}
const dismiss = () => $("panel").close();
function forget(ref) {
  shelfData = stored();
  shelfData.trees = shelfData.trees.filter(
    (t) => t.id !== ref.id || (ref.shared && ref.admin !== t.admin),
  );
}
function rewards() {
  const n = active().length,
    c = sheet(
      "Tree magic",
      "Each new friend brings a little more magic.",
      "TREE REWARDS",
    );
  for (const [count, title] of levels) {
    const row = el("article");
    row.append(
      el("span", count <= n ? "✦" : "◇"),
      el("span", title, "grow"),
      el("small", count <= n ? "Unlocked" : count + " pets"),
    );
    c.append(row);
  }
  if (n >= 2)
    c.append(btn("Save friendship card", () => saveScene(true), "primary"));
}
function confirmAction(b, callback) {
  let confirmed = false;
  b.onclick = async () => {
    if (!confirmed) {
      b.textContent = "Confirm?";
      confirmed = true;
      return;
    }
    b.disabled = true;
    try {
      await callback();
    } catch (e) {
      b.disabled = false;
      b.textContent = "Try again";
      b.closest("dialog")
        ?.querySelector("#contents")
        ?.append(el("p", e.message, "danger"));
    }
  };
}
async function moderate(p, remove) {
  if (remote?.shared) {
    const result = await api(remove ? "DELETE" : "PATCH", {
      id: p.id,
      hidden: !p.hidden,
    });
    if (result.left) {
      location.replace("/");
      return;
    }
    await receive(result, remote);
  } else {
    if (remove) tree = tree.filter((x) => x.id !== p.id);
    else p.hidden = !p.hidden;
    if (!demo) await localSave();
  }
  if (p.id === remote?.mine && remove) {
    forget(remote);
    role = "guest";
    remote.key = null;
    remote.mine = null;
    if (!remote.shared) await vault("delete", "tree-" + remote.id);
  }
  albumPage = 0;
  render("tree");
  members();
}
function members() {
  const c = sheet(
    "Tree album",
    active().length + " ornaments · Tap a portrait to read the wish.",
    "CHRISTMAS " + config.year,
  );
  if (role === "host" && remote?.shared) {
    const revoke = btn("Revoke unused links", null, "danger");
    confirmAction(revoke, async () => {
      await request("trees/" + remote.id + "/invites", "DELETE", {});
      delete remote.invite;
      revoke.textContent = "Links revoked";
    });
    c.append(revoke);
    for (const gift of gifts) {
      const r = el("article"),
        d = btn("Decline", null, "danger");
      confirmAction(d, async () => {
        await moderate(gift, true);
      });
      r.append(el("span", gift.name + " · unopened", "grow"), d);
      c.append(r);
    }
  }
  tree.forEach((p, i) => {
    const r = el("article"),
      v = btn("", () => {
        dismiss();
        view(p);
      });
    v.append(img(face(p)), el("span", p.name + (p.hidden ? " · Hidden" : "")));
    r.append(v);
    if (i && role === "host")
      r.append(
        btn(p.hidden ? "Show" : "Hide", () =>
          moderate(p, false).catch((e) => c.append(el("p", e.message))),
        ),
      );
    if (i && (role === "host" || remote?.mine === p.id)) {
      const b = btn(role === "host" ? "Remove" : "Withdraw", null, "danger");
      confirmAction(b, () => moderate(p, true));
      r.append(b);
    }
    c.append(r);
  });
  c.append(btn("View tree rewards", rewards, "primary"));
}
async function shelf() {
  if (busy) return;
  const c = sheet(
    "My collection",
    "Device cards stay in this browser until removed. Shared trees follow your account. Drafts last for this visit.",
    "PET PASSPORT",
  );
  const records = await vault("all").catch(() => []);
  const list = stored().trees;
  if (list.length) c.append(el("h3", "Christmas trees"));
  for (const t of list) {
    const r = el("article");
    r.append(
      btn(
        t.name +
          "’s tree · " +
          (t.shared ? (t.admin ? "Shared" : "Joined") : "Local copy"),
        () => {
          dismiss();
          openTree(t, t.role);
        },
      ),
    );
    const remove = btn(
      t.shared && !t.admin ? "Leave" : "Delete",
      null,
      "danger",
    );
    confirmAction(remove, async () => {
      if (t.shared && t.admin) {
        try {
          await api("DELETE", {}, t);
        } catch (e) {
          if (!e.message.includes("expired")) throw e;
        }
      } else if (t.shared) await api("DELETE", { id: t.mine }, t);
      else await vault("delete", "tree-" + t.id);
      forget(t);
      if (remote?.id === t.id) home();
      shelf();
    });
    r.append(remove);
    c.append(r);
  }
  const cards = records.filter((r) => r.type === "card");
  if (cards.length) c.append(el("h3", "Cards on this device"));
  for (const record of cards) {
    const row = el("article");
    const show = btn("", async () => {
      dismiss();
      const all = await Promise.all(cards.map(prepare));
      openAlbum(all, cards.indexOf(record), "saved");
    });
    show.append(
      img(record.photos[0]),
      el("span", record.name + " · " + styles[record.finish][0]),
    );
    const remove = btn("Delete", null, "danger");
    confirmAction(remove, async () => {
      await vault("delete", "card-" + record.id);
      shelf();
    });
    row.append(show, remove);
    c.append(row);
  }
  const profiles = records.filter((r) => r.type === "pet");
  if (profiles.length) c.append(el("h3", "Saved pets"));
  for (const p of profiles) {
    const row = el("article"),
      use = btn("", () => {
        dismiss();
        createFrom(p);
      });
    use.append(
      img(p.photos[0]),
      el(
        "span",
        p.name + " · " + p.trait + (p.birthday ? " · " + p.birthday : ""),
      ),
    );
    const del = btn("Remove", null, "danger");
    confirmAction(del, async () => {
      await vault("delete", "pet-" + p.id);
      shelf();
    });
    row.append(use, del);
    c.append(row);
  }
  const pets = active();
  if (pets.length) {
    c.append(el("h3", "Ornaments on this tree"));
    const grid = el("div", undefined, "grid");
    for (let i = 0; i < styles.length; i++) {
      const p = pets.find((x) => x.finish === i);
      if (!p) grid.append(el("div", "✧", "empty"));
      else {
        const b = btn("", () => {
          dismiss();
          view(p);
        });
        b.append(
          img(collector(p, art.alpine).toDataURL("image/jpeg", 0.75)),
          el("span", styles[i][0]),
        );
        grid.append(b);
      }
    }
    c.append(grid);
  } else if (!list.length && !profiles.length && !cards.length)
    c.append(el("h3", "Your first ornament awaits."));
  c.append(
    btn(
      "Start a new tree",
      () => {
        dismiss();
        createFrom();
      },
      "primary",
    ),
  );
}
let binder,
  pages = [],
  pageIndex = 0,
  journalMode = "",
  turning = false,
  flipped = false,
  bookSession = 0;
const journal = $("journal");
let sheetIndex = 0,
  swapping = false,
  selected = -1,
  orderKey = "",
  albumOwner;
const stable = (p) => p.serial || p.id;
function sortBook() {
  albumOwner = pages[0];
  orderKey =
    "pet-pockets-" +
    (account.user?.id || "draft") +
    (journalMode === "tree" ? remote?.id || stable(albumOwner) : journalMode);
  try {
    const order = JSON.parse(sessionStorage.getItem(orderKey) || "[]");
    const priority = (p) => {
      const i = order.indexOf(stable(p));
      return i < 0 ? 999 : i;
    };
    pages.sort((a, b) => priority(a) - priority(b));
  } catch {}
}
function swapTo(i, j) {
  if (i === j || !pages[i] || !pages[j]) return;
  [pages[i], pages[j]] = [pages[j], pages[i]];
  try {
    sessionStorage.setItem(orderKey, JSON.stringify(pages.map(stable)));
  } catch {}
  rustle(0.24, 1700);
  selected = -1;
  fillPockets();
}
function fillPockets() {
  const root = $("pockets");
  root.replaceChildren();
  const sheets = Math.ceil(pages.length / 9);
  sheetIndex = Math.min(sheetIndex, sheets - 1);
  words(
    "sheetCount",
    swapping
      ? selected < 0
        ? "Pick a card"
        : "Pick another card"
      : "Sheet " + (sheetIndex + 1) + " / " + sheets,
  );
  words("reorder", swapping ? "Done" : "Rearrange");
  $("sheetPrev").disabled = sheetIndex === 0;
  $("sheetNext").disabled = sheetIndex + 1 >= sheets;
  for (let n = 0; n < 9; n++) {
    const i = sheetIndex * 9 + n,
      p = pages[i],
      slot = el("div", undefined, "pocket");
    if (p) {
      const card = btn("", () => {
        if (swapping) {
          if (selected === -1 || selected === i) {
            selected = selected === i ? -1 : i;
            fillPockets();
          } else swapTo(selected, i);
          return;
        }
        pageIndex = i;
        showDetail("turn");
      });
      card.setAttribute("aria-label", p.name + "’s card");
      if (i === selected) card.classList.add("selected");
      const small = surface(238, 336);
      small.drawImage(collector(p, art.alpine), 0, 0, 238, 336);
      card.append(small.canvas);
      slot.append(card);
      card.draggable = true;
      card.ondragstart = (e) => {
        e.dataTransfer.setData("text/plain", String(i));
        e.dataTransfer.effectAllowed = "move";
      };
      card.ondragover = (e) => e.preventDefault();
      card.ondrop = (e) => {
        e.preventDefault();
        const a = e.dataTransfer.getData("text/plain");
        if (/^\d+$/.test(a)) swapTo(+a, i);
      };
    } else {
      slot.textContent = "✧";
      if (
        i === pages.length &&
        !swapping &&
        journalMode === "tree" &&
        role === "host"
      ) {
        slot.replaceChildren(
          btn("＋ Invite", () => {
            journal.close();
            invite();
          }),
        );
      }
    }
    root.append(slot);
  }
}
function overview(covered) {
  binder?.cancel();
  controls(false);
  swapping = false;
  selected = -1;
  visible("detail", false);
  visible("overview");
  visible("gridBack", false);
  visible("proceed", false);
  visible("manageAlbum", journalMode !== "sample");
  words(
    "manageAlbum",
    journalMode === "tree"
      ? "Manage tree"
      : journalMode === "yearbook"
        ? "Manage friends"
        : "Manage collection",
  );
  visible("keepClub", false);
  visible("saveState", false);
  visible("bookExtras", ["yearbook", "saved"].includes(journalMode));
  const extras = $("bookExtras");
  extras.replaceChildren();
  if (journalMode === "saved") {
    const finishes = new Set(pages.map((p) => p.finish));
    const dots = el("span", undefined, "finishDots");
    dots.setAttribute("aria-hidden", "true");
    for (const [i, [name, color]] of styles.entries()) {
      const dot = el("i");
      dot.title = name;
      if (finishes.has(i)) {
        dot.style.background = color;
        dot.className = "unlocked";
      }
      dots.append(dot);
    }
    extras.append(
      dots,
      el("span", finishes.size + " of " + styles.length + " foil finishes"),
    );
  } else if (journalMode === "yearbook") {
    const next = account.trees.find((t) => t.pending);
    if (next)
      extras.append(
        btn("Open gifts on " + next.name + "’s tree →", () =>
          goToTree({ ...next, shared: true, role: "host" }),
        ),
      );
    extras.append(btn("Invite a friend →", pickInvitation));
  }
  $("leather").querySelector("em").textContent =
    journalMode === "saved" ? "Card collection" : "Book of Friends";
  words(
    "journalTitle",
    journalMode === "yearbook"
      ? "Friends’ yearbook"
      : journalMode === "saved"
        ? "My cards"
        : covered
          ? "Book of Friends"
          : "My Christmas cards",
  );
  words(
    "journalEdition",
    "CHRISTMAS   ·   " +
      config.year +
      "   /   " +
      pages.length +
      (pages.length === 1 ? " CARD" : " CARDS"),
  );
  words(
    "bookName",
    ["yearbook", "saved"].includes(journalMode) ? "My" : albumOwner.name + "’s",
  );
  $("bookName").classList.toggle("long", albumOwner.name.length > 11);
  $("cameo").src = face(albumOwner);
  words("vintage", "CHRISTMAS  ·  " + config.year);
  $("volume").classList.toggle("spread", !covered);
  $("leather").inert = !covered;
  $("pockets").inert = covered;
  visible("unfold", covered);
  visible("gridTools", !covered);
  if (!covered) fillPockets();
  journal.scrollTop = 0;
}
function showDetail(kind) {
  visible("detail");
  visible("overview", false);
  visible("gridBack", !["collect", "gift"].includes(journalMode));
  visible("proceed");
  journal.scrollTop = 0;
  binder ??= createBinder($("binder"), art);
  return animateBook(kind);
}
$("unfold").onclick = $("leather").onclick = () => {
  rustle(0.6, 1100);
  overview(false);
};
$("closeBook").onclick = () => {
  rustle(0.42, 820);
  overview(true);
};
$("gridBack").onclick = () => {
  sheetIndex = Math.floor(pageIndex / 9);
  overview(false);
};
$("sheetNext").onclick = () => {
  sheetIndex++;
  fillPockets();
  rustle(0.32, 1600);
};
$("sheetPrev").onclick = () => {
  sheetIndex--;
  fillPockets();
  rustle(0.32, 1600);
};
$("reorder").onclick = () => {
  swapping = !swapping;
  selected = -1;
  fillPockets();
};

function updateBookText() {
  const pet = pages[pageIndex];
  if (!pet) return;
  words(
    "journalEdition",
    (journalMode === "collect" ? "03    /    " : "") +
      (["saved", "collect"].includes(journalMode)
        ? "MY CARDS    ·    "
        : "YEARBOOK    ·    ") +
      config.year,
  );
  words(
    "journalTitle",
    flipped
      ? pet.name + "’s card"
      : journalMode === "collect"
        ? joining
          ? "A new friend"
          : demo
            ? "Sample card"
            : pet.name + "’s card"
        : journalMode === "sample"
          ? (pages[0]?.name || "Miso") + "’s book of friends"
          : journalMode === "saved"
            ? "My Christmas cards"
            : label() + "’s book of friends",
  );
  words(
    "position",
    pet.name + "   ·   " + (pageIndex + 1) + " / " + pages.length,
  );
  const year = journalMode === "yearbook";
  if (year) words("journalTitle", pet.name + " & " + pet.partner);
  const signed = pet.made
    ? new Date(pet.made).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";
  words(
    "journalNote",
    flipped
      ? [
          pet.answer ? pet.question + " · " + pet.answer : "",
          pet.secret || pet.wish,
          signed,
        ]
          .filter(Boolean)
          .join("  /  ")
      : pet.wish,
  );
  visible("bookExtras", false);
  const localCard =
    journalMode === "saved" && !pet.origin && pet.type === "card";
  visible(
    "keepClub",
    localCard ||
      (journalMode === "collect" &&
        !demo &&
        !joining &&
        !remote?.shared &&
        pet.id === draft?.id),
  );
  visible(
    "saveState",
    journalMode === "collect" ||
      journalMode === "saved" ||
      journalMode === "gift",
  );
  words(
    "saveState",
    journalMode === "gift"
      ? demo
        ? "Sample gift"
        : "Friend’s card"
      : journalMode === "saved"
        ? pet.origin?.shared
          ? "Saved to your account"
          : pet.temporary
            ? "This tab only"
            : "Saved on this device"
        : demo
          ? "Demo only · No card saved"
          : pet.saveLabel || "Saving on this device…",
  );
  words("keepClub", "Move to my account");
  if (localPreview) visible("keepClub", false);
  words("flipCard", flipped ? "Put card back" : "Flip card");
  words(
    "proceed",
    ["collect", "gift"].includes(journalMode)
      ? journalMode === "collect" && !joining && !demo
        ? "Preview invitation"
        : "Open the pop-up card"
      : journalMode === "tree"
        ? "Back to the tree"
        : journalMode === "sample"
          ? "Try Miso’s pack"
          : pet.origin
            ? "Visit " + pet.origin.name + "’s tree"
            : "Preview invitation",
  );
  visible("manageAlbum", !["collect", "gift"].includes(journalMode));
  words(
    "manageAlbum",
    journalMode === "tree"
      ? "Manage tree"
      : journalMode === "yearbook"
        ? "Manage friends"
        : "Manage collection",
  );
  visible("older", pages.length > 1);
  visible("newer", pages.length > 1);
  words("replaySlot", "Replay insert");
  $("binder").setAttribute(
    "aria-label",
    pet.name +
      " — " +
      (flipped ? pet.secret || pet.wish : pet.trait + ". " + pet.wish),
  );
}
function controls(lock) {
  turning = lock;
  for (const id of [
    "flipCard",
    "older",
    "newer",
    "replaySlot",
    "manageAlbum",
    "exportCard",
  ])
    $(id).disabled = lock;
}
async function animateBook(kind, dir = 1) {
  if (turning) return;
  const run = bookSession;
  controls(true);
  const p = pages[pageIndex];
  flipped = kind === "flip";
  updateBookText();
  try {
    if (kind === "turn") rustle(0.38, 1050);
    if (kind === "insert" && !reduced)
      setTimeout(() => {
        if (run === bookSession && journal.open && turning) rustle(0.48, 3900);
      }, 810);
    if (kind === "insert") {
      setTimeout(
        () => {
          if (run === bookSession && journal.open && turning)
            bells([783, 988, 1318], 0.11, 0.033);
        },
        reduced ? 0 : 1450,
      );
    }
    if (kind === "return" || kind === "flip") await binder.run(kind);
    else await binder.show(p, pageIndex, kind, dir);
  } finally {
    if (run === bookSession) controls(false);
  }
}
async function openAlbum(pets, index, mode, insert = false) {
  if (!pets.length) return shelf();
  bookSession++;
  pages = [...pets];
  pageIndex = index;
  journalMode = mode;
  turning = flipped = false;
  if (!journal.open) journal.showModal();
  journal.scrollTop = 0;
  sheetIndex = 0;
  if (!insert) {
    sortBook();
    overview(true);
    return;
  }
  await showDetail("insert");
}
async function collect() {
  if (step !== "card" || journal.open) return;
  const pet = draft;
  if (delivery)
    openAlbum(
      active(),
      Math.max(
        0,
        active().findIndex((x) => x.id === pet.id),
      ),
      "gift",
      true,
    );
  else openAlbum([...active(), pet], active().length, "collect", true);
  if (!demo && !remote?.shared && !delivery && !joining) {
    let saved = false;
    try {
      const record = { ...cloudCard(pet), type: "card", savedAt: Date.now() };
      saved = await vault("save", "card-" + pet.id, record);
      if (!saved) record.temporary = true;
    } catch {}
    pet.saveLabel = saved
      ? "Saved on this device · Only in this browser"
      : "This tab only · Download a copy before leaving";
    if (journal.open && journalMode === "collect" && pages[pageIndex] === pet)
      words("saveState", pet.saveLabel);
  }
}
function pageMove(dir) {
  if (turning || pages.length < 2) return;
  pageIndex = (pageIndex + dir + pages.length) % pages.length;
  animateBook("turn", dir);
}
function flipBook() {
  if (!turning) animateBook(flipped ? "return" : "flip");
}
$("older").onclick = () => pageMove(-1);
$("newer").onclick = () => pageMove(1);
$("flipCard").onclick = flipBook;
$("replaySlot").onclick = () => animateBook("insert");
$("exportCard").onclick = () =>
  downloadCanvas(collector(pages[pageIndex], art.alpine), "christmas-card.png");
$("manageAlbum").onclick = () => {
  journal.close();
  if (journalMode === "tree") members();
  else if (journalMode === "yearbook") accountSheet();
  else shelf();
};
$("proceed").onclick = () => {
  journal.close();
  if (["collect", "gift"].includes(journalMode)) letter();
  else if (journalMode === "sample") {
    closeFlow();
    home();
    tear();
  } else if (["saved", "yearbook"].includes(journalMode)) {
    const chosenCard = pages[pageIndex];
    closeFlow();
    if (chosenCard.origin)
      return openTree(chosenCard.origin, chosenCard.origin.role);
    newSession();
    draft = chosenCard;
    render("card");
    letter();
  }
};
journal.onclose = () => {
  if (journal.open) return;
  bookSession++;
  binder?.cancel();
  controls(false);
  pages = [];
};
journal.onkeydown = (e) => {
  if (!$("overview").hidden) {
    if ($("volume").classList.contains("spread")) {
      if (e.key === "ArrowRight") $("sheetNext").click();
      if (e.key === "ArrowLeft") $("sheetPrev").click();
    }
    return;
  }
  if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
    e.preventDefault();
    pageMove(e.key === "ArrowRight" ? 1 : -1);
  }
};
const bookStage = $("binderStage");
let startPoint;
bookStage.onpointerdown = (e) => {
  if (!turning) {
    startPoint = [e.clientX, e.clientY];
    bookStage.setPointerCapture(e.pointerId);
  }
};
bookStage.onpointermove = (e) => {
  if (turning) return;
  const r = bookStage.getBoundingClientRect();
  binder?.tilt(
    (e.clientX - r.left) / r.width - 0.5,
    (e.clientY - r.top) / r.height - 0.5,
  );
};
bookStage.onpointerleave = () => {
  if (!turning) binder?.tilt(0, 0);
};
bookStage.onpointercancel = () => {
  startPoint = null;
};
bookStage.onpointerup = (e) => {
  if (!startPoint) return;
  const dx = e.clientX - startPoint[0],
    dy = e.clientY - startPoint[1];
  startPoint = null;
  if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy))
    pageMove(dx < 0 ? 1 : -1);
  else if (Math.hypot(dx, dy) < 10) flipBook();
};
// Keep shared photos attached to their original tree. A local album entry only
// materializes from current permissions, never from an old guest image cache.
async function allCards(year = false) {
  const connected = await refresh().then(
    () => true,
    () => false,
  );
  const local = await vault("all").catch(() => []);
  const cards = local
    .filter((x) => x.type === "card")
    .sort((a, b) => (a.savedAt || 0) - (b.savedAt || 0));
  const key = (p) =>
    p.id ||
    [
      p.serial || "",
      p.name,
      p.trait,
      p.wish,
      p.secret || "",
      p.question || "",
      p.answer || "",
      p.finish,
      p.photos[0],
    ].join("\u0000");
  if (!connected && (year || (!cards.length && account.user)))
    throw Error("Offline");
  const found = new Map((year ? [] : cards).map((p) => [key(p), p]));
  const visited = new Set();
  for (const ref of stored().trees) {
    if (
      (!connected && ref.shared) ||
      visited.has(ref.id) ||
      (year && !account.friends.some((f) => f.tree === ref.id))
    )
      continue;
    try {
      const entries = ref.shared
        ? links
          ? (await api("GET", null, ref, false, year ? "friends" : "mine"))
              .people
          : []
        : (await vault("get", "tree-" + ref.id))?.data || [];
      visited.add(ref.id);
      for (const p of entries) {
        if (
          p.hidden ||
          (!year &&
            p.id !==
              (ref.admin || ref.role === "host"
                ? ref.mine || entries[0]?.id
                : ref.mine))
        )
          continue;
        if (year) {
          const relation = account.friends.find(
            (f) =>
              f.tree === ref.id &&
              (f.admin ? f.card === p.id : p.id === entries[0].id),
          );
          if (relation && !p.sealed)
            found.set(relation.card, {
              ...p,
              made: relation.signedAt || p.made,
              partner: relation.admin ? relation.host : relation.guest,
              origin: ref,
            });
          continue;
        }
        const id = key(p),
          old = found.get(id);
        if (!old || (!old.origin?.shared && ref.shared) || !old.origin)
          found.set(id, { ...(old || p), origin: ref });
      }
    } catch (e) {
      if (e.status !== 404) throw e;
    }
  }
  return Array.from(found.values());
}
$("keepClub").onclick = async () => {
  const b = $("keepClub");
  const selectedCard = pages[pageIndex];
  if (b.disabled || !selectedCard || selectedCard.origin?.shared) return;
  b.disabled = true;
  try {
    await authorize();
    const result = await api(
      "POST",
      { ...cloudCard(selectedCard), privateOnly: true },
      null,
    );
    const ref = { id: result.id, admin: true, shared: true, rev: 0 };
    await vault("delete", "card-" + selectedCard.id);
    closeFlow();
    clearPaused();
    await openTree(ref, "host");
    toast("Saved privately. Invite a friend whenever you like.");
  } catch (e) {
    words("journalNote", e.message);
  } finally {
    b.disabled = false;
  }
};
// One set of destinations across the pack, the invitation and both books.
let paused = null,
  navTicket = 0;
function updateReturnBar() {
  visible(
    "returnBar",
    step === "home" && (!!paused || !$("pendingGifts").hidden),
  );
}
function showGifts(n) {
  words("giftCount", n > 99 ? "99+" : n);
  visible("giftCount", n > 0);
  visible("pendingGifts", n > 0);
  words(
    "pendingGifts",
    n + (n === 1 ? " unopened gift" : " unopened gifts") + "  →",
  );
  $("navTrees").setAttribute(
    "aria-label",
    n ? "My trees, " + n + " unopened gifts" : "My trees",
  );
  updateReturnBar();
}
function clearPaused() {
  paused = null;
  visible("continueWork", false);
  updateReturnBar();
}
function closeBooks() {
  for (const id of ["viewer", "journal", "panel"])
    if ($(id).open) $(id).close();
}
function closeFlow() {
  navTicket++;
  closeBooks();
  if ($("editor").open) {
    uploadVersion++;
    $("editor").close();
  }
  if (theater.open) postClose();
}
function locked() {
  return (
    busy ||
    posting ||
    $("keepClub").disabled ||
    ($("editor").open && $("confirm").disabled)
  );
}
function goHome() {
  if (locked()) return;
  const editor = $("editor").open;
  const unfinished =
    editor ||
    (!demo &&
      ["pack", "card", "mystery", "hang"].includes(step) &&
      !delivery &&
      !draft?.saveLabel) ||
    (theater.open &&
      ["preview", "guest", "ready", "share", "host"].includes(postMode));
  if (unfinished) {
    paused = {
      editor,
      scroll: $("editor").scrollTop,
      guestEditor,
      editingJoin,
      editingDraft,
      directInvite,
      step,
      draft,
      remote,
      role,
      tree,
      gifts,
      joining,
      delivery,
      demo,
      albumPage,
      postMode,
      postA,
      postB,
      replyDraft,
    };
    const name = editor ? $("petName").value.trim() : draft?.name;
    words(
      "continueWork",
      editor
        ? "Continue editing" + (name ? " · " + name : "") + " →"
        : postMode
          ? "Return to invitation →"
          : "Continue " + (name ? name + "’s" : "your") + " card →",
    );
    visible("continueWork");
  }
  closeFlow();
  home();
  refresh().catch(() => {});
}
async function resumeFlow() {
  if (!paused || locked()) return;
  const saved = paused;
  if (saved.remote?.shared) {
    try {
      const data = await api("GET", null, saved.remote);
      saved.tree = await Promise.all(data.people.map(prepare));
      saved.gifts = data.gifts || [];
      saved.remote.rev = data.rev;
      saved.postA = saved.tree[0];
    } catch (e) {
      if (e.status === 404) clearPaused();
      toast(e.message);
      return;
    }
  }
  if (paused !== saved || step !== "home") return;
  closeFlow();
  clearPaused();
  ({
    draft,
    remote,
    role,
    tree,
    gifts,
    joining,
    delivery,
    demo,
    albumPage,
    guestEditor,
    editingJoin,
    editingDraft,
    directInvite,
    replyDraft,
  } = saved);
  render(saved.step);
  if (remote?.shared && role !== "guest") keepReference();
  if (saved.postMode) showPost(saved.postMode, saved.postA, saved.postB, false);
  if (saved.editor) {
    $("editor").showModal();
    $("editor").scrollTop = saved.scroll;
  }
}
$("continueWork").onclick = resumeFlow;
function currentTab(box) {
  if (box === journal)
    return ["sample", "yearbook", "gift"].includes(journalMode)
      ? "year"
      : journalMode === "tree"
        ? "trees"
        : "cards";
  if (box === $("panel")) return box.dataset.tab;
  if (box === theater) return postMode === "landing" ? "" : "trees";
  if (box) return "";
  return step === "home" ? "home" : step === "tree" ? "trees" : "cards";
}
function backFrom(box) {
  if (box === theater) return leavePost();
  if (
    box === journal &&
    !$("detail").hidden &&
    !["gift", "collect"].includes(journalMode)
  )
    return overview(false);
  if (box === $("editor") && step === "home" && !theater.open) return goHome();
  if (box) return box.close();
  if (step !== "home") goHome();
}
function startNew() {
  if ($("editor").open) {
    closeBooks();
    return;
  }
  closeFlow();
  home();
  edit(false);
}
function goToTree(t) {
  closeFlow();
  home();
  openTree(t, t.role);
}
function treeList() {
  const list = [...stored().trees].sort(
    (a, b) => (b.pending || 0) - (a.pending || 0),
  );
  const c = sheet(
    "My trees",
    list.length
      ? "Choose a tree to open gifts, invite friends or see your ornaments."
      : "Make a card to start a tree. Invite a friend when you’re ready.",
    "CHRISTMAS   /   " + config.year,
  );
  $("panel").dataset.tab = "trees";
  for (const t of list) {
    const r = el("article");
    const state = t.pending
      ? t.pending + " unopened"
      : !t.shared
        ? "This visit"
        : t.admin
          ? "Your tree"
          : t.accepted
            ? "Friends"
            : "Waiting for a reply";
    const visit = btn(
      t.name + "’s tree  ·  " + state + "  →",
      () => goToTree(t),
      "treeLink",
    );
    if (t.pending) visit.classList.add("waiting");
    r.append(visit);
    c.append(r);
  }
  if (
    step === "tree" &&
    (demo || role === "guest" || !list.some((t) => t.id === remote?.id))
  )
    c.append(
      btn(
        "Return to " + label() + "’s tree",
        () => {
          closeBooks();
          if (theater.open) leavePost();
        },
        "primary",
      ),
    );
  else if (
    ["pack", "card", "mystery", "hang"].includes(step) ||
    $("editor").open
  )
    c.append(btn("Continue my card", closeBooks, "primary"));
  else c.append(btn("Make a new card", startNew, "primary"));
  if (!localPreview)
    c.append(
      btn(
        account.user ? "Manage account & friends" : "Sign in to find my trees",
        () => {
          dismiss();
          accountSheet();
        },
        "quietLink",
      ),
    );
}
async function pickInvitation() {
  closeBooks();
  const ticket = ++navTicket;
  const c = sheet(
    "Invite a friend",
    "Choose your pet to preview the card. No link is sent automatically.",
    "YEARBOOK",
  );
  $("panel").dataset.tab = "year";
  const owned = stored().trees.filter((t) => t.role === "host");
  const local = (await vault("all")).filter((p) => p.type === "card");
  if (ticket !== navTicket || !$("panel").open) return;
  for (const t of owned)
    c.append(
      btn(
        t.name + "’s tree →",
        async () => {
          closeFlow();
          home();
          await openTree(t, "host");
          if (
            remote?.id === t.id &&
            role === "host" &&
            step === "tree" &&
            !document.querySelector("dialog[open]")
          )
            invite();
        },
        "treeLink",
      ),
    );
  for (const card of local)
    c.append(
      btn(
        card.name + " · " + styles[card.finish][0] + " →",
        async () => {
          const ready = await prepare(card);
          if (ticket !== navTicket || !$("panel").open) return;
          closeFlow();
          home();
          draft = ready;
          render("card");
          showPost("host", ready);
        },
        "treeLink",
      ),
    );
  c.append(
    btn(
      "Make a new invitation",
      () => {
        closeFlow();
        home();
        edit(false, null, true);
      },
      "primary",
    ),
  );
}
function emptyBook(year, localCards) {
  const c = sheet(
    year ? "Friends’ yearbook" : "My cards",
    year
      ? "When a friend sends a card back, accept their gift to add each other to your yearbooks."
      : "Tear open a pack and add your first card. Device cards are private to this browser.",
    "CHRISTMAS   /   " + config.year,
  );
  $("panel").dataset.tab = year ? "year" : "cards";
  const pending = account.trees.find((t) => t.pending);
  if (year && pending)
    c.append(
      btn(
        "Open gifts on " + pending.name + "’s tree",
        () => goToTree({ ...pending, shared: true, role: "host" }),
        "primary",
      ),
    );
  else if ($("editor").open || theater.open)
    c.append(
      btn(
        $("editor").open ? "Back to editing" : "Back to the invitation",
        closeBooks,
        "primary",
      ),
    );
  else if (year && step === "tree" && role === "host" && !demo)
    c.append(
      btn(
        "Invite a friend",
        () => {
          dismiss();
          invite();
        },
        "primary",
      ),
    );
  else if (step !== "home")
    c.append(
      btn(
        step === "tree" ? "Back to the tree" : "Continue my card",
        closeBooks,
        "primary",
      ),
    );
  else if (year && (account.trees.length || localCards.length))
    c.append(btn("Invite a friend", pickInvitation, "primary"));
  else
    c.append(
      btn(
        paused ? "Continue my card" : "Create my pet card",
        paused
          ? () => {
              dismiss();
              resumeFlow();
            }
          : startNew,
        "primary",
      ),
    );
  if (year)
    c.append(
      btn(
        samplePair ? "Open our sample yearbook" : "See a sample yearbook",
        () => {
          dismiss();
          openAlbum(samplePair || examples, 0, "sample");
        },
        "quietLink",
      ),
    );
  else if (step === "home" && !$("editor").open && !theater.open)
    c.append(
      btn(
        "Try Miso’s pack",
        () => {
          dismiss();
          tear();
        },
        "quietLink",
      ),
    );
  if (!account.user && !localPreview)
    c.append(
      btn(
        year ? "Sign in to find friends" : "Sign in to find my cards",
        async () => {
          try {
            await authorize();
            goTab(year ? "year" : "cards");
          } catch (e) {
            if ($("panel").open) c.append(el("p", e.message));
          }
        },
        "quietLink",
      ),
    );
}
async function goTab(target, box) {
  if (locked() || !step) return;
  if (target === "home") return goHome();
  if (
    box === journal &&
    currentTab(box) === target &&
    ["yearbook", "saved"].includes(journalMode)
  ) {
    overview(false);
    return;
  }
  const ticket = ++navTicket;
  closeBooks();
  const wait = sheet(
    target === "trees"
      ? "My trees"
      : target === "cards"
        ? "My cards"
        : "Friends’ yearbook",
    "Loading…",
    "IAI.PET",
  );
  $("panel").dataset.tab = target;
  const stillHere = () =>
    ticket === navTicket &&
    $("panel").open &&
    wait.firstElementChild === marker;
  const marker = wait.firstElementChild;
  nav.paint();
  try {
    if (target === "trees") {
      await refresh().catch(() => {});
      if (stillHere()) {
        treeList();
        nav.paint();
      }
      return;
    }
    const year = target === "year";
    const records = await allCards(year);
    if (!stillHere()) return;
    if (!records.length) {
      const localCards = (await vault("all")).filter((r) => r.type === "card");
      if (!stillHere()) return;
      emptyBook(year, localCards);
      nav.paint();
      return;
    }
    const prepared = await Promise.all(records.map(prepare));
    if (!stillHere()) return;
    dismiss();
    await openAlbum(
      prepared,
      year ? 0 : prepared.length - 1,
      year ? "yearbook" : "saved",
    );
  } catch (e) {
    if (stillHere()) {
      wait.querySelector("p").textContent =
        "Couldn’t load this collection. Your cards haven’t been changed.";
      wait.append(btn("Try again", () => goTab(target), "primary"));
    }
  }
}
const nav = installNavigation({
  tab: currentTab,
  go: goTab,
  back: backFrom,
  locked,
});
$("editor").querySelector(".close").onclick = () => backFrom($("editor"));
$("editor").oncancel = (e) => {
  e.preventDefault();
  if (!locked()) backFrom($("editor"));
};
$("yearOpen").onclick = () => goTab("year");
$("pendingGifts").onclick = () => goTab("trees");
function refreshOnReturn() {
  if (account.user && !document.hidden && !posting && !busy && step === "home")
    refresh().catch(() => {});
}
addEventListener("focus", refreshOnReturn);
document.addEventListener("visibilitychange", refreshOnReturn);
setInterval(refreshOnReturn, 60000);

function view(p) {
  lastView = p;
  who = (p.hidden ? [p] : active()).flatMap((person) =>
    person.photos.map((src, i) => ({ person, src, i })),
  );
  captureIndex = who.findIndex((x) => x.person === p);
  $("viewer").showModal();
  showPicture();
}
async function showPicture() {
  const version = ++viewSerial,
    v = who[captureIndex];
  if (!v) return;
  const p = v.person;
  lastView = p;
  $("viewArea").classList.remove("flip");
  $("full").style.visibility = "hidden";
  visible("waitPic");
  words("waitPic", "Opening photo…");
  words("petTitle", p.name);
  words("badge", styles[p.finish][0] + " · " + p.trait);
  words("viewWish", p.wish);
  words("index", captureIndex + 1 + " / " + who.length);
  visible("left", who.length > 1);
  visible("right", who.length > 1);
  const controls = $("viewActions");
  controls.replaceChildren(
    btn("Download PNG", () =>
      downloadCanvas(collector(p, art.alpine), "pet-card.png"),
    ),
    btn("E-ink preview", () => {
      $("viewer").close();
      ink(p);
    }),
  );
  try {
    const photo = await load(v.src);
    if (version !== viewSerial || !$("viewer").open) return;
    const old = $("full");
    photo.id = "full";
    photo.alt = p.name + " · Photo " + (v.i + 1);
    photo.style.visibility = "hidden";
    old.replaceWith(photo);
    photo.getBoundingClientRect();
    $("viewArea").classList.add("flip");
    photo.style.visibility = "visible";
    visible("waitPic", false);
  } catch {
    if (version === viewSerial) words("waitPic", "Unable to open this photo.");
  }
}
function changePhoto(d) {
  captureIndex = (captureIndex + d + who.length) % who.length;
  showPicture();
}
$("viewer").onclose = () => {
  viewSerial++;
  $("full").style.visibility = "hidden";
  $("viewArea").classList.remove("flip");
};
$("left").onclick = () => changePhoto(-1);
$("right").onclick = () => changePhoto(1);
$("viewer").onkeydown = (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    changePhoto(e.key === "ArrowRight" ? 1 : -1);
  }
};
let from;
$("viewArea").onpointerdown = (e) => {
  from = e.clientX;
  $("viewArea").setPointerCapture(e.pointerId);
};
$("viewArea").onpointerup = (e) => {
  if (Math.abs(from - e.clientX) > 40) changePhoto(from > e.clientX ? 1 : -1);
};
function downloadCanvas(canvas, name) {
  canvas.toBlob((blob) => {
    if (blob) download(blob, name);
    else toast("Save unavailable. Please try again.");
  }, "image/png");
}
function ink(p) {
  const c = surface(240);
  c.drawImage(p.crop, 0, 0, 240, 240);
  const raw = c.getImageData(0, 0, 240, 240),
    d = raw.data;
  const t = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let i = 0; i < d.length; i += 4) {
    const n = i / 4,
      y = Math.floor(n / 240);
    const l =
      0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] >
      t[(y % 4) * 4 + (n % 4)] * 14 + 14;
    d[i] = d[i + 1] = d[i + 2] = l ? 225 : 29;
  }
  c.putImageData(raw, 0, 0);
  c.fillStyle = "#e1e1e1";
  c.fillRect(0, 200, 240, 40);
  text(c, p.name, 229, 27, "#1d1d1d");
  const box = sheet(
    "A pocket portrait",
    "Monochrome concept · 240 × 240",
    "E-INK PREVIEW",
  );
  c.canvas.className = "ink";
  box.append(
    c.canvas,
    btn(
      "Save portrait",
      () => downloadCanvas(c.canvas, "pet-charm.png"),
      "primary",
    ),
  );
}
async function makeReel(p) {
  const panel = $("panel"),
    box = sheet(
      "Your card reveal",
      "Stay on this screen while the video is made on your device.",
      "7 SECONDS    /    9:16",
    );
  const abort = new AbortController();
  let ref;
  const progress = el("p", "Preparing…");
  box.append(progress);
  progress.setAttribute("role", "status");
  const cancel = () => {
    abort.abort();
    if (ref) URL.revokeObjectURL(ref);
  };
  panel.addEventListener("close", cancel, { once: true });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) abort.abort();
    },
    { signal: abort.signal },
  );
  try {
    const blob = await recordCard(
      p,
      art,
      (n) => (progress.textContent = "Recording · " + n + "%"),
      abort.signal,
    );
    const video = el("video");
    ref = URL.createObjectURL(blob);
    video.src = ref;
    video.controls = true;
    video.playsInline = true;
    video.muted = true;
    video.style.cssText =
      "width:min(100%,26vh);border-radius:10px;display:block;margin:auto";
    const ext = blob.type.includes("mp4") ? "mp4" : "webm";
    progress.remove();
    box.querySelector("p").textContent =
      "720 × 1280 · Silent · " + ext.toUpperCase();
    box.append(
      video,
      btn("Save video", () => download(blob, "pet-reveal." + ext), "primary"),
    );
  } catch (e) {
    progress.textContent = abort.signal.aborted
      ? "Recording cancelled. Keep this page in view to try again."
      : "Couldn’t record this time. You can still save a photo.";
  }
}
function saveScene(duo = false, friend) {
  if (duo && !friend && active().length > 2) {
    const c = sheet(
      "Pick a friend",
      "Choose the other portrait for this friendship card.",
    );
    active()
      .slice(1)
      .forEach((p) => {
        const row = el("article"),
          b = btn("", () => saveScene(true, p));
        b.append(img(face(p)), el("span", p.name));
        row.append(b);
        c.append(row);
      });
    return;
  }
  const c = surface(1080, 1350),
    visiblePets = active(),
    pets = duo ? [visiblePets[0], friend || visiblePets[1]] : book();
  const gradient = c.createLinearGradient(0, 0, 800, 1350);
  gradient.addColorStop(0, "#153f36");
  gradient.addColorStop(1, "#041d20");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 1080, 1350);
  c.save();
  c.globalAlpha = 0.29;
  c.drawImage(art.alpine, -470, 0, 2025, 1350);
  c.restore();
  c.strokeStyle = "#e3bd79";
  c.lineWidth = 3;
  for (const inset of [32, 43])
    c.strokeRect(inset, inset, 1080 - inset * 2, 1350 - inset * 2);
  text(c, "C H R I S T M A S     ·     " + config.year, 123, 35, "#efd396");
  text(
    c,
    duo ? pets.map((p) => p.name).join(" & ") : label() + "’s Christmas tree",
    218,
    86,
    "#fff1c7",
    "italic",
    945,
  );
  if (duo) {
    pets.forEach((p, i) => {
      c.save();
      c.translate(i ? 765 : 315, i ? 632 : 602);
      c.rotate(i ? 0.095 : -0.095);
      c.shadowColor = "#00110ecc";
      c.shadowBlur = 28;
      c.shadowOffsetY = 18;
      c.drawImage(collector(p, art.alpine), -222, -313, 444, 626);
      c.restore();
    });
    c.fillStyle = "#f6d89f";
    burst(c, 542, 578, 35);
    text(c, "Our first Christmas together", 1044, 65, "#fae9c7", "italic");
  } else {
    c.drawImage(visual ? visual.capture() : $("flat"), 90, 216, 900, 900);
    if (pets.length > 5) {
      pets
        .slice(5)
        .forEach((p, i) =>
          portrait(c, p.crop, 540 + (i - (pets.length - 6) / 2) * 98, 1043, 40),
        );
    }
  }
  greetingLines(c, tree[0].wish, 1164, 900, 142, 44, "#fff8e0");
  text(c, "✦    iai.pet    ✦", 1276, 35, "#e5be83");
  const box = sheet(
    duo ? "Friendship card" : "A little keepsake",
    "",
    config.year + " · PET POST",
  );
  const out = img(c.canvas.toDataURL(), "Christmas card");
  out.id = "result";
  box.append(
    out,
    btn(
      "Save image",
      () => downloadCanvas(c.canvas, "christmas-tree.png"),
      "primary",
    ),
  );
  if (visiblePets.length >= 2 && !duo)
    box.append(btn("Save friendship card", () => saveScene(true)));
}
$("saveCard").onclick = () => saveScene();
document
  .querySelectorAll("[data-close]")
  .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
function worldTap() {
  if (busy) return;
  if (step === "mystery") reveal();
  else if (step === "card") collect();
  else if (["home", "pack"].includes(step)) tear();
  else if (step === "tree") members();
}
async function start() {
  await refresh().catch(() =>
    toast("Could not reach the club. You can still try the sample."),
  );
  const [pack, alpine, cat, dog] = await Promise.all([
    load(config.foil),
    load(config.scene),
    load(config.cat),
    load(config.dog),
    document.fonts.load("40px Noel"),
    document.fonts.load("italic 40px Noel"),
  ]);
  art = { pack, alpine, village: await load(villageImage) };
  $("mountains").style.backgroundImage = 'url("' + config.scene + '")';
  examples = await Promise.all(
    [cat, dog].map((pic, i) =>
      prepare({
        source: pic,
        id: uid(),
        name: i ? "Coco" : "Miso",
        trait: i ? "Cuddle expert" : "Cookie thief",
        question: "My hidden talent",
        answer: i ? "Catching snowflakes" : "Unwrapping presents",
        secret: i
          ? "Santa’s cookies? I thought they were for me."
          : "I put my paw prints on every present.",
        to: i ? "Miso" : config.recipient,
        photos: [compress(pic)],
        wish: i ? "Saving the best spot by the fire for you!" : config.greeting,
        finish: rand(),
        x: i ? 0.5 : 0.06,
        y: i ? 0.57 : 0.02,
        zoom: i ? 1.62 : 1.39,
      }),
    ),
  );
  try {
    if (
      $("world").getContext("webgl2", {
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      })
    ) {
      visual = stage(
        $("world"),
        {
          activate: worldTap,
          pick: (i) => {
            if (step === "tree" && book()[i]) view(book()[i]);
          },
          stopOrbit: () => setOrbit(false),
          placing: () => step === "hang",
          opened,
          revealed,
          ripping,
        },
        art,
      );
    }
  } catch (e) {
    console.warn("Using still preview", e);
  }
  if (!visual) {
    visible("world", false);
    visible("flat");
    $("flat").onclick = worldTap;
  }
  for (const [i, p] of examples.entries()) {
    p.serial = p.id.slice(0, 6).toUpperCase();
    p.made = Date.now();
    p.stamp = i ? 3 : 0;
    p.design = i ? "portrait" : "winter";
  }
  function sampleArtwork() {
    if (step === "home" && draft)
      Object.assign(draft, { mask: examples[0].mask, cut: examples[0].cut });
    $("fan")
      .querySelectorAll("img")
      .forEach((node, i) => {
        node.src = collector(examples[i], alpine).toDataURL("image/jpeg", 0.88);
      });
  }
  document
    .querySelectorAll(".yearPics img")
    .forEach((node, i) => (node.src = face(examples[i])));
  sampleArtwork();
  (async () => {
    for (const p of examples) {
      p.mask = await maskFor(p.crop).catch(() => null);
      p.cut = await silhouette(p.crop, p.mask);
    }
    sampleArtwork();
    if (theater.open && postA === examples[0] && stageCard)
      stageCard.set(postA, postB, "refresh");
  })().catch(() => {});
  draft = examples[0];
  if (hash().startsWith("join=") && links) {
    const [id, invite] = hash().slice(5).split(".");
    if (/^[a-f0-9]{48}$/.test(id) && /^[a-f0-9]{48}$/.test(invite))
      await openTree({ id, invite, shared: true, rev: 0 }, "guest");
    else {
      home();
      toast("Invalid invitation. Ask your friend for a new link.");
    }
  } else if (hash().startsWith("local=") || hash().startsWith("tree=")) {
    const entry = stored().trees.find((t) => t.id === hash().split("=")[1]);
    if (entry) await openTree(entry, entry.role);
    else home();
  } else {
    const previewInvitation = hash() === "invite";
    home();
    if (previewInvitation) showPost("landing", examples[0]);
  }
}
addEventListener("hashchange", () => {
  if (nav.shouldReloadHash()) location.reload();
});
start()
  .finally(() => $("postalLoading")?.remove())
  .catch((e) => {
    console.error(e);
    words("status", "Could not load the gift. Reopen in a current browser.");
    words("action", "Reload");
    $("action").disabled = false;
    $("action").onclick = () => location.reload();
  });
