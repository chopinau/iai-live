import { surface, text, burst, portrait } from "./art.js";
import { styles, config } from "./config.js";
export function cover(photo, name) {
  const c = surface(1024, 1536);
  c.drawImage(photo, 0, 0, 1024, 1536);
  const g = c.createLinearGradient(0, 0, 0, 1536);
  for (const [stop, color] of [
    [0, "#021028bb"],
    [0.21, "#05142e2f"],
    [0.56, "#06152800"],
    [0.81, "#04122b00"],
    [1, "#03152dfc"],
  ])
    g.addColorStop(stop, color);
  c.fillStyle = g;
  c.fillRect(0, 0, 1024, 1536);
  const foil = c.createLinearGradient(0, 50, 940, 1550);
  ["#d2a56d", "#ffe8a9", "#fff4d2", "#c48d51", "#fcf1ba"].forEach((v, i) =>
    foil.addColorStop(i / 4, v),
  );
  c.strokeStyle = foil;
  c.lineWidth = 3;
  c.strokeRect(28, 19, 968, 1490);
  c.setLineDash([14, 10]);
  c.beginPath();
  c.moveTo(0, 163);
  c.lineTo(1024, 163);
  c.stroke();
  c.setLineDash([]);
  text(c, "✦    S W I P E    T O    T E A R    ⟶", 111, 39, foil);
  c.shadowColor = "#07152e";
  c.shadowBlur = 13;
  text(c, "Christmas", 319, 151, foil, "italic", 880);
  text(c, "P E T    P O S T    ·    " + config.year, 397, 43, "#fff1ca");
  text(c, name, 1449, 78, foil, "italic", 828);
  return c.canvas;
}
export const inks = ["#963d32", "#1a5947", "#956123"];
export function paw(c, x, y, size, code = 0, tint) {
  const kind = Math.floor(code / 3);
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  c.rotate(-0.23);
  c.fillStyle = tint || inks[code % 3];
  const oval = (x, y, w, h, a = 0) => {
    c.beginPath();
    c.ellipse(x, y, w, h, a, 0, 2 * Math.PI);
    c.fill();
  };
  if (kind === 2) {
    oval(-16, -18, 9, 30, -0.23);
    oval(16, -18, 9, 30, 0.23);
    oval(0, 23, 28, 22);
  } else {
    for (const d of [-1, 1]) {
      oval(d * 14, -26, 11, kind ? 16 : 14, d * 0.16);
      oval(d * 36, -5, 10, 14, d * 0.47);
    }
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-14, -1, -40, 24, -30, 36);
    c.bezierCurveTo(-22, 47, -8, 36, 0, 38);
    c.bezierCurveTo(12, 36, 24, 48, 31, 34);
    c.bezierCurveTo(38, 22, 13, -2, 0, 0);
    c.fill();
    if (kind)
      for (const d of [-1, 1]) {
        oval(d * 17, -48, 2.8, 5, d * 0.32);
        oval(d * 42, -25, 2, 4, d * 0.44);
      }
  }
  c.restore();
}
function foil(c, accent) {
  const g = c.createLinearGradient(0, 10, 886, 1140);
  [
    "#a8793f",
    "#ffeeb9",
    accent,
    "#fff3cb",
    "#cca45f",
    accent,
    "#ffebae",
  ].forEach((v, i) => g.addColorStop(i / 6, v));
  return g;
}
function corners(c, g) {
  c.strokeStyle = g;
  for (const k of [17, 30, 39]) {
    c.lineWidth = k === 17 ? 13 : 2;
    c.beginPath();
    c.roundRect(k, k, 900 - k * 2, 1270 - k * 2, Math.max(6, 46 - k));
    c.stroke();
  }
  for (const x of [67, 833])
    for (const y of [68, 1202]) {
      c.fillStyle = g;
      burst(c, x, y, 19);
    }
}
function pine(c, x, y, h, tone) {
  c.save();
  c.translate(x, y);
  c.fillStyle = tone;
  for (let i = 0; i < 10; i++) {
    const t = i / 10,
      w = (0.04 + t * 0.17) * h;
    c.beginPath();
    c.moveTo(0, -h + t * h * 0.83);
    c.lineTo(-w, -h + (t + 0.27) * h * 0.84);
    c.lineTo(0, -h + (t + 0.21) * h * 0.84);
    c.lineTo(w, -h + (t + 0.27) * h * 0.84);
    c.fill();
  }
  c.restore();
}
export function collector(p, illustration) {
  const c = surface(900, 1270),
    [style, accent] = styles[p.finish],
    g = foil(c, accent);
  const light = p.design === "portrait",
    ink = light ? "#203f38" : "#fff0c8";
  const base = [
    "#16483d",
    "#672d34",
    "#215464",
    "#324455",
    "#182546",
    "#0f514b",
    "#382d55",
  ][p.finish];
  c.fillStyle = light ? "#f6edd9" : base;
  c.fillRect(0, 0, 900, 1270);
  if (!light) {
    c.globalAlpha = 0.27;
    c.drawImage(illustration, -500, 0, 1900, 1270);
    c.globalAlpha = 1;
  }
  const serial = (p.serial || p.id || "000001").slice(0, 6).toUpperCase();
  text(
    c,
    light
      ? "T H E    P O R T R A I T    S E R I E S"
      : "C H R I S T M A S    •    " + config.year,
    112,
    34,
    ink,
  );
  c.save();
  const arch = () => {
    c.beginPath();
    c.roundRect(78, 162, 744, 775, [370, 370, 23, 23]);
  };
  arch();
  c.clip();
  if (p.cut) {
    if (light) {
      c.fillStyle = "#dec6a2";
      c.fillRect(78, 162, 744, 800);
    } else {
      c.drawImage(illustration, -110, 162, 1170, 775);
      c.globalAlpha = 0.35;
      c.fillStyle = base;
      c.fillRect(0, 0, 900, 960);
      c.globalAlpha = 1;
    }
    c.fillStyle = light ? "#ffedc4" : "#ffe6a1";
    c.globalAlpha = light ? 0.55 : 0.83;
    c.beginPath();
    c.arc(460, 509, 301, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
    if (!light)
      for (let i = 0; i < 23; i++)
        pine(
          c,
          60 + i * 38,
          948,
          210 + Math.sin(i * 17) * 65 + (i % 5) * 23,
          "#10352f",
        );
  } else c.drawImage(p.crop, 55, 157, 790, 790);
  c.restore();
  arch();
  c.strokeStyle = g;
  c.lineWidth = 8;
  c.stroke();
  if (p.cut) {
    c.save();
    c.beginPath();
    c.roundRect(60, 123, 780, 818, [87, 87, 20, 20]);
    c.clip();
    c.shadowColor = "#07181266";
    c.shadowBlur = 22;
    c.shadowOffsetY = 10;
    c.drawImage(p.cut, 47, 137, 806, 806);
    c.restore();
  }
  for (const d of [-1, 1]) {
    c.fillStyle = g;
    burst(c, 450 + d * 303, 209, 36);
    burst(c, 450 + d * 242, 168, 11);
    if (!light)
      for (let j = 0; j < 33; j++) {
        const a = (j * 17) % 71;
        c.fillStyle = "#fff3d9d9";
        burst(c, 450 + d * (283 + a), 315 + ((j * 111) % 595), 2 + (j % 5));
      }
  }
  const shade = c.createLinearGradient(0, 816, 0, 973);
  shade.addColorStop(0, "#011a1800");
  shade.addColorStop(1, light ? "#f6edd9" : base);
  c.fillStyle = shade;
  c.fillRect(61, 818, 778, 164);
  text(c, p.name, 1040, 126, light ? ink : g, "italic", 704);
  text(c, p.trait, 1104, 48, ink, "", 673);
  c.fillStyle = g;
  c.fillRect(90, 1144, 720, 2);
  c.font = "500 25px Georgia";
  c.fillStyle = ink;
  c.textAlign = "left";
  c.fillText("Nº " + serial, 98, 1202, 230);
  c.textAlign = "right";
  c.fillText(style.toUpperCase(), 800, 1202, 275);
  paw(c, 450, 1187, 62, p.stamp || 0, light ? null : g);
  corners(c, g);
  return c.canvas;
}
export function mystery(p) {
  const c = surface(900, 1270),
    g = foil(c, styles[p.finish][1]);
  c.fillStyle = "#0b3232";
  c.fillRect(0, 0, 900, 1270);
  corners(c, g);
  c.save();
  c.translate(450, 604);
  for (let i = 0; i < 96; i++) {
    c.rotate(Math.PI / 48);
    c.strokeStyle = g;
    c.lineWidth = 2;
    c.globalAlpha = 0.6;
    c.beginPath();
    c.ellipse(0, -201, 55, 151, 0.13, 0, Math.PI * 2);
    c.stroke();
  }
  c.globalAlpha = 1;
  c.fillStyle = "#092f30";
  c.beginPath();
  c.arc(0, 0, 191, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.lineWidth = 6;
  c.beginPath();
  c.arc(0, 0, 178, 0, Math.PI * 2);
  c.stroke();
  c.restore();
  paw(c, 450, 604, 222, 0, g);
  for (const y of [232, 984]) {
    c.fillStyle = g;
    burst(c, 450, y, 28);
  }
  text(c, "C H R I S T M A S    P O S T", 154, 42, g);
  text(c, "A little surprise", 1118, 87, g, "italic", 720);
  text(c, "i a i . p e t    /    " + config.year, 1193, 32, g);
  return c.canvas;
}
